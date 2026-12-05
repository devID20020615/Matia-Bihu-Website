import type { IncomingMessage, ServerResponse } from 'node:http';

interface SendTicketPayload {
  eventType?: 'issued' | 'approved' | 'test';
  ticketId?: string;
  verificationHash?: string;
  tierId?: string;
  fullName?: string;
  phone?: string;
  email?: string;
  tierName?: string;
  entryZone?: string;
  eventNight?: string;
  gateTime?: string;
  venue?: string;
  eventTitle?: string;
  quantity?: number;
  totalAmount?: number;
  status?: string;
  ticketUrl?: string;
  sendEmail?: boolean;
  sendWebhook?: boolean;
  webhookUrl?: string;
  webhookProvider?: 'generic' | 'wati' | 'interakt' | 'aisensy' | 'meta_cloud';
  replyToEmail?: string;
}

type ApiRequest = IncomingMessage & {
  body?: unknown;
  socket?: { remoteAddress?: string };
};

type ApiResponse = ServerResponse & {
  status?: (code: number) => ApiResponse;
  json?: (body: unknown) => void;
};

// Lightweight in-memory rate limit (25 requests / minute per IP)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (bucket.count >= 25) return false;
  bucket.count += 1;
  return true;
}

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function computeTicketHashServer(ticketId: string, phone10: string, tierId: string): string {
  const digits = String(phone10 || '').replace(/\D/g, '').slice(-10);
  const input = `MARBS::2027::${ticketId.trim().toUpperCase()}::${digits}::${tierId.trim()}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i), 0x27d4eb2d);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0').toUpperCase();
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0').toUpperCase().slice(0, 4);
  return `${part1}${part2}`;
}

/**
 * Validates that an outbound webhook URL is strictly HTTPS and does not target loopback,
 * link-local, metadata, or private RFC1918/ULA network ranges.
 */
function isSafeExternalHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
      return false;
    }
    // Block IPv6 loopback / private / link-local
    if (host.includes(':')) {
      const bare = host.replace(/^\[|\]$/g, '');
      if (
        bare === '::1' ||
        bare === '::' ||
        bare.startsWith('fe80:') ||
        bare.startsWith('fc') ||
        bare.startsWith('fd')
      ) {
        return false;
      }
    }
    // Block IPv4 loopback, private, and link-local (including 169.254.169.254)
    const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4Match) {
      const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
      if (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 100 && b >= 64 && b <= 127)
      ) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

function sendJson(res: ApiResponse, statusCode: number, body: unknown): void {
  if (typeof res.status === 'function') {
    const next = res.status(statusCode);
    if (typeof next?.json === 'function') {
      next.json(body);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

async function readBody(req: ApiRequest): Promise<SendTicketPayload> {
  if (req.body && typeof req.body === 'object') {
    return req.body as SendTicketPayload;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as SendTicketPayload;
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 16_384) {
      throw new Error('Payload too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? (JSON.parse(raw) as SendTicketPayload) : {};
}

function buildWebhookBody(
  provider: NonNullable<SendTicketPayload['webhookProvider']>,
  data: {
    eventType: string;
    ticketId: string;
    fullName: string;
    phone10: string;
    email: string;
    tierName: string;
    entryZone: string;
    eventNight: string;
    gateTime: string;
    venue: string;
    eventTitle: string;
    quantity: number;
    totalAmount: number;
    status: string;
    ticketUrl: string;
  }
) {
  const e164 = `91${data.phone10}`;
  const baseEvent = {
    event: `ticket.${data.eventType}`,
    ticketId: data.ticketId,
    attendeeName: data.fullName,
    whatsappNumber: `+${e164}`,
    phoneDigits: e164,
    email: data.email,
    tierName: data.tierName,
    entryZone: data.entryZone,
    eventNight: data.eventNight,
    gateTime: data.gateTime,
    venue: data.venue,
    eventTitle: data.eventTitle,
    quantity: data.quantity,
    totalAmount: data.totalAmount,
    status: data.status,
    ticketUrl: data.ticketUrl,
  };

  if (provider === 'wati') {
    return {
      template_name: 'marbs_digital_ticket',
      broadcast_name: 'marbs_ticket_dispatch',
      whatsappNumber: e164,
      parameters: [
        { name: 'name', value: data.fullName },
        { name: 'ticket_id', value: data.ticketId },
        { name: 'tier', value: data.tierName },
        { name: 'ticket_url', value: data.ticketUrl },
      ],
      metadata: baseEvent,
    };
  }

  if (provider === 'interakt') {
    return {
      countryCode: '+91',
      phoneNumber: data.phone10,
      type: 'Template',
      template: {
        name: 'marbs_digital_ticket',
        languageCode: 'en',
        bodyValues: [data.fullName, data.ticketId, data.tierName, data.ticketUrl],
      },
      metadata: baseEvent,
    };
  }

  if (provider === 'aisensy') {
    return {
      campaignName: 'marbs_digital_ticket',
      destination: e164,
      userName: data.fullName,
      templateParams: [data.fullName, data.ticketId, data.tierName, data.ticketUrl],
      metadata: baseEvent,
    };
  }

  if (provider === 'meta_cloud') {
    return {
      messaging_product: 'whatsapp',
      to: e164,
      type: 'text',
      text: {
        preview_url: true,
        body: `Namaskar ${data.fullName}! Your official ${data.eventTitle} e-ticket (${data.ticketId} · ${data.tierName}) is ready. Open & download your QR pass here: ${data.ticketUrl}`,
      },
    };
  }

  return baseEvent;
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
    ? forwarded.split(',')[0].trim()
    : req.socket?.remoteAddress || 'unknown';

  if (!checkRateLimit(clientIp)) {
    sendJson(res, 429, { ok: false, error: 'Too many requests. Please try again shortly.' });
    return;
  }

  let body: SendTicketPayload;
  try {
    body = await readBody(req);
  } catch {
    sendJson(res, 400, { ok: false, error: 'Invalid JSON request body' });
    return;
  }

  const eventType =
    body.eventType === 'approved' || body.eventType === 'test' ? body.eventType : 'issued';
  const ticketId = String(body.ticketId || '').trim().toUpperCase().slice(0, 40);
  const verificationHash = String(body.verificationHash || '').trim().toUpperCase().slice(0, 32);
  const tierId = String(body.tierId || '').trim().slice(0, 80);
  const fullName = String(body.fullName || '').trim().slice(0, 120);
  const phone10 = String(body.phone || '').replace(/\D/g, '').slice(-10);
  const email = String(body.email || '').trim().slice(0, 160);
  const tierName = String(body.tierName || 'Festival Pass').trim().slice(0, 120);
  const entryZone = String(body.entryZone || 'Main Ground').trim().slice(0, 80);
  const eventNight = String(body.eventNight || '16–18 April 2027').trim().slice(0, 120);
  const gateTime = String(body.gateTime || '5:30 PM IST').trim().slice(0, 60);
  const venue = String(body.venue || 'Matia, Goalpara, Assam').trim().slice(0, 160);
  const eventTitle = String(body.eventTitle || 'Matia Anchalik Rongali Bihu Sanmilani').trim().slice(0, 160);
  const quantity = Math.max(1, Math.min(10, Math.round(Number(body.quantity) || 1)));
  const totalAmount = Math.max(0, Math.min(1_000_000, Math.round(Number(body.totalAmount) || 0)));
  const status = String(body.status || 'approved').trim().slice(0, 24);
  const rawTicketUrl = String(body.ticketUrl || '').trim();
  const ticketUrl =
    /^https?:\/\//i.test(rawTicketUrl) && rawTicketUrl.length <= 400
      ? rawTicketUrl
      : `https://matiaanchalikrongalibihu.vercel.app/ticket/${encodeURIComponent(ticketId)}`;

  if (!/^[A-Z0-9-]{6,40}$/.test(ticketId) || !fullName || !/^[6-9]\d{9}$/.test(phone10)) {
    sendJson(res, 400, { ok: false, error: 'Missing or invalid ticket details.' });
    return;
  }

  // Verify cryptographic signature for non-test requests to prevent arbitrary relay abuse
  if (eventType !== 'test') {
    const expectedHash = computeTicketHashServer(ticketId, phone10, tierId);
    if (!verificationHash || verificationHash !== expectedHash) {
      sendJson(res, 403, { ok: false, error: 'Invalid ticket verification hash.' });
      return;
    }
  }

  const results: {
    ok: boolean;
    email: { status: string; message?: string };
    webhook: { status: string; message?: string };
  } = {
    ok: true,
    email: { status: 'skipped' },
    webhook: { status: 'skipped' },
  };

  // 1. Optional Automatic Email via Resend (server-side RESEND_API_KEY only)
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (body.sendEmail && validEmail) {
    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() ||
      'Matia Rongali Bihu <tickets@matiaanchalikrongalibihu.org>';

    if (!resendApiKey) {
      results.email = {
        status: 'unconfigured',
        message: 'Add RESEND_API_KEY in server environment variables to send automated emails.',
      };
    } else {
      const safeName = escapeHtml(fullName);
      const safeTitle = escapeHtml(eventTitle);
      const safeTier = escapeHtml(tierName);
      const safeZone = escapeHtml(entryZone);
      const safeNight = escapeHtml(eventNight);
      const safeGate = escapeHtml(gateTime);
      const safeVenue = escapeHtml(venue);
      const safeId = escapeHtml(ticketId);
      const safeUrl = escapeHtml(ticketUrl);
      const amountLabel = totalAmount > 0 ? `Rs. ${totalAmount.toLocaleString('en-IN')}` : 'Free Entry';

      const plainText = [
        `Namaskar ${fullName},`,
        '',
        `Your official Digital E-Ticket Pass for ${eventTitle} is ready.`,
        '',
        `Open & Download Your Pass (QR): ${ticketUrl}`,
        '',
        `Ticket ID: ${ticketId}`,
        `Pass Tier: ${tierName} (${quantity} ${quantity === 1 ? 'Guest' : 'Guests'})`,
        `Entry Zone: ${entryZone}`,
        `Event Date: ${eventNight}`,
        `Gates Open: ${gateTime}`,
        `Venue: ${venue}`,
        `Pass Value: ${amountLabel}`,
        '',
        `Please show the QR code at the Matia entry gate for instant verification.`,
        '',
        `Regards,`,
        `Matia Anchalik Rongali Bihu Sanmilani Committee`,
      ].join('\n');

      const htmlBody = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f7f2e7;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1c100c;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e5d8bf;border-radius:14px;overflow:hidden;">
      <div style="background:#170d0b;color:#efe5ce;padding:22px 24px;border-bottom:3px solid #d3a347;">
        <p style="margin:0;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#d3a347;">Official Digital E-Ticket</p>
        <h1 style="margin:6px 0 0;font-size:20px;font-weight:700;">${safeTitle}</h1>
      </div>
      <div style="padding:24px;line-height:1.55;font-size:14px;">
        <p style="margin:0 0 12px;">Namaskar <strong>${safeName}</strong>,</p>
        <p style="margin:0 0 18px;">Your digital festival pass has been issued. Open your personal pass page below to view your scannable QR code or download the PNG ticket.</p>
        <div style="background:#faf6ee;border:1px solid #e5d8bf;border-radius:10px;padding:14px 16px;margin-bottom:18px;font-size:13px;">
          <div><strong>Ticket ID:</strong> ${safeId}</div>
          <div><strong>Pass Tier:</strong> ${safeTier} (${quantity} ${quantity === 1 ? 'Guest' : 'Guests'})</div>
          <div><strong>Entry Zone:</strong> ${safeZone}</div>
          <div><strong>Date:</strong> ${safeNight} · Gates Open ${safeGate}</div>
          <div><strong>Venue:</strong> ${safeVenue}</div>
        </div>
        <p style="margin:0 0 18px;">
          <a href="${safeUrl}" style="display:inline-block;background:#8a151e;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;font-size:13px;">Open Digital E-Ticket Pass</a>
        </p>
        <p style="margin:0;font-size:12px;color:#6b5b4e;">Direct link: ${safeUrl}</p>
      </div>
    </div>
  </body>
</html>`;

      const resendPayload: Record<string, unknown> = {
        from: fromEmail,
        to: [email],
        subject: `${eventTitle} — Your Digital Pass (${ticketId})`,
        text: plainText,
        html: htmlBody,
      };
      const cleanReplyTo = String(body.replyToEmail || '').trim();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanReplyTo)) {
        resendPayload.reply_to = cleanReplyTo;
      }

      try {
        const resendRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(resendPayload),
          signal: AbortSignal.timeout(8000),
        });
        if (resendRes.ok) {
          results.email = { status: 'sent' };
        } else {
          results.email = {
            status: 'failed',
            message: `Resend responded with HTTP ${resendRes.status}`,
          };
        }
      } catch (err) {
        results.email = {
          status: 'failed',
          message: err instanceof Error ? err.message : 'Email request failed',
        };
      }
    }
  }

  // 2. Optional WhatsApp / Automation Webhook (Wati, Interakt, AiSensy, Meta Cloud, or Custom)
  if (body.sendWebhook) {
    const targetWebhookUrl = (process.env.TICKET_WEBHOOK_URL || body.webhookUrl || '').trim();
    if (!targetWebhookUrl) {
      results.webhook = {
        status: 'unconfigured',
        message: 'Configure a Webhook URL in CMS Ticket Settings or TICKET_WEBHOOK_URL in env vars.',
      };
    } else if (!isSafeExternalHttpsUrl(targetWebhookUrl)) {
      results.webhook = {
        status: 'rejected',
        message: 'Webhook URL must be a valid public HTTPS endpoint.',
      };
    } else {
      const provider =
        body.webhookProvider === 'wati' ||
        body.webhookProvider === 'interakt' ||
        body.webhookProvider === 'aisensy' ||
        body.webhookProvider === 'meta_cloud'
          ? body.webhookProvider
          : 'generic';

      const webhookBody = buildWebhookBody(provider, {
        eventType,
        ticketId,
        fullName,
        phone10,
        email,
        tierName,
        entryZone,
        eventNight,
        gateTime,
        venue,
        eventTitle,
        quantity,
        totalAmount,
        status,
        ticketUrl,
      });

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (process.env.TICKET_WEBHOOK_SECRET?.trim()) {
        headers['X-Webhook-Secret'] = process.env.TICKET_WEBHOOK_SECRET.trim();
      }
      if (process.env.WHATSAPP_API_TOKEN?.trim()) {
        headers.Authorization = `Bearer ${process.env.WHATSAPP_API_TOKEN.trim()}`;
      }

      try {
        const whRes = await fetch(targetWebhookUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(webhookBody),
          signal: AbortSignal.timeout(8000),
        });
        if (whRes.ok) {
          results.webhook = { status: 'sent' };
        } else {
          results.webhook = {
            status: 'failed',
            message: `Webhook responded with HTTP ${whRes.status}`,
          };
        }
      } catch (err) {
        results.webhook = {
          status: 'failed',
          message: err instanceof Error ? err.message : 'Webhook delivery failed',
        };
      }
    }
  }

  sendJson(res, 200, results);
}
