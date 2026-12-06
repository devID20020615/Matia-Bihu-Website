import {
  TicketAutomationConfig,
  TicketBookingRecord,
  TicketDesignConfig,
} from '../types/cms';

/**
 * Strips spaces, dashes, and leading +91 / 91 / 0 to return a clean 10-digit Indian mobile number.
 */
export function normalizeIndianPhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits.slice(0, 10);
}

/**
 * Validates an Indian mobile number (+91 followed by 10 digits starting with 6-9).
 */
export function isValidIndianMobile(raw: string): boolean {
  const d = normalizeIndianPhone(raw);
  return /^[6-9]\d{9}$/.test(d);
}

export function formatIndianPhone(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (trimmed.includes('•') || trimmed.includes('*')) {
    return trimmed;
  }
  const d = normalizeIndianPhone(trimmed);
  if (d.length === 10) {
    return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
  }
  return trimmed ? `+91 ${d}` : '+91';
}

/**
 * Masks a 10-digit phone number for the public shareable /ticket/:ticketId pass page.
 */
export function maskIndianPhone(raw: string): string {
  const d = normalizeIndianPhone(raw);
  if (d.length === 10) {
    return `+91 ••••• •${d.slice(6)}`;
  }
  return '+91 ••••• •••••';
}

export function getPublicTicketUrl(ticketId: string): string {
  const cleanId = encodeURIComponent(ticketId.trim().toUpperCase());
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://matiaanchalikrongalibihu.vercel.app';
  return `${origin}/ticket/${cleanId}`;
}

/**
 * Deterministic 12-char uppercase hex signature so every generated QR pass can be cryptographically checked at the gate.
 */
export function computeTicketHash(ticketId: string, phone10: string, tierId: string): string {
  const input = `MARBS::2027::${ticketId.trim().toUpperCase()}::${normalizeIndianPhone(phone10)}::${tierId.trim()}`;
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

const UNMISTAKABLE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/**
 * Generates an easy-to-read unique ticket ID like MARBS-2027-4K9X.
 */
export function generateUniqueTicketId(prefix = 'MARBS-2027'): string {
  const cleanPrefix = (prefix || 'MARBS-2027').replace(/[^A-Za-z0-9-]/g, '').toUpperCase() || 'MARBS-2027';
  const randBytes = new Uint8Array(4);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(randBytes);
  } else {
    for (let i = 0; i < 4; i++) {
      randBytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += UNMISTAKABLE_CHARS[randBytes[i] % UNMISTAKABLE_CHARS.length];
  }
  return `${cleanPrefix}-${suffix}`;
}

export function encodeTicketQrPayload(ticketId: string, verificationHash: string): string {
  return `MARBS|${ticketId.trim().toUpperCase()}|${verificationHash.trim().toUpperCase()}`;
}

export interface ParsedTicketScan {
  ticketId: string | null;
  verificationHash: string | null;
  phone: string | null;
  raw: string;
}

export function parseTicketQrPayload(rawInput: string): ParsedTicketScan {
  const raw = String(rawInput || '').trim();
  if (!raw) {
    return { ticketId: null, verificationHash: null, phone: null, raw };
  }

  // Format: MARBS|MARBS-2027-XXXX|HASH
  if (raw.toUpperCase().startsWith('MARBS|')) {
    const parts = raw.split('|').map((p) => p.trim());
    if (parts.length >= 2 && parts[1]) {
      return {
        ticketId: parts[1].toUpperCase(),
        verificationHash: parts[2] ? parts[2].toUpperCase() : null,
        phone: null,
        raw,
      };
    }
  }

  // Direct ticket ID match e.g. MARBS-2027-XXXX
  const idMatch = raw.toUpperCase().match(/[A-Z]{3,10}-\d{4}-[A-Z0-9]{4,8}/);
  if (idMatch) {
    return { ticketId: idMatch[0], verificationHash: null, phone: null, raw };
  }

  // Phone number lookup
  const digits = normalizeIndianPhone(raw);
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return { ticketId: null, verificationHash: null, phone: digits, raw };
  }

  return { ticketId: raw.toUpperCase(), verificationHash: null, phone: null, raw };
}

export function formatTimestampReadable(ts: unknown): string {
  if (!ts) return '—';
  let date: Date | null = null;
  if (ts instanceof Date) {
    date = ts;
  } else if (typeof ts === 'number') {
    date = new Date(ts);
  } else if (typeof ts === 'object' && ts !== null) {
    const maybe = ts as { toDate?: () => Date; seconds?: number };
    if (typeof maybe.toDate === 'function') {
      date = maybe.toDate();
    } else if (typeof maybe.seconds === 'number') {
      date = new Date(maybe.seconds * 1000);
    }
  }
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildWhatsappTicketMessage(
  booking: TicketBookingRecord,
  design: TicketDesignConfig
): string {
  const passCount = booking.quantity > 1 ? `${booking.quantity} Passes` : '1 Pass';
  const amountText = booking.totalAmount > 0 ? `₹${booking.totalAmount.toLocaleString('en-IN')}` : 'Free Entry';
  const passUrl = getPublicTicketUrl(booking.ticketId);
  return [
    `Namaskar ${booking.fullName}!`,
    ``,
    `Your official Digital E-Ticket Pass for *${design.eventTitle}* is confirmed.`,
    ``,
    `*View & Download Official Pass (QR):*`,
    passUrl,
    ``,
    `*Ticket ID:* ${booking.ticketId}`,
    `*Pass Tier:* ${booking.tierName} (${passCount})`,
    `*Entry Zone:* ${booking.entryZone || 'Main Ground'}`,
    `*Event Date:* ${booking.eventNight || design.eventDate}`,
    `*Gate Opens:* ${design.gateTime}`,
    `*Venue:* ${design.venue}`,
    `*Pass Value:* ${amountText}`,
    ``,
    `Open the link above to view or download your QR pass and show it at the Matia entry gate for instant verification. Rongali Bihur Hiyabhora Xubhesa!`,
  ].join('\n');
}

export function buildWhatsappSendUrl(
  booking: TicketBookingRecord,
  design: TicketDesignConfig
): string {
  const phone10 = normalizeIndianPhone(booking.phone);
  const msg = encodeURIComponent(buildWhatsappTicketMessage(booking, design));
  return `https://wa.me/91${phone10}?text=${msg}`;
}

/**
 * Generates a "Save Link to My WhatsApp" URL for attendees right after auto-issued booking.
 */
export function buildSelfWhatsappSaveUrl(
  booking: {
    ticketId: string;
    fullName: string;
    phone: string;
    tierName: string;
    entryZone: string;
    eventNight: string;
    quantity: number;
  },
  design: TicketDesignConfig
): string {
  const phone10 = normalizeIndianPhone(booking.phone);
  const passUrl = getPublicTicketUrl(booking.ticketId);
  const passCount = booking.quantity > 1 ? `${booking.quantity} Passes` : '1 Pass';
  const text = [
    `My Official E-Ticket — *${design.eventTitle}*`,
    ``,
    `Open / Download Digital Pass (QR):`,
    passUrl,
    ``,
    `Ticket ID: ${booking.ticketId}`,
    `Name: ${booking.fullName}`,
    `Tier: ${booking.tierName} (${passCount})`,
    `Date: ${booking.eventNight || design.eventDate}`,
    `Gate Opens: ${design.gateTime}`,
    `Venue: ${design.venue}`,
  ].join('\n');
  const encoded = encodeURIComponent(text);
  return phone10.length === 10
    ? `https://wa.me/91${phone10}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

/**
 * Parses event date/time into calendar start/end timestamps (defaults to 16 April 2027, 5:30 PM IST).
 */
function resolveEventCalendarDates(eventDateText: string): { startUtc: string; endUtc: string } {
  const yearMatch = String(eventDateText || '').match(/\b(20\d{2})\b/);
  const year = yearMatch ? Number(yearMatch[1]) : 2027;
  const dayMatch = String(eventDateText || '').match(/\b(\d{1,2})\b/);
  const day = dayMatch ? Math.min(28, Math.max(1, Number(dayMatch[1]))) : 16;
  const monthNames = [
    'jan', 'feb', 'mar', 'apr', 'may', 'jun',
    'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
  ];
  const lower = String(eventDateText || '').toLowerCase();
  const foundMonth = monthNames.findIndex((m) => lower.includes(m));
  const month = foundMonth >= 0 ? foundMonth : 3; // April (0-indexed)

  // 5:30 PM IST = 12:00 PM UTC; 10:30 PM IST = 17:00 UTC
  const start = new Date(Date.UTC(year, month, day, 12, 0, 0));
  const end = new Date(Date.UTC(year, month, day, 17, 0, 0));
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  return { startUtc: fmt(start), endUtc: fmt(end) };
}

export function buildGoogleCalendarUrl(
  ticket: {
    ticketId: string;
    fullName: string;
    tierName: string;
    entryZone: string;
    eventNight: string;
    quantity: number;
  },
  design: TicketDesignConfig
): string {
  const { startUtc, endUtc } = resolveEventCalendarDates(ticket.eventNight || design.eventDate);
  const passUrl = getPublicTicketUrl(ticket.ticketId);
  const title = `${design.eventTitle} — ${ticket.tierName}`;
  const details = [
    `Official Digital E-Ticket Pass`,
    `Ticket ID: ${ticket.ticketId}`,
    `Pass Holder: ${ticket.fullName}`,
    `Tier: ${ticket.tierName} (${ticket.quantity} ${ticket.quantity === 1 ? 'Guest' : 'Guests'})`,
    `Entry Zone: ${ticket.entryZone}`,
    `Gates Open: ${design.gateTime}`,
    ``,
    `View / Download QR Pass: ${passUrl}`,
  ].join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${startUtc}/${endUtc}`,
    location: design.venue || 'Matia, Goalpara, Assam',
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadTicketIcsFile(
  ticket: {
    ticketId: string;
    fullName: string;
    tierName: string;
    entryZone: string;
    eventNight: string;
    quantity: number;
  },
  design: TicketDesignConfig
): void {
  const { startUtc, endUtc } = resolveEventCalendarDates(ticket.eventNight || design.eventDate);
  const passUrl = getPublicTicketUrl(ticket.ticketId);
  const esc = (s: string) =>
    String(s || '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\n/g, '\\n');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Matia Anchalik Rongali Bihu Sanmilani//Digital E-Ticket//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${ticket.ticketId}@matiaanchalikrongalibihu.vercel.app`,
    `DTSTAMP:${startUtc}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:${esc(`${design.eventTitle} — ${ticket.tierName}`)}`,
    `LOCATION:${esc(design.venue || 'Matia, Goalpara, Assam')}`,
    `DESCRIPTION:${esc(`Official E-Ticket Pass (${ticket.ticketId}) for ${ticket.fullName}. Entry Zone: ${ticket.entryZone}. Gates Open: ${design.gateTime}. Open QR Pass: ${passUrl}`)}`,
    `URL:${passUrl}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${ticket.ticketId}_Rongali_Bihu.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export interface AutomatedDeliveryResult {
  ok: boolean;
  email?: { status: string; message?: string };
  webhook?: { status: string; message?: string };
  error?: string;
}

/**
 * Triggers optional serverless /api/send-ticket delivery (Resend email and/or WhatsApp API webhook).
 * Non-blocking and safe if server API keys have not been configured yet.
 */
export async function triggerAutomatedTicketDelivery(params: {
  booking: TicketBookingRecord;
  design: TicketDesignConfig;
  automation?: TicketAutomationConfig;
  eventType: 'issued' | 'approved' | 'test';
}): Promise<AutomatedDeliveryResult> {
  const { booking, design, automation, eventType } = params;
  const shouldEmail = Boolean(automation?.emailEnabled && booking.email);
  const shouldWebhook = Boolean(automation?.webhookEnabled);

  if (eventType !== 'test' && !shouldEmail && !shouldWebhook) {
    return {
      ok: true,
      email: { status: 'disabled' },
      webhook: { status: 'disabled' },
    };
  }

  try {
    const res = await fetch('/api/send-ticket', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventType,
        ticketId: booking.ticketId,
        verificationHash: booking.verificationHash,
        tierId: booking.tierId,
        fullName: booking.fullName,
        phone: normalizeIndianPhone(booking.phone),
        email: booking.email || '',
        tierName: booking.tierName,
        entryZone: booking.entryZone,
        eventNight: booking.eventNight || design.eventDate,
        gateTime: design.gateTime,
        venue: design.venue,
        eventTitle: design.eventTitle,
        quantity: booking.quantity,
        totalAmount: booking.totalAmount,
        status: booking.status,
        ticketUrl: getPublicTicketUrl(booking.ticketId),
        sendEmail: eventType === 'test' ? Boolean(automation?.emailEnabled) : shouldEmail,
        sendWebhook: eventType === 'test' ? Boolean(automation?.webhookEnabled) : shouldWebhook,
        webhookUrl: automation?.webhookUrl || '',
        webhookProvider: automation?.webhookProvider || 'generic',
        replyToEmail: automation?.replyToEmail || '',
      }),
    });
    const data = (await res.json().catch(() => ({}))) as Partial<AutomatedDeliveryResult>;
    return { ...data, ok: res.ok && data.ok !== false };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Automated delivery request failed',
    };
  }
}

/**
 * Web Audio feedback cues for Gate QR Scanner (zero external audio files needed).
 */
function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    return new Ctx();
  } catch {
    return null;
  }
}

export function playScanSuccessChime(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [880, 1108.73, 1318.51]; // A5 -> C#6 -> E6 warm chime
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + i * 0.08);
    gain.gain.setValueAtTime(0.001, now + i * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.18, now + i * 0.08 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.08);
    osc.stop(now + i * 0.08 + 0.25);
  });
  window.setTimeout(() => {
    void ctx.close().catch(() => {});
  }, 600);
}

export function playScanDuplicateTone(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [0, 0.16].forEach((offset) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now + offset);
    osc.frequency.linearRampToValueAtTime(320, now + offset + 0.12);
    gain.gain.setValueAtTime(0.2, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.14);
  });
  window.setTimeout(() => {
    void ctx.close().catch(() => {});
  }, 500);
}

export function playScanErrorTone(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(210, now);
  osc.frequency.linearRampToValueAtTime(140, now + 0.28);
  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.31);
  window.setTimeout(() => {
    void ctx.close().catch(() => {});
  }, 450);
}

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    const timer = window.setTimeout(() => resolve(null), 5000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawGamosaBorder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  crimson: string,
  gold: string
) {
  ctx.save();
  ctx.fillStyle = crimson;
  ctx.fillRect(x, y, width, 5);
  ctx.fillStyle = gold;
  ctx.fillRect(x, y + 6, width, 2);

  const step = 30;
  const cy = y + 18;
  for (let px = x + 15; px < x + width - 10; px += step) {
    ctx.fillStyle = crimson;
    ctx.beginPath();
    ctx.moveTo(px, cy - 7);
    ctx.lineTo(px + 9, cy);
    ctx.lineTo(px, cy + 7);
    ctx.lineTo(px - 9, cy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(px, cy - 3);
    ctx.lineTo(px + 4, cy);
    ctx.lineTo(px, cy + 3);
    ctx.lineTo(px - 4, cy);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = gold;
  ctx.fillRect(x, y + 28, width, 2);
  ctx.fillStyle = crimson;
  ctx.fillRect(x, y + 31, width, 5);
  ctx.restore();
}

/**
 * Splits text into wrapped lines that strictly fit within maxWidth, breaking long tokens if needed.
 * Never silently overlaps adjacent elements.
 */
function measureWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const clean = String(text || '').trim();
  if (!clean) return ['—'];

  const rawWords = clean.split(/\s+/);
  const tokens: string[] = [];

  // Break any single ultra-long token that exceeds maxWidth
  for (const w of rawWords) {
    if (ctx.measureText(w).width <= maxWidth) {
      tokens.push(w);
    } else {
      let chunk = '';
      for (const ch of w) {
        if (chunk && ctx.measureText(chunk + ch).width > maxWidth) {
          tokens.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      if (chunk) tokens.push(chunk);
    }
  }

  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < tokens.length; i++) {
    const candidate = current ? `${current} ${tokens[i]}` : tokens[i];
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      if (lines.length >= maxLines - 1) {
        let rest = tokens.slice(i).join(' ');
        if (ctx.measureText(rest).width > maxWidth) {
          while (rest.length > 3 && ctx.measureText(`${rest}…`).width > maxWidth) {
            rest = rest.slice(0, -1);
          }
          rest = `${rest}…`;
        }
        lines.push(rest);
        return lines;
      }
      current = tokens[i];
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : ['—'];
}

function drawLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  topBaselineY: number,
  lineHeight: number,
  align: CanvasTextAlign = 'left'
): number {
  const prevAlign = ctx.textAlign;
  ctx.textAlign = align;
  let y = topBaselineY;
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  ctx.textAlign = prevAlign;
  return y;
}

export interface TicketRenderData {
  ticketId: string;
  verificationHash: string;
  fullName: string;
  phone: string;
  tierName: string;
  entryZone: string;
  eventNight: string;
  quantity: number;
  totalAmount: number;
  status: TicketBookingRecord['status'];
}

/**
 * Renders a crisp 2x vertical concert/cultural Digital E-Ticket Pass onto an HTML5 Canvas
 * with dynamic vertical height calculation so text never clips or overlaps (zero barcodes).
 */
export async function renderTicketToCanvas(
  ticket: TicketRenderData,
  design: TicketDesignConfig
): Promise<HTMLCanvasElement> {
  const W = 860;
  const pad = 34;
  const cardX = pad;
  const cardY = pad;
  const cardW = W - pad * 2;
  const innerX = cardX + 42;
  const innerW = cardW - 84;
  const notchR = 24;

  // Offscreen measurement context
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = W;
  measureCanvas.height = 100;
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) throw new Error('Canvas 2D context unavailable');

  const isCheckedIn = ticket.status === 'checked_in';
  const isCancelled = ticket.status === 'cancelled';
  const isPending = ticket.status === 'pending';
  const statusLabel = isCancelled
    ? 'CANCELLED'
    : isCheckedIn
      ? 'CHECKED IN'
      : isPending
        ? 'PENDING'
        : 'VALID PASS';

  const bgFrom = design.bgFrom || '#170d0b';
  const bgTo = design.bgTo || '#2c1310';
  const accentCol = design.accentColor || '#d3a347';
  const badgeCol = design.badgeColor || '#8a151e';
  const textCol = design.textColor || '#efe5ce';
  const mutedCol = `${textCol}b3`;
  const statusColor = isCancelled
    ? '#f87171'
    : isCheckedIn
      ? '#34d399'
      : isPending
        ? '#fbbf24'
        : accentCol;

  const fontSans600 = (sz: number) => `600 ${sz}px "Hanken Grotesk", system-ui, sans-serif`;
  const fontSans700 = (sz: number) => `700 ${sz}px "Hanken Grotesk", system-ui, sans-serif`;
  const fontSerif700 = (sz: number) => `700 ${sz}px "Cormorant Garamond", Georgia, serif`;
  const fontMono600 = (sz: number) => `600 ${sz}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  const fontMono700 = (sz: number) => `700 ${sz}px ui-monospace, SFMono-Regular, Menlo, monospace`;

  // Pre-load images in parallel
  const qrPayload = encodeTicketQrPayload(ticket.ticketId, ticket.verificationHash);
  const [logoImg, singerImg, qrDataUrl] = await Promise.all([
    design.showLogo && design.logoUrl ? loadImageSafe(design.logoUrl) : Promise.resolve(null),
    design.showSingerPhoto && design.singerPhotoUrl
      ? loadImageSafe(design.singerPhotoUrl)
      : Promise.resolve(null),
    import('qrcode').then((mod) =>
      mod.default.toDataURL(qrPayload, {
        width: 340,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#111111', light: '#ffffff' },
      })
    ),
  ]);
  const qrImg = await loadImageSafe(qrDataUrl);

  // ===== PASS 1: EXACT VERTICAL MEASUREMENT =====
  // Top Gamosa takes 36px at cardY + 14 (ends at cardY + 50)
  let curY = cardY + 76;

  // 1. Eyebrow + Status Pill Row
  mctx.font = fontMono700(15);
  const statusPillW = Math.ceil(mctx.measureText(statusLabel).width + 32);
  const statusPillH = 34;
  const eyebrowMaxW = innerW - statusPillW - 18;
  mctx.font = fontSans600(16);
  const eyebrowLines = measureWrappedLines(
    mctx,
    (design.eventSubtitle || '51ST CULTURAL NIGHT · OFFICIAL E-TICKET').toUpperCase(),
    eyebrowMaxW,
    2
  );
  const eyebrowBlockH = Math.max(statusPillH, eyebrowLines.length * 22);
  const eyebrowY = curY;
  curY += eyebrowBlockH + 20;

  // 2. Logo + Event Title + Location Pill
  const hasLogo = Boolean(logoImg);
  const logoSize = 82;
  const titleX = hasLogo ? innerX + logoSize + 20 : innerX;
  const titleMaxW = innerW - (hasLogo ? logoSize + 20 : 0);
  mctx.font = fontSerif700(36);
  const titleLines = measureWrappedLines(
    mctx,
    design.eventTitle || 'Matia Anchalik Rongali Bihu Sanmilani',
    titleMaxW,
    3
  );
  const locationPillH = 30;
  const titleBlockH = Math.max(hasLogo ? logoSize : 0, titleLines.length * 42 + 12 + locationPillH);
  const brandHeaderY = curY;
  curY += titleBlockH + 26;

  // 3. Framed Singer Photo + Dedicated Caption Footer (Zero overlapping badges)
  const photoBoxY = curY;
  const photoImgH = Math.round((innerW * 10) / 16); // clean 16:10 aspect ratio
  mctx.font = fontSans600(15);
  const artistNightLines = measureWrappedLines(
    mctx,
    (design.featuredArtistNight || ticket.eventNight || 'CULTURAL NIGHT').toUpperCase(),
    innerW - 44,
    2
  );
  mctx.font = fontSerif700(32);
  const artistNameLines = measureWrappedLines(
    mctx,
    design.featuredArtistName || 'Featured Live Performance',
    innerW - 44,
    2
  );
  const artistCaptionH = 18 + artistNightLines.length * 21 + 6 + artistNameLines.length * 36 + 18;
  const photoTotalH = design.showSingerPhoto ? photoImgH + artistCaptionH : 0;
  if (design.showSingerPhoto) {
    curY += photoTotalH + 22;
  }

  // 4. Dedicated Pass Tier & Price Strip
  const tierStripY = curY;
  const priceStr =
    ticket.totalAmount > 0 ? `₹${ticket.totalAmount.toLocaleString('en-IN')}` : 'FREE ENTRY';
  mctx.font = fontMono700(22);
  const priceBoxW = design.showPrice ? Math.ceil(mctx.measureText(priceStr).width + 36) : 0;
  const tierMaxW = innerW - 44 - (design.showPrice ? priceBoxW + 18 : 0);
  mctx.font = fontSans700(22);
  const tierLines = measureWrappedLines(
    mctx,
    (ticket.tierName || 'FESTIVAL PASS').toUpperCase(),
    tierMaxW,
    2
  );
  const tierStripH = Math.max(76, 20 + 18 + tierLines.length * 27 + 16);
  curY += tierStripH + 22;

  // 5. Structured Attendee & Event Details Box
  const detailsBoxY = curY;
  const boxPadX = 28;
  const boxPadY = 24;
  const boxInnerW = innerW - boxPadX * 2;
  const halfColW = (boxInnerW - 26) / 2;

  mctx.font = fontSerif700(36);
  const guestNameLines = measureWrappedLines(mctx, ticket.fullName || 'Guest Name', boxInnerW, 3);
  const guestBlockH = 22 + guestNameLines.length * 40 + 18;

  mctx.font = fontSans600(21);
  const phoneLines = measureWrappedLines(mctx, formatIndianPhone(ticket.phone), halfColW, 2);
  const admitsStr = `${ticket.quantity} ${ticket.quantity === 1 ? 'Guest' : 'Guests'} · ${ticket.entryZone || 'Main Ground'}`;
  const admitsLines = measureWrappedLines(mctx, admitsStr, halfColW, 3);
  const row2H = 22 + Math.max(phoneLines.length, admitsLines.length) * 28 + 20;

  const dateLines = measureWrappedLines(
    mctx,
    ticket.eventNight || design.eventDate || '16–18 April 2027',
    halfColW,
    3
  );
  const gateLines = measureWrappedLines(mctx, design.gateTime || '5:30 PM IST', halfColW, 2);
  const row3H = 22 + Math.max(dateLines.length, gateLines.length) * 28 + 20;

  const venueLines = measureWrappedLines(
    mctx,
    design.venue || 'Matia Open-Sky Stage, Goalpara, Assam',
    boxInnerW,
    3
  );
  const venueBlockH = 22 + venueLines.length * 28;

  const detailsBoxH = boxPadY + guestBlockH + 18 + row2H + row3H + 18 + venueBlockH + boxPadY;
  curY += detailsBoxH + 34;

  // 6. Perforated Stub Line Y
  const stubY = curY;

  // 7. Bottom Stub: Centered Pure-White QR Scan Box + Unique Ticket ID + Footer Note
  const qrBoxSize = 276;
  const qrBoxY = stubY + 34;
  const ticketIdSectionY = qrBoxY + qrBoxSize + 34;

  mctx.font = fontSans600(16);
  const footerNoteText =
    design.footerNote ||
    'Present this QR pass at the Matia Entry Gate for single-scan verification. Keep your screen brightness high.';
  const footerLines = measureWrappedLines(mctx, footerNoteText, innerW - 40, 4);
  const footerStartY = ticketIdSectionY + 104;
  const footerEndY = footerStartY + footerLines.length * 24;

  // Bottom Gamosa (36px) + inner padding
  const cardH = Math.ceil(footerEndY - cardY + 70);
  const H = cardH + pad * 2;

  // ===== PASS 2: HIGH-RES CANVAS RENDERING =====
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Outer dark backdrop
  ctx.fillStyle = '#0b0605';
  ctx.fillRect(0, 0, W, H);

  const traceCardOutline = () => {
    const r = 34;
    ctx.beginPath();
    ctx.moveTo(cardX + r, cardY);
    ctx.lineTo(cardX + cardW - r, cardY);
    ctx.quadraticCurveTo(cardX + cardW, cardY, cardX + cardW, cardY + r);
    ctx.lineTo(cardX + cardW, stubY - notchR);
    ctx.arc(cardX + cardW, stubY, notchR, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(cardX + cardW, cardY + cardH - r);
    ctx.quadraticCurveTo(cardX + cardW, cardY + cardH, cardX + cardW - r, cardY + cardH);
    ctx.lineTo(cardX + r, cardY + cardH);
    ctx.quadraticCurveTo(cardX, cardY + cardH, cardX, cardY + cardH - r);
    ctx.lineTo(cardX, stubY + notchR);
    ctx.arc(cardX, stubY, notchR, Math.PI / 2, -Math.PI / 2, true);
    ctx.lineTo(cardX, cardY + r);
    ctx.quadraticCurveTo(cardX, cardY, cardX + r, cardY);
    ctx.closePath();
  };

  ctx.save();
  traceCardOutline();

  const grad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  grad.addColorStop(0, bgFrom);
  grad.addColorStop(1, bgTo);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();

  // Subtle ambient Muga gold radial glow
  const glow = ctx.createRadialGradient(W / 2, cardY + 180, 30, W / 2, cardY + 240, 440);
  glow.addColorStop(0, `${accentCol}2a`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Top & Bottom Assamese Gamosa Heritage Borders
  drawGamosaBorder(ctx, cardX, cardY + 14, cardW, badgeCol, accentCol);
  drawGamosaBorder(ctx, cardX, cardY + cardH - 50, cardW, badgeCol, accentCol);

  // 1. Render Eyebrow + Unrotated Status Tag
  ctx.fillStyle = accentCol;
  ctx.font = fontSans600(16);
  drawLines(ctx, eyebrowLines, innerX, eyebrowY + 18, 22, 'left');

  const pillX = innerX + innerW - statusPillW;
  drawRoundedRectPath(ctx, pillX, eyebrowY, statusPillW, statusPillH, 10);
  ctx.fillStyle = `${statusColor}22`;
  ctx.fill();
  ctx.strokeStyle = `${statusColor}aa`;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = statusColor;
  ctx.font = fontMono700(15);
  ctx.textAlign = 'center';
  ctx.fillText(statusLabel, pillX + statusPillW / 2, eyebrowY + 22);
  ctx.textAlign = 'left';

  // 2. Render Official Crest + Event Title + Matia Location Badge
  if (logoImg) {
    drawRoundedRectPath(ctx, innerX, brandHeaderY, logoSize, logoSize, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fill();
    ctx.strokeStyle = `${accentCol}55`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.drawImage(logoImg, innerX + 9, brandHeaderY + 9, logoSize - 18, logoSize - 18);
  }

  ctx.fillStyle = textCol;
  ctx.font = fontSerif700(36);
  const afterTitleY = drawLines(ctx, titleLines, titleX, brandHeaderY + 34, 42, 'left');

  // Location Badge ("Matia, Goalpara, Assam")
  const locText = 'MATIA, GOALPARA, ASSAM';
  ctx.font = fontSans600(14);
  const locBadgeW = Math.min(titleMaxW, Math.ceil(ctx.measureText(locText).width + 34));
  const locBadgeY = afterTitleY - 2;
  drawRoundedRectPath(ctx, titleX, locBadgeY, locBadgeW, locationPillH, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fill();
  ctx.strokeStyle = `${accentCol}48`;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Small gold dot marker
  ctx.fillStyle = accentCol;
  ctx.beginPath();
  ctx.arc(titleX + 14, locBadgeY + locationPillH / 2, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `${textCol}e0`;
  ctx.fillText(locText, titleX + 24, locBadgeY + 20);

  // 3. Render Framed Singer Photo + Dedicated Caption Footer
  if (design.showSingerPhoto) {
    ctx.save();
    drawRoundedRectPath(ctx, innerX, photoBoxY, innerW, photoTotalH, 22);
    ctx.fillStyle = '#0c0605';
    ctx.fill();
    ctx.clip();

    if (singerImg && singerImg.naturalWidth > 0) {
      const iw = singerImg.naturalWidth;
      const ih = singerImg.naturalHeight;
      const boxRatio = innerW / photoImgH;
      const imgRatio = iw / ih;
      const posX = (Number.isFinite(design.singerPhotoPosX) ? design.singerPhotoPosX : 50) / 100;
      const posY = (Number.isFinite(design.singerPhotoPosY) ? design.singerPhotoPosY : 18) / 100;

      let drawW = innerW;
      let drawH = photoImgH;
      if (design.singerPhotoFit === 'contain') {
        if (imgRatio > boxRatio) {
          drawW = innerW;
          drawH = innerW / imgRatio;
        } else {
          drawH = photoImgH;
          drawW = photoImgH * imgRatio;
        }
      } else {
        if (imgRatio > boxRatio) {
          drawH = photoImgH;
          drawW = photoImgH * imgRatio;
        } else {
          drawW = innerW;
          drawH = innerW / imgRatio;
        }
      }
      const dx = innerX + (innerW - drawW) * posX;
      const dy = photoBoxY + (photoImgH - drawH) * posY;

      // Clip photo strictly to top photoImgH band so it never bleeds into caption footer
      ctx.save();
      ctx.beginPath();
      ctx.rect(innerX, photoBoxY, innerW, photoImgH);
      ctx.clip();
      ctx.drawImage(singerImg, dx, dy, drawW, drawH);

      // Subtle bottom edge blend
      const edgeGrad = ctx.createLinearGradient(0, photoBoxY + photoImgH - 70, 0, photoBoxY + photoImgH);
      edgeGrad.addColorStop(0, 'rgba(12,6,5,0)');
      edgeGrad.addColorStop(1, 'rgba(12,6,5,0.72)');
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(innerX, photoBoxY + photoImgH - 70, innerW, 70);
      ctx.restore();
    }

    // Dedicated Artist Caption Footer Bar below image
    const capY = photoBoxY + photoImgH;
    ctx.fillStyle = 'rgba(10,5,4,0.88)';
    ctx.fillRect(innerX, capY, innerW, artistCaptionH);
    ctx.strokeStyle = `${accentCol}3d`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(innerX, capY);
    ctx.lineTo(innerX + innerW, capY);
    ctx.stroke();

    ctx.fillStyle = accentCol;
    ctx.font = fontSans600(15);
    const afterNightY = drawLines(ctx, artistNightLines, innerX + 22, capY + 32, 21, 'left');

    ctx.fillStyle = '#fff8ec';
    ctx.font = fontSerif700(32);
    drawLines(ctx, artistNameLines, innerX + 22, afterNightY + 14, 36, 'left');

    ctx.restore();

    // Outer frame stroke
    ctx.strokeStyle = `${accentCol}5c`;
    ctx.lineWidth = 1.8;
    drawRoundedRectPath(ctx, innerX, photoBoxY, innerW, photoTotalH, 22);
    ctx.stroke();
  }

  // 4. Render Dedicated Pass Tier & Price Strip
  drawRoundedRectPath(ctx, innerX, tierStripY, innerW, tierStripH, 16);
  ctx.fillStyle = badgeCol;
  ctx.fill();
  ctx.strokeStyle = `${accentCol}66`;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,248,236,0.78)';
  ctx.font = fontMono600(13);
  ctx.fillText('PASS TIER', innerX + 22, tierStripY + 26);

  ctx.fillStyle = '#fff8ec';
  ctx.font = fontSans700(22);
  drawLines(ctx, tierLines, innerX + 22, tierStripY + 54, 27, 'left');

  if (design.showPrice) {
    const pBoxH = 44;
    const pBoxX = innerX + innerW - priceBoxW - 18;
    const pBoxY = tierStripY + (tierStripH - pBoxH) / 2;
    drawRoundedRectPath(ctx, pBoxX, pBoxY, priceBoxW, pBoxH, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();
    ctx.strokeStyle = `${accentCol}77`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = accentCol;
    ctx.font = fontMono700(22);
    ctx.textAlign = 'center';
    ctx.fillText(priceStr, pBoxX + priceBoxW / 2, pBoxY + 29);
    ctx.textAlign = 'left';
  }

  // 5. Render Structured Attendee & Event Details Box
  drawRoundedRectPath(ctx, innerX, detailsBoxY, innerW, detailsBoxH, 20);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fill();
  ctx.strokeStyle = `${accentCol}3d`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  let dy = detailsBoxY + boxPadY;
  const bxLeft = innerX + boxPadX;
  const bxRight = bxLeft + halfColW + 26;

  // Guest Name
  ctx.fillStyle = mutedCol;
  ctx.font = fontMono600(14);
  ctx.fillText('GUEST NAME', bxLeft, dy + 14);
  ctx.fillStyle = textCol;
  ctx.font = fontSerif700(36);
  drawLines(ctx, guestNameLines, bxLeft, dy + 50, 40, 'left');
  dy += guestBlockH;

  // Hairline divider
  ctx.strokeStyle = `${accentCol}2a`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(bxLeft, dy);
  ctx.lineTo(bxLeft + boxInnerW, dy);
  ctx.stroke();
  dy += 18;

  // Row 2: Contact Number & Admits / Entry Zone
  ctx.fillStyle = mutedCol;
  ctx.font = fontMono600(13);
  ctx.fillText('CONTACT NUMBER', bxLeft, dy + 14);
  ctx.fillText('ADMITS & ZONE', bxRight, dy + 14);

  ctx.fillStyle = textCol;
  ctx.font = fontMono600(20);
  drawLines(ctx, phoneLines, bxLeft, dy + 42, 28, 'left');
  ctx.font = fontSans600(21);
  drawLines(ctx, admitsLines, bxRight, dy + 42, 28, 'left');
  dy += row2H;

  // Row 3: Event Date & Gates Open
  ctx.fillStyle = mutedCol;
  ctx.font = fontMono600(13);
  ctx.fillText('EVENT DATE', bxLeft, dy + 14);
  ctx.fillText('GATES OPEN', bxRight, dy + 14);

  ctx.fillStyle = textCol;
  ctx.font = fontSans600(21);
  drawLines(ctx, dateLines, bxLeft, dy + 42, 28, 'left');
  ctx.font = fontMono600(20);
  drawLines(ctx, gateLines, bxRight, dy + 42, 28, 'left');
  dy += row3H;

  // Hairline divider
  ctx.strokeStyle = `${accentCol}2a`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(bxLeft, dy);
  ctx.lineTo(bxLeft + boxInnerW, dy);
  ctx.stroke();
  dy += 18;

  // Venue
  ctx.fillStyle = mutedCol;
  ctx.font = fontMono600(13);
  ctx.fillText('VENUE', bxLeft, dy + 14);
  ctx.fillStyle = textCol;
  ctx.font = fontSans600(21);
  drawLines(ctx, venueLines, bxLeft, dy + 42, 28, 'left');

  // 6. Perforated Tear Line across stubY
  ctx.save();
  ctx.strokeStyle = `${accentCol}85`;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(cardX + notchR + 14, stubY);
  ctx.lineTo(cardX + cardW - notchR - 14, stubY);
  ctx.stroke();
  ctx.restore();

  // 7. Bottom Stub: Centered Pure-White Square QR Scan Box + Unique Ticket ID + Footer Note
  const qrBoxX = (W - qrBoxSize) / 2;
  drawRoundedRectPath(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = accentCol;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (qrImg) {
    const qrInset = 18;
    ctx.drawImage(qrImg, qrBoxX + qrInset, qrBoxY + qrInset, qrBoxSize - qrInset * 2, qrBoxSize - qrInset * 2);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = mutedCol;
  ctx.font = fontMono600(14);
  ctx.fillText('UNIQUE TICKET ID', W / 2, ticketIdSectionY);

  ctx.fillStyle = accentCol;
  ctx.font = fontMono700(34);
  ctx.fillText(ticket.ticketId, W / 2, ticketIdSectionY + 42);

  ctx.fillStyle = mutedCol;
  ctx.font = fontMono600(15);
  ctx.fillText(`VERIFICATION REF: ${ticket.verificationHash}`, W / 2, ticketIdSectionY + 72);

  ctx.fillStyle = mutedCol;
  ctx.font = fontSans600(16);
  drawLines(ctx, footerLines, W / 2, footerStartY, 24, 'center');
  ctx.textAlign = 'left';

  ctx.restore();

  // Outer card crisp rim stroke
  ctx.strokeStyle = `${accentCol}80`;
  ctx.lineWidth = 2.2;
  traceCardOutline();
  ctx.stroke();

  return canvas;
}

export async function downloadTicketPng(
  ticket: TicketRenderData,
  design: TicketDesignConfig
): Promise<string> {
  const canvas = await renderTicketToCanvas(ticket, design);
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  const safeName = (ticket.fullName || 'Guest').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 28);
  link.download = `${ticket.ticketId}_${safeName}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return dataUrl;
}

export async function copyTicketPngToClipboard(
  ticket: TicketRenderData,
  design: TicketDesignConfig
): Promise<boolean> {
  try {
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      return false;
    }
    const canvas = await renderTicketToCanvas(ticket, design);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!blob) return false;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Exports a clean print-to-PDF layout inside a hidden iframe (no window.open needed).
 */
export async function printTicketAsPdf(
  ticket: TicketRenderData,
  design: TicketDesignConfig
): Promise<void> {
  const canvas = await renderTicketToCanvas(ticket, design);
  const dataUrl = canvas.toDataURL('image/png');

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${ticket.ticketId} - Digital E-Ticket Pass</title>
    <style>
      @page { size: A4 portrait; margin: 12mm; }
      body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        font-family: system-ui, -apple-system, sans-serif;
      }
      img {
        max-height: 260mm;
        max-width: 155mm;
        width: auto;
        height: auto;
        display: block;
        border-radius: 14px;
      }
      p {
        margin-top: 8mm;
        font-size: 11px;
        color: #555;
      }
    </style>
  </head>
  <body>
    <img src="${dataUrl}" alt="${ticket.ticketId}" />
    <p>Matia Anchalik Rongali Bihu Sanmilani · Official E-Ticket · ${ticket.ticketId}</p>
  </body>
</html>`);
  doc.close();

  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 2500);
    }
  }, 350);
}
