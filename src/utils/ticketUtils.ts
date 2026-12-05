import QRCode from 'qrcode';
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

/**
 * Generates deterministic high-contrast barcode bar widths from a ticket ID string.
 */
export function generateBarcodeBars(code: string): number[] {
  const clean = (code || 'MARBS-2027-0000').toUpperCase();
  const bars: number[] = [2, 1, 2, 1, 1, 2]; // start guard
  for (let i = 0; i < clean.length; i++) {
    const c = clean.charCodeAt(i);
    bars.push(((c >> 0) & 3) + 1);
    bars.push(((c >> 2) & 1) + 1);
    bars.push(((c >> 3) & 2) + 1);
    bars.push(((c >> 5) & 1) + 1);
  }
  bars.push(2, 1, 1, 2, 1, 2); // stop guard
  return bars;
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
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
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
  // Traditional Assamese Gamosa diamond phool strip
  ctx.save();
  ctx.fillStyle = crimson;
  ctx.fillRect(x, y, width, 5);
  ctx.fillStyle = gold;
  ctx.fillRect(x, y + 6, width, 2);

  const step = 28;
  const cy = y + 18;
  for (let px = x + 14; px < x + width - 10; px += step) {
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

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
): number {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let linesDrawn = 0;
  let curY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      linesDrawn += 1;
      if (linesDrawn >= maxLines) {
        let clipped = line;
        while (ctx.measureText(`${clipped}…`).width > maxWidth && clipped.length > 3) {
          clipped = clipped.slice(0, -1);
        }
        ctx.fillText(`${clipped}…`, x, curY);
        return curY + lineHeight;
      }
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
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
 * Renders a crisp 2x collectible VIP Digital E-Ticket Pass onto an HTML5 Canvas (840x1480).
 */
export async function renderTicketToCanvas(
  ticket: TicketRenderData,
  design: TicketDesignConfig
): Promise<HTMLCanvasElement> {
  const W = 840;
  const H = 1480;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const pad = 36;
  const cardX = pad;
  const cardY = pad;
  const cardW = W - pad * 2;
  const cardH = H - pad * 2;
  const stubY = 1045;
  const notchR = 26;

  // Outer transparent-friendly warm dark backdrop
  ctx.fillStyle = '#0c0706';
  ctx.fillRect(0, 0, W, H);

  // Clip main ticket card with perforated stub notches on left & right
  ctx.save();
  ctx.beginPath();
  const r = 30;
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

  const grad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  grad.addColorStop(0, design.bgFrom || '#170d0b');
  grad.addColorStop(1, design.bgTo || '#2a1210');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();

  // Subtle ambient golden radial glow behind header
  const glow = ctx.createRadialGradient(W / 2, cardY + 180, 40, W / 2, cardY + 260, 440);
  glow.addColorStop(0, `${design.accentColor || '#d3a347'}2e`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Top & Bottom Assamese Gamosa Borders
  drawGamosaBorder(ctx, cardX, cardY + 14, cardW, design.badgeColor || '#8a151e', design.accentColor || '#d3a347');
  drawGamosaBorder(ctx, cardX, cardY + cardH - 50, cardW, design.badgeColor || '#8a151e', design.accentColor || '#d3a347');

  // Inner ornamental border
  ctx.strokeStyle = `${design.accentColor || '#d3a347'}44`;
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(ctx, cardX + 20, cardY + 62, cardW - 40, cardH - 124, 18);
  ctx.stroke();

  const textCol = design.textColor || '#efe5ce';
  const accentCol = design.accentColor || '#d3a347';
  const badgeCol = design.badgeColor || '#8a151e';
  const mutedCol = `${textCol}aa`;

  // Header: Logo + Event Title + Subtitle + Status Stamp
  let cursorY = cardY + 86;
  const innerX = cardX + 44;
  const innerW = cardW - 88;

  if (design.showLogo && design.logoUrl) {
    const logoImg = await loadImageSafe(design.logoUrl);
    if (logoImg) {
      ctx.drawImage(logoImg, innerX, cursorY, 72, 72);
    }
  }

  const titleX = design.showLogo && design.logoUrl ? innerX + 90 : innerX;
  const titleMaxW = innerW - (design.showLogo && design.logoUrl ? 90 : 0) - 160;

  ctx.fillStyle = accentCol;
  ctx.font = '600 17px "Hanken Grotesk", system-ui, sans-serif';
  ctx.fillText((design.eventSubtitle || 'OFFICIAL CULTURAL NIGHT PASS').toUpperCase().slice(0, 42), titleX, cursorY + 20);

  ctx.fillStyle = textCol;
  ctx.font = '700 31px "Cormorant Garamond", Georgia, serif';
  drawWrappedText(
    ctx,
    design.eventTitle || 'Matia Anchalik Rongali Bihu Sanmilani',
    titleX,
    cursorY + 54,
    titleMaxW + 25,
    34,
    2
  );

  // Status Stamp (Top Right)
  const isCheckedIn = ticket.status === 'checked_in';
  const isCancelled = ticket.status === 'cancelled';
  const stampLabel = isCancelled ? 'CANCELLED' : isCheckedIn ? 'CHECKED IN' : 'VALID PASS';
  const stampColor = isCancelled ? '#ef4444' : isCheckedIn ? '#10b981' : accentCol;
  ctx.save();
  ctx.translate(cardX + cardW - 118, cursorY + 34);
  ctx.rotate(-0.08);
  ctx.strokeStyle = stampColor;
  ctx.lineWidth = 2.5;
  drawRoundedRectPath(ctx, -74, -22, 148, 44, 8);
  ctx.fillStyle = `${stampColor}1f`;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = stampColor;
  ctx.font = '700 16px "Hanken Grotesk", system-ui, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(stampLabel, 0, 6);
  ctx.restore();

  cursorY += 108;

  // Featured Artist / Singer Photo Frame
  if (design.showSingerPhoto) {
    const photoH = 335;
    ctx.save();
    drawRoundedRectPath(ctx, innerX, cursorY, innerW, photoH, 16);
    ctx.fillStyle = '#0f0908';
    ctx.fill();
    ctx.clip();

    const singerImg = await loadImageSafe(design.singerPhotoUrl);
    if (singerImg && singerImg.naturalWidth > 0) {
      const iw = singerImg.naturalWidth;
      const ih = singerImg.naturalHeight;
      const boxRatio = innerW / photoH;
      const imgRatio = iw / ih;
      let drawW = innerW;
      let drawH = photoH;
      let dx = innerX;
      let dy = cursorY;

      if (design.singerPhotoFit === 'contain') {
        if (imgRatio > boxRatio) {
          drawW = innerW;
          drawH = innerW / imgRatio;
        } else {
          drawH = photoH;
          drawW = photoH * imgRatio;
        }
        dx = innerX + (innerW - drawW) * (design.singerPhotoPosX / 100);
        dy = cursorY + (photoH - drawH) * (design.singerPhotoPosY / 100);
      } else {
        if (imgRatio > boxRatio) {
          drawH = photoH;
          drawW = photoH * imgRatio;
        } else {
          drawW = innerW;
          drawH = innerW / imgRatio;
        }
        dx = innerX + (innerW - drawW) * (design.singerPhotoPosX / 100);
        dy = cursorY + (photoH - drawH) * (design.singerPhotoPosY / 100);
      }
      ctx.drawImage(singerImg, dx, dy, drawW, drawH);
    }

    // Bottom vignette on photo
    const vig = ctx.createLinearGradient(0, cursorY + photoH * 0.42, 0, cursorY + photoH);
    vig.addColorStop(0, 'rgba(12,6,5,0)');
    vig.addColorStop(1, 'rgba(12,6,5,0.92)');
    ctx.fillStyle = vig;
    ctx.fillRect(innerX, cursorY, innerW, photoH);

    // Tier pill badge top-left inside photo
    ctx.fillStyle = badgeCol;
    const tierBadgeText = (ticket.tierName || 'VIP PASS').toUpperCase();
    ctx.font = '700 17px "Hanken Grotesk", system-ui, sans-serif';
    const badgeW = Math.min(innerW - 40, ctx.measureText(tierBadgeText).width + 38);
    drawRoundedRectPath(ctx, innerX + 18, cursorY + 18, badgeW, 38, 8);
    ctx.fill();
    ctx.fillStyle = '#fff8ec';
    ctx.fillText(tierBadgeText, innerX + 37, cursorY + 43);

    // Price badge top-right inside photo
    if (design.showPrice) {
      const priceStr =
        ticket.totalAmount > 0 ? `₹${ticket.totalAmount.toLocaleString('en-IN')}` : 'FREE ENTRY';
      const pw = ctx.measureText(priceStr).width + 34;
      ctx.fillStyle = 'rgba(12,6,5,0.78)';
      drawRoundedRectPath(ctx, innerX + innerW - pw - 18, cursorY + 18, pw, 38, 8);
      ctx.fill();
      ctx.strokeStyle = `${accentCol}88`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = accentCol;
      ctx.fillText(priceStr, innerX + innerW - pw - 1, cursorY + 43);
    }

    // Featured artist caption bottom-left
    ctx.fillStyle = accentCol;
    ctx.font = '600 15px "Hanken Grotesk", system-ui, sans-serif';
    ctx.fillText((design.featuredArtistNight || ticket.eventNight || 'CULTURAL NIGHT').toUpperCase(), innerX + 22, cursorY + photoH - 52);

    ctx.fillStyle = '#fff8ec';
    ctx.font = '700 34px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(design.featuredArtistName || 'Featured Live Performance', innerX + 22, cursorY + photoH - 18);
    ctx.restore();

    // Frame stroke
    ctx.strokeStyle = `${accentCol}66`;
    ctx.lineWidth = 1.5;
    drawRoundedRectPath(ctx, innerX, cursorY, innerW, photoH, 16);
    ctx.stroke();

    cursorY += photoH + 28;
  } else {
    // Compact tier banner when singer photo is toggled off
    ctx.fillStyle = badgeCol;
    drawRoundedRectPath(ctx, innerX, cursorY, innerW, 56, 12);
    ctx.fill();
    ctx.fillStyle = '#fff8ec';
    ctx.font = '700 22px "Hanken Grotesk", system-ui, sans-serif';
    ctx.fillText((ticket.tierName || 'VIP PASS').toUpperCase(), innerX + 22, cursorY + 36);
    if (design.showPrice) {
      const priceStr =
        ticket.totalAmount > 0 ? `₹${ticket.totalAmount.toLocaleString('en-IN')}` : 'FREE ENTRY';
      ctx.textAlign = 'right';
      ctx.fillStyle = accentCol;
      ctx.fillText(priceStr, innerX + innerW - 22, cursorY + 36);
      ctx.textAlign = 'left';
    }
    cursorY += 80;
  }

  // Attendee Info Grid (2 columns)
  const colW = (innerW - 24) / 2;

  const drawField = (label: string, value: string, x: number, y: number, maxW: number, large = false) => {
    ctx.fillStyle = mutedCol;
    ctx.font = '600 14px "Hanken Grotesk", system-ui, sans-serif';
    ctx.fillText(label.toUpperCase(), x, y);

    ctx.fillStyle = textCol;
    ctx.font = large
      ? '700 30px "Cormorant Garamond", Georgia, serif'
      : '600 22px "Hanken Grotesk", system-ui, sans-serif';
    drawWrappedText(ctx, value || '—', x, y + (large ? 34 : 30), maxW, large ? 32 : 26, 2);
  };

  // Row 1: Attendee Name (Full width)
  drawField('PASS HOLDER / ATTENDEE', ticket.fullName, innerX, cursorY, innerW, true);
  cursorY += 80;

  // Row 2: Contact & Passes
  drawField('WHATSAPP / CONTACT', formatIndianPhone(ticket.phone), innerX, cursorY, colW);
  drawField(
    'ADMITS / ENTRY ZONE',
    `${ticket.quantity} ${ticket.quantity === 1 ? 'Guest' : 'Guests'} · ${ticket.entryZone || 'Main Ground'}`,
    innerX + colW + 24,
    cursorY,
    colW
  );
  cursorY += 80;

  // Row 3: Event Date & Gate Time
  drawField('EVENT DATE / NIGHT', ticket.eventNight || design.eventDate, innerX, cursorY, colW);
  drawField('GATES OPEN', design.gateTime || '5:30 PM IST', innerX + colW + 24, cursorY, colW);
  cursorY += 80;

  // Row 4: Venue (Full width)
  drawField('VENUE', design.venue || 'Matia, Goalpara, Assam', innerX, cursorY, innerW);

  // Perforated Tear Line across stubY
  ctx.save();
  ctx.strokeStyle = `${accentCol}88`;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(cardX + notchR + 12, stubY);
  ctx.lineTo(cardX + cardW - notchR - 12, stubY);
  ctx.stroke();
  ctx.restore();

  // Bottom Stub Section (QR Code + Ticket ID + Visual Barcode + Footer Note)
  const stubTop = stubY + 28;
  const qrPayload = encodeTicketQrPayload(ticket.ticketId, ticket.verificationHash);
  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 240,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#140b09', light: '#f7f1e3' },
  });
  const qrImg = await loadImageSafe(qrDataUrl);

  const qrBoxSize = 216;
  ctx.fillStyle = '#f7f1e3';
  drawRoundedRectPath(ctx, innerX, stubTop, qrBoxSize, qrBoxSize, 14);
  ctx.fill();
  ctx.strokeStyle = accentCol;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (qrImg) {
    ctx.drawImage(qrImg, innerX + 10, stubTop + 10, qrBoxSize - 20, qrBoxSize - 20);
  }

  // Right of QR: Ticket ID, Verification Hash, & Barcode
  const rightX = innerX + qrBoxSize + 30;
  const rightW = innerW - qrBoxSize - 30;

  ctx.fillStyle = mutedCol;
  ctx.font = '600 14px "Hanken Grotesk", system-ui, sans-serif';
  ctx.fillText('OFFICIAL TICKET ID', rightX, stubTop + 20);

  ctx.fillStyle = accentCol;
  ctx.font = '700 32px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(ticket.ticketId, rightX, stubTop + 56);

  ctx.fillStyle = mutedCol;
  ctx.font = '500 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`HASH: ${ticket.verificationHash}`, rightX, stubTop + 84);

  if (design.showBarcode) {
    const bcY = stubTop + 106;
    const bcH = 74;
    ctx.fillStyle = '#f7f1e3';
    drawRoundedRectPath(ctx, rightX, bcY, rightW, bcH, 10);
    ctx.fill();

    const bars = generateBarcodeBars(ticket.ticketId);
    const totalUnits = bars.reduce((a, b) => a + b, 0);
    const availW = rightW - 28;
    const unitW = availW / totalUnits;
    let bx = rightX + 14;
    bars.forEach((wUnits, idx) => {
      const bw = wUnits * unitW;
      if (idx % 2 === 0) {
        ctx.fillStyle = '#140b09';
        ctx.fillRect(bx, bcY + 12, Math.max(1.5, bw), bcH - 24);
      }
      bx += bw;
    });
  }

  ctx.fillStyle = mutedCol;
  ctx.font = '500 14px "Hanken Grotesk", system-ui, sans-serif';
  ctx.fillText('Scan at Matia Entry Gate for verification', rightX, stubTop + 204);

  // Footer rules note
  const footerY = stubTop + qrBoxSize + 34;
  ctx.fillStyle = mutedCol;
  ctx.font = '500 15px "Hanken Grotesk", system-ui, sans-serif';
  drawWrappedText(
    ctx,
    design.footerNote || 'Non-transferable digital pass · Please carry valid ID · Gates open 1 hour before performance.',
    innerX,
    footerY,
    innerW,
    22,
    2
  );

  ctx.restore();

  // Outer card crisp rim stroke
  ctx.strokeStyle = `${design.accentColor || '#d3a347'}80`;
  ctx.lineWidth = 2;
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
