import { useEffect, useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import QRCode from 'qrcode';
import { TicketDesignConfig } from '../types/cms';
import {
  TicketRenderData,
  encodeTicketQrPayload,
  formatIndianPhone,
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

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrPayload, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#111111', light: '#ffffff' },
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

  const statusLabel = isCancelled
    ? 'CANCELLED'
    : isCheckedIn
      ? 'CHECKED IN'
      : isPending
        ? 'PENDING'
        : 'VALID PASS';

  const statusColor = isCancelled
    ? '#f87171'
    : isCheckedIn
      ? '#34d399'
      : isPending
        ? '#fbbf24'
        : design.accentColor || '#d3a347';

  const bgFrom = design.bgFrom || '#170d0b';
  const bgTo = design.bgTo || '#2c1310';
  const accent = design.accentColor || '#d3a347';
  const badge = design.badgeColor || '#8a151e';
  const textCol = design.textColor || '#efe5ce';

  const photoPosX = Number.isFinite(design.singerPhotoPosX) ? design.singerPhotoPosX : 50;
  const photoPosY = Number.isFinite(design.singerPhotoPosY) ? design.singerPhotoPosY : 18;
  const guestCountLabel = `${ticket.quantity} ${ticket.quantity === 1 ? 'Guest' : 'Guests'}`;
  const priceLabel =
    ticket.totalAmount > 0 ? `₹${ticket.totalAmount.toLocaleString('en-IN')}` : 'FREE ENTRY';

  return (
    <div
      className={`relative w-full max-w-[400px] mx-auto rounded-[24px] overflow-hidden shadow-2xl select-none ${className}`}
      style={{
        background: `linear-gradient(160deg, ${bgFrom} 0%, ${bgTo} 100%)`,
        color: textCol,
        border: `1.5px solid ${accent}66`,
      }}
    >
      {/* Subtle ambient Muga gold glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle 240px at 50% 10%, ${accent}24 0%, transparent 72%)`,
        }}
      />

      {/* Top Assamese Gamosa Heritage Trim */}
      <GamosaStrip crimson={badge} gold={accent} />

      {/* Main Pass Content */}
      <div className="relative z-10 px-5 pt-4 pb-5 space-y-4">
        {/* Top Eyebrow + Unrotated Status Tag */}
        <div className="flex items-start justify-between gap-3">
          <p
            className="text-[10px] font-semibold uppercase tracking-[0.18em] leading-snug break-words min-w-0 flex-1"
            style={{ color: accent }}
          >
            {design.eventSubtitle || '51ST CULTURAL NIGHT · OFFICIAL E-TICKET'}
          </p>
          <span
            className="shrink-0 rounded-md px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-wider border whitespace-nowrap"
            style={{
              color: statusColor,
              borderColor: `${statusColor}99`,
              backgroundColor: `${statusColor}1a`,
            }}
          >
            {statusLabel}
          </span>
        </div>

        {/* Brand Header: Official Crest + Full Event Title + Matia Location Badge */}
        <div className="flex items-start gap-3">
          {design.showLogo && design.logoUrl && (
            <div
              className="w-12 h-12 shrink-0 rounded-xl p-1.5 flex items-center justify-center bg-black/30"
              style={{ border: `1px solid ${accent}45` }}
            >
              <img
                src={design.logoUrl}
                alt="Matia Anchalik Rongali Bihu Sanmilani Logo"
                className="w-full h-full object-contain"
              />
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-1.5">
            <h3
              className="font-editorial font-bold text-[19px] sm:text-[20px] leading-[1.18] break-words"
              style={{ color: textCol }}
            >
              {design.eventTitle || 'Matia Anchalik Rongali Bihu Sanmilani'}
            </h3>
            <div
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-medium bg-black/25 max-w-full"
              style={{ border: `1px solid ${accent}38`, color: `${textCol}dd` }}
            >
              <MapPin className="w-3 h-3 shrink-0" style={{ color: accent }} />
              <span className="break-words leading-tight">Matia, Goalpara, Assam</span>
            </div>
          </div>
        </div>

        {/* Framed Featured Singer / Artist Showcase (Zero text overlapping the photo) */}
        {design.showSingerPhoto && (
          <div
            className="rounded-2xl overflow-hidden bg-black/45"
            style={{ border: `1px solid ${accent}4d` }}
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0c0605]">
              {design.singerPhotoUrl && (
                <img
                  src={design.singerPhotoUrl}
                  alt={design.featuredArtistName || 'Featured Artist'}
                  className={`w-full h-full ${
                    design.singerPhotoFit === 'contain' ? 'object-contain' : 'object-cover'
                  }`}
                  style={{
                    objectPosition: `${photoPosX}% ${photoPosY}%`,
                  }}
                />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-10"
                style={{
                  background: 'linear-gradient(to top, rgba(12,6,5,0.75) 0%, transparent 100%)',
                }}
              />
            </div>

            <div
              className="px-3.5 py-2.5 space-y-0.5 bg-black/55"
              style={{ borderTop: `1px solid ${accent}33` }}
            >
              <p
                className="text-[9px] font-semibold uppercase tracking-[0.2em] leading-snug break-words"
                style={{ color: accent }}
              >
                {design.featuredArtistNight || ticket.eventNight || 'CULTURAL NIGHT'}
              </p>
              <p
                className="font-editorial font-bold text-[18px] leading-snug break-words"
                style={{ color: '#fff8ec' }}
              >
                {design.featuredArtistName || 'Featured Live Performance'}
              </p>
            </div>
          </div>
        )}

        {/* Dedicated Pass Tier & Price Strip (Zero overlap, wraps cleanly) */}
        <div
          className="rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
          style={{
            backgroundColor: badge,
            border: `1px solid ${accent}55`,
          }}
        >
          <div className="min-w-0 flex-1">
            <p className="text-[9px] font-mono uppercase tracking-[0.18em] text-[#fff8ec]/75">
              Pass Tier
            </p>
            <p className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.08em] text-[#fff8ec] leading-snug break-words mt-0.5">
              {ticket.tierName || 'Festival Pass'}
            </p>
          </div>
          {design.showPrice && (
            <div
              className="shrink-0 rounded-lg px-2.5 py-1.5 bg-black/45 text-right"
              style={{ border: `1px solid ${accent}66` }}
            >
              <span
                className="block font-mono text-xs font-bold tabular-nums whitespace-nowrap"
                style={{ color: accent }}
              >
                {priceLabel}
              </span>
            </div>
          )}
        </div>

        {/* High-Contrast Structured Attendee & Event Details Grid */}
        <div
          className="rounded-2xl p-3.5 sm:p-4 space-y-3 bg-black/25"
          style={{ border: `1px solid ${accent}33` }}
        >
          {/* Guest Name (Full Width) */}
          <div className="pb-2.5" style={{ borderBottom: `1px solid ${accent}24` }}>
            <p className="text-[9px] font-mono uppercase tracking-[0.18em] opacity-70">
              Guest Name
            </p>
            <p
              className="font-editorial font-bold text-[21px] leading-snug break-words mt-0.5"
              style={{ color: textCol }}
            >
              {ticket.fullName || 'Guest Name'}
            </p>
          </div>

          {/* 2-Column Metadata Grid */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <div className="min-w-0">
              <p className="text-[9px] font-mono uppercase tracking-[0.15em] opacity-65">
                Contact Number
              </p>
              <p className="font-medium font-mono tabular-nums text-[12px] leading-snug break-words mt-0.5">
                {formatIndianPhone(ticket.phone)}
              </p>
            </div>

            <div className="min-w-0">
              <p className="text-[9px] font-mono uppercase tracking-[0.15em] opacity-65">
                Admits &amp; Zone
              </p>
              <p className="font-medium text-[12px] leading-snug break-words mt-0.5">
                {guestCountLabel} · {ticket.entryZone || 'Main Ground'}
              </p>
            </div>

            <div className="min-w-0">
              <p className="text-[9px] font-mono uppercase tracking-[0.15em] opacity-65">
                Event Date
              </p>
              <p className="font-medium text-[12px] leading-snug break-words mt-0.5">
                {ticket.eventNight || design.eventDate}
              </p>
            </div>

            <div className="min-w-0">
              <p className="text-[9px] font-mono uppercase tracking-[0.15em] opacity-65">
                Gates Open
              </p>
              <p className="font-medium font-mono tabular-nums text-[12px] leading-snug break-words mt-0.5">
                {design.gateTime || '5:30 PM IST'}
              </p>
            </div>
          </div>

          {/* Venue (Full Width) */}
          <div className="pt-2.5" style={{ borderTop: `1px solid ${accent}24` }}>
            <p className="text-[9px] font-mono uppercase tracking-[0.15em] opacity-65">
              Venue
            </p>
            <p className="text-xs font-medium leading-snug break-words mt-0.5">
              {design.venue || 'Matia Open-Sky Stage, Goalpara, Assam'}
            </p>
          </div>
        </div>
      </div>

      {/* Perforated Stub Divider with Left & Right Semi-Circular Notches */}
      <div className="relative flex items-center my-0.5">
        <span
          aria-hidden="true"
          className="w-4 h-7 rounded-r-full bg-black/80 border-y border-r shrink-0 -ml-[1px]"
          style={{ borderColor: `${accent}55` }}
        />
        <div
          className="flex-1 border-t-2 border-dashed mx-2.5"
          style={{ borderColor: `${accent}66` }}
        />
        <span
          aria-hidden="true"
          className="w-4 h-7 rounded-l-full bg-black/80 border-y border-l shrink-0 -mr-[1px]"
          style={{ borderColor: `${accent}55` }}
        />
      </div>

      {/* Bottom Stub: Centered High-Contrast Square QR Code in Pure-White Scan Box + Ticket ID */}
      <div className="relative z-10 px-5 pt-4 pb-5 flex flex-col items-center text-center space-y-3.5">
        <div
          className="w-[172px] h-[172px] rounded-2xl bg-[#ffffff] p-3 flex items-center justify-center shadow-md"
          style={{ border: `2px solid ${accent}` }}
        >
          {qrUrl ? (
            <img
              src={qrUrl}
              alt={`QR code for ${ticket.ticketId}`}
              className="w-full h-full object-contain"
            />
          ) : (
            <span className="font-mono text-xs font-semibold text-[#111111]">QR</span>
          )}
        </div>

        <div className="w-full space-y-1">
          <p className="text-[9px] font-mono uppercase tracking-[0.2em] opacity-65">
            Unique Ticket ID
          </p>
          <p
            className="font-mono text-[17px] font-bold tracking-[0.12em] tabular-nums break-all"
            style={{ color: accent }}
          >
            {ticket.ticketId}
          </p>
          <p className="font-mono text-[10px] opacity-60 tabular-nums break-all">
            VERIFICATION REF: {ticket.verificationHash}
          </p>
        </div>

        <p className="text-[10px] leading-relaxed opacity-75 max-w-[320px] break-words">
          {design.footerNote ||
            'Present this QR pass at the Matia Entry Gate for single-scan verification. Keep your screen brightness high.'}
        </p>
      </div>

      {/* Bottom Assamese Gamosa Heritage Trim */}
      <GamosaStrip crimson={badge} gold={accent} />
    </div>
  );
}
