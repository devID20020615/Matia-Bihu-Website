import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { TicketDesignConfig } from '../types/cms';
import {
  TicketRenderData,
  encodeTicketQrPayload,
  formatIndianPhone,
  generateBarcodeBars,
} from '../utils/ticketUtils';

interface DigitalTicketPassProps {
  ticket: TicketRenderData;
  design: TicketDesignConfig;
  className?: string;
}

function GamosaStrip({ crimson, gold }: { crimson: string; gold: string }) {
  return (
    <div className="w-full overflow-hidden py-1" aria-hidden="true">
      <div className="h-[3px] w-full" style={{ backgroundColor: crimson }} />
      <div className="h-[1px] w-full mt-[1px]" style={{ backgroundColor: gold }} />
      <div className="flex items-center justify-around py-[3px] px-2">
        {Array.from({ length: 13 }).map((_, idx) => (
          <span
            key={idx}
            className="inline-flex items-center justify-center w-2.5 h-2.5 rotate-45"
            style={{ backgroundColor: crimson }}
          >
            <span className="w-1 h-1" style={{ backgroundColor: gold }} />
          </span>
        ))}
      </div>
      <div className="h-[1px] w-full mb-[1px]" style={{ backgroundColor: gold }} />
      <div className="h-[3px] w-full" style={{ backgroundColor: crimson }} />
    </div>
  );
}

export function DigitalTicketPass({ ticket, design, className = '' }: DigitalTicketPassProps) {
  const [qrUrl, setQrUrl] = useState<string>('');

  const qrPayload = useMemo(
    () => encodeTicketQrPayload(ticket.ticketId, ticket.verificationHash),
    [ticket.ticketId, ticket.verificationHash]
  );

  const barcodeBars = useMemo(
    () => generateBarcodeBars(ticket.ticketId),
    [ticket.ticketId]
  );

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrPayload, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#140b09', light: '#f7f1e3' },
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [qrPayload]);

  const isCheckedIn = ticket.status === 'checked_in';
  const isCancelled = ticket.status === 'cancelled';
  const isPending = ticket.status === 'pending';
  const stampLabel = isCancelled
    ? 'CANCELLED'
    : isCheckedIn
      ? 'CHECKED IN'
      : isPending
        ? 'PENDING'
        : 'VALID PASS';
  const stampColor = isCancelled
    ? '#ef4444'
    : isCheckedIn
      ? '#10b981'
      : isPending
        ? '#f59e0b'
        : design.accentColor || '#d3a347';

  const bgFrom = design.bgFrom || '#170d0b';
  const bgTo = design.bgTo || '#2c1310';
  const accent = design.accentColor || '#d3a347';
  const badge = design.badgeColor || '#8a151e';
  const textCol = design.textColor || '#efe5ce';

  return (
    <div
      className={`relative w-full max-w-[390px] mx-auto rounded-[22px] overflow-hidden shadow-2xl select-none ${className}`}
      style={{
        background: `linear-gradient(155deg, ${bgFrom} 0%, ${bgTo} 100%)`,
        color: textCol,
        border: `1.5px solid ${accent}66`,
      }}
    >
      {/* Subtle ambient radial golden glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle 220px at 50% 15%, ${accent}24 0%, transparent 72%)`,
        }}
      />

      {/* Top Assamese Gamosa Trim */}
      <GamosaStrip crimson={badge} gold={accent} />

      {/* Main Pass Body */}
      <div className="relative z-10 px-5 pt-4 pb-5 space-y-4">
        {/* Header: Official Crest + Event Title + Status Stamp */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            {design.showLogo && design.logoUrl && (
              <img
                src={design.logoUrl}
                alt="Sanmilani Crest"
                className="w-10 h-10 object-contain shrink-0 drop-shadow-[0_0_8px_rgba(211,163,71,0.3)]"
              />
            )}
            <div className="min-w-0">
              <p
                className="text-[9px] font-semibold uppercase tracking-[0.2em] truncate"
                style={{ color: accent }}
              >
                {design.eventSubtitle || '51ST CULTURAL NIGHT · OFFICIAL E-TICKET'}
              </p>
              <h3
                className="font-editorial font-bold text-[17px] leading-[1.15] mt-0.5 line-clamp-2"
                style={{ color: textCol }}
              >
                {design.eventTitle || 'Matia Anchalik Rongali Bihu Sanmilani'}
              </h3>
            </div>
          </div>

          <span
            className="shrink-0 -rotate-3 rounded-md px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider border"
            style={{
              color: stampColor,
              borderColor: stampColor,
              backgroundColor: `${stampColor}1a`,
            }}
          >
            {stampLabel}
          </span>
        </div>

        {/* Featured Singer / Artist Frame */}
        {design.showSingerPhoto ? (
          <div
            className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#0c0605]"
            style={{ border: `1px solid ${accent}55` }}
          >
            {design.singerPhotoUrl && (
              <img
                src={design.singerPhotoUrl}
                alt={design.featuredArtistName || 'Featured Artist'}
                className={`w-full h-full ${design.singerPhotoFit === 'contain' ? 'object-contain' : 'object-cover'}`}
                style={{
                  objectPosition: `${design.singerPhotoPosX}% ${design.singerPhotoPosY}%`,
                }}
              />
            )}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to top, rgba(12,6,5,0.92) 0%, rgba(12,6,5,0.28) 46%, rgba(12,6,5,0.12) 100%)',
              }}
            />

            {/* Top Badges inside Frame */}
            <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-2">
              <span
                className="rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#fff8ec] shadow-sm truncate max-w-[65%]"
                style={{ backgroundColor: badge }}
              >
                {ticket.tierName}
              </span>
              {design.showPrice && (
                <span
                  className="rounded-md px-2 py-1 font-mono text-[10px] font-bold tabular-nums bg-[#0c0605]/80 border"
                  style={{ color: accent, borderColor: `${accent}70` }}
                >
                  {ticket.totalAmount > 0 ? `₹${ticket.totalAmount.toLocaleString('en-IN')}` : 'FREE'}
                </span>
              )}
            </div>

            {/* Bottom Artist Name Caption */}
            <div className="absolute bottom-2.5 inset-x-3">
              <p
                className="text-[9px] font-semibold uppercase tracking-[0.2em] truncate"
                style={{ color: accent }}
              >
                {design.featuredArtistNight || ticket.eventNight || 'CULTURAL NIGHT'}
              </p>
              <p className="font-editorial font-bold text-xl leading-tight text-[#fff8ec] truncate">
                {design.featuredArtistName || 'Featured Live Performance'}
              </p>
            </div>
          </div>
        ) : (
          <div
            className="flex items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-[#fff8ec]"
            style={{ backgroundColor: badge }}
          >
            <span className="text-xs font-bold uppercase tracking-[0.14em] truncate">
              {ticket.tierName}
            </span>
            {design.showPrice && (
              <span className="font-mono text-xs font-bold tabular-nums" style={{ color: accent }}>
                {ticket.totalAmount > 0 ? `₹${ticket.totalAmount.toLocaleString('en-IN')}` : 'FREE ENTRY'}
              </span>
            )}
          </div>
        )}

        {/* Attendee & Event Details Grid */}
        <div className="space-y-3 pt-0.5">
          <div>
            <p className="text-[9px] uppercase tracking-[0.18em] opacity-65">Pass Holder / Attendee</p>
            <p className="font-editorial font-bold text-xl leading-snug truncate mt-0.5">
              {ticket.fullName || 'Guest Name'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
            <div>
              <p className="text-[9px] uppercase tracking-[0.16em] opacity-65">WhatsApp Contact</p>
              <p className="font-medium tabular-nums mt-0.5 truncate">
                {formatIndianPhone(ticket.phone)}
              </p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.16em] opacity-65">Admits / Zone</p>
              <p className="font-medium mt-0.5 truncate">
                {ticket.quantity} {ticket.quantity === 1 ? 'Guest' : 'Guests'} · {ticket.entryZone || 'Main Ground'}
              </p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.16em] opacity-65">Event Date</p>
              <p className="font-medium mt-0.5 truncate">
                {ticket.eventNight || design.eventDate}
              </p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.16em] opacity-65">Gates Open</p>
              <p className="font-medium tabular-nums mt-0.5 truncate">
                {design.gateTime || '5:30 PM IST'}
              </p>
            </div>
          </div>

          <div>
            <p className="text-[9px] uppercase tracking-[0.16em] opacity-65">Venue</p>
            <p className="text-xs font-medium mt-0.5 leading-snug">
              {design.venue || 'Matia, Goalpara, Assam'}
            </p>
          </div>
        </div>
      </div>

      {/* Perforated Stub Divider with Left & Right Semi-Circular Notches */}
      <div className="relative flex items-center my-0.5">
        <span
          aria-hidden="true"
          className="w-4 h-7 rounded-r-full bg-black/75 border-y border-r shrink-0 -ml-[1px]"
          style={{ borderColor: `${accent}55` }}
        />
        <div
          className="flex-1 border-t-2 border-dashed mx-2"
          style={{ borderColor: `${accent}66` }}
        />
        <span
          aria-hidden="true"
          className="w-4 h-7 rounded-l-full bg-black/75 border-y border-l shrink-0 -mr-[1px]"
          style={{ borderColor: `${accent}55` }}
        />
      </div>

      {/* Stub: Scannable QR Code + Unique Ticket ID + Barcode */}
      <div className="relative z-10 px-5 pt-3 pb-4 space-y-3">
        <div className="flex items-center gap-3.5">
          <div
            className="w-[104px] h-[104px] shrink-0 rounded-lg bg-[#f7f1e3] p-1.5 flex items-center justify-center"
            style={{ border: `1.5px solid ${accent}` }}
          >
            {qrUrl ? (
              <img
                src={qrUrl}
                alt={`QR code for ${ticket.ticketId}`}
                className="w-full h-full object-contain"
              />
            ) : (
              <span className="font-mono text-[10px] text-[#140b09]">QR</span>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div>
              <p className="text-[9px] uppercase tracking-[0.16em] opacity-65">Official Ticket ID</p>
              <p
                className="font-mono text-base font-bold tracking-wider tabular-nums truncate"
                style={{ color: accent }}
              >
                {ticket.ticketId}
              </p>
              <p className="font-mono text-[9px] opacity-60 tabular-nums truncate">
                REF: {ticket.verificationHash}
              </p>
            </div>

            {design.showBarcode && (
              <div className="rounded-md bg-[#f7f1e3] px-2 py-1.5 flex items-stretch h-9 gap-[1px] overflow-hidden">
                {barcodeBars.map((units, i) => (
                  <span
                    key={i}
                    style={{
                      flexGrow: units,
                      backgroundColor: i % 2 === 0 ? '#140b09' : 'transparent',
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <p className="text-[10px] leading-relaxed opacity-70">
          {design.footerNote}
        </p>
      </div>

      {/* Bottom Assamese Gamosa Trim */}
      <GamosaStrip crimson={badge} gold={accent} />
    </div>
  );
}
