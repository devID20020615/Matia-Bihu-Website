import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import QRCode from 'qrcode';
import {
  ArrowRight,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  Ticket,
  X,
} from 'lucide-react';
import { Language, formatNumberForLang } from '../data/festivalData';
import {
  CmsTicketTierRecord,
  SiteStateData,
  TicketBookingRecord,
  getDefaultTicketingConfig,
} from '../types/cms';
import { useCms } from '../context/CmsContext';
import {
  buildGoogleCalendarUrl,
  buildSelfWhatsappSaveUrl,
  downloadTicketIcsFile,
  downloadTicketPng,
  formatIndianPhone,
  getPublicTicketUrl,
  isValidIndianMobile,
  normalizeIndianPhone,
} from '../utils/ticketUtils';
import { DigitalTicketPass } from './DigitalTicketPass';
import { JaapiMedallion } from './AssameseAnimations';

interface TicketsSectionProps {
  lang: Language;
  site: SiteStateData;
  tiers: CmsTicketTierRecord[];
  chapterNum?: string;
  isPreview?: boolean;
}

export function TicketsSection({
  lang,
  site,
  tiers,
  chapterNum = 'iv.',
  isPreview = false,
}: TicketsSectionProps) {
  const { submitPublicTicketBooking } = useCms();
  const prefersReduced = useReducedMotion();

  const ticketing = site.ticketing || getDefaultTicketingConfig();
  const visibleTiers = useMemo(
    () => tiers.filter((t) => t.visible !== false && t.status !== 'archived').sort((a, b) => a.order - b.order),
    [tiers]
  );

  // Booking Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTierId, setSelectedTierId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [fullName, setFullName] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [village, setVillage] = useState('');
  const [email, setEmail] = useState('');
  const [utrReference, setUtrReference] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<TicketBookingRecord | null>(null);
  const [copiedTicketId, setCopiedTicketId] = useState(false);
  const [copiedPassLink, setCopiedPassLink] = useState(false);
  const [downloadingPassPng, setDownloadingPassPng] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [upiQrUrl, setUpiQrUrl] = useState('');
  const autoIssueMode = ticketing.autoIssueEnabled !== false;

  const selectedTier = useMemo(
    () => visibleTiers.find((t) => t.id === selectedTierId) || visibleTiers[0] || null,
    [visibleTiers, selectedTierId]
  );

  const selectedRemaining = selectedTier
    ? Math.max(0, selectedTier.capacity - selectedTier.bookedCount)
    : 0;
  const maxQty = Math.min(10, Math.max(1, selectedRemaining));
  const totalAmount = selectedTier ? Math.max(0, selectedTier.price) * quantity : 0;

  const upiUri = useMemo(() => {
    if (!selectedTier || totalAmount <= 0) return '';
    const params = new URLSearchParams({
      pa: site.donation.upiId,
      pn: site.donation.payeeName,
      am: String(totalAmount),
      cu: 'INR',
      tn: `MARBS Pass - ${selectedTier.name.en} x${quantity}`,
    });
    return `upi://pay?${params.toString()}`;
  }, [selectedTier, totalAmount, quantity, site.donation.upiId, site.donation.payeeName]);

  useEffect(() => {
    if (!modalOpen || !upiUri) {
      setUpiQrUrl('');
      return;
    }
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 200,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#1c100c', light: '#f7f1e3' },
    })
      .then((url) => {
        if (active) setUpiQrUrl(url);
      })
      .catch(() => {
        if (active) setUpiQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [modalOpen, upiUri]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen]);

  const openBookingForTier = (tier: CmsTicketTierRecord) => {
    setSelectedTierId(tier.id);
    setQuantity(1);
    setFormError(null);
    setConfirmedBooking(null);
    setCopiedTicketId(false);
    setCopiedPassLink(false);
    setModalOpen(true);
  };

  const handleCopyText = async (text: string, onDone: () => void) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const temp = document.createElement('input');
      temp.value = text;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
    }
    onDone();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedTier) {
      setFormError('Please select a ticket tier.');
      return;
    }
    if (fullName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isValidIndianMobile(phoneInput)) {
      setFormError('Please enter a valid 10-digit Indian WhatsApp number (starting with 6–9).');
      return;
    }
    if (selectedRemaining <= 0) {
      setFormError('This ticket tier is currently sold out.');
      return;
    }
    if (isPreview) {
      setFormError('Booking submission is disabled in Live Draft Preview mode.');
      return;
    }

    setSubmitting(true);
    try {
      const booking = await submitPublicTicketBooking({
        fullName: fullName.trim(),
        phone: normalizeIndianPhone(phoneInput),
        email: email.trim(),
        village: village.trim(),
        tier: selectedTier,
        quantity,
        utrReference: utrReference.trim(),
      });
      setConfirmedBooking(booking);
      setFullName('');
      setPhoneInput('');
      setVillage('');
      setEmail('');
      setUtrReference('');
      setQuantity(1);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to submit your booking right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="tickets"
      aria-labelledby="tickets-heading"
      className="relative py-20 sm:py-28 bg-[#120a09] text-[#efe5ce] border-y border-[#efe5ce]/10 overflow-hidden"
    >
      {/* Subtle festive warm radial stage glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle 540px at 18% 15%, rgba(211, 163, 71, 0.09) 0%, transparent 70%), radial-gradient(circle 480px at 84% 80%, rgba(138, 21, 30, 0.14) 0%, transparent 72%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        {/* Chapter Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end pb-12 border-b border-[#efe5ce]/12">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center gap-3">
              <span className="font-editorial italic text-lg text-[#d3a347]">{chapterNum}</span>
              <span className="h-[1px] w-8 bg-[#d3a347]/50" />
              <span className="font-kicker text-[#d3a347]">
                {ticketing.chapterLabel[lang] || ticketing.chapterLabel.en}
              </span>
            </div>

            <h2
              id="tickets-heading"
              className="font-editorial font-semibold text-4xl sm:text-5xl lg:text-6xl leading-[1.03] tracking-tight text-[#efe5ce]"
            >
              {ticketing.headingPrefix[lang] || ticketing.headingPrefix.en}{' '}
              <span className="italic font-normal text-[#d3a347]">
                {ticketing.headingItalic[lang] || ticketing.headingItalic.en}
              </span>
            </h2>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#efe5ce]/75">
              {ticketing.subtitle[lang] || ticketing.subtitle.en}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono uppercase tracking-wider text-[#d3a347]/90">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {ticketing.design.eventDate}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {ticketing.design.venue}
              </span>
            </div>
          </div>
        </div>

        {/* Booking Closed Banner OR Live Ticket Tiers */}
        {!ticketing.bookingOpen ? (
          <div className="mt-12 rounded-2xl border border-[#d3a347]/30 bg-[#1c100e] p-8 sm:p-10 text-center max-w-2xl mx-auto space-y-3">
            <div className="mx-auto w-12 h-12 rounded-xl bg-[#d3a347]/15 border border-[#d3a347]/35 flex items-center justify-center text-[#d3a347]">
              <Ticket className="w-5 h-5" />
            </div>
            <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#efe5ce]">
              {lang === 'as' ? 'পাছ বুকিং বৰ্তমান বন্ধ আছে' : 'Pass Booking Currently Paused'}
            </h3>
            <p className="text-sm text-[#efe5ce]/75 leading-relaxed">
              {ticketing.closedMessage[lang] || ticketing.closedMessage.en}
            </p>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 min-h-[420px]">
            {visibleTiers.map((tier) => {
              const remaining = Math.max(0, tier.capacity - tier.bookedCount);
              const soldOut = remaining <= 0;
              const pctFilled = Math.min(100, Math.round((tier.bookedCount / Math.max(1, tier.capacity)) * 100));
              const isFree = tier.price <= 0;

              return (
                <article
                  key={tier.id}
                  className={`relative flex flex-col justify-between rounded-2xl border transition-all duration-300 overflow-hidden ${
                    tier.featured
                      ? 'bg-[#1f1210] border-[#d3a347]/55 shadow-[0_20px_50px_rgba(0,0,0,0.45)]'
                      : 'bg-[#190f0d] border-[#efe5ce]/12 hover:border-[#d3a347]/35'
                  }`}
                >
                  {/* Top Accent Band */}
                  <div
                    className="h-1.5 w-full"
                    style={{ backgroundColor: tier.badgeColor || '#8a151e' }}
                  />

                  <div className="p-6 sm:p-7 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <span
                          className="inline-block font-mono text-[10px] uppercase tracking-[0.18em] px-2 py-0.5 rounded border"
                          style={{
                            color: tier.featured ? '#d3a347' : '#efe5ce',
                            borderColor: tier.featured ? 'rgba(211,163,71,0.45)' : 'rgba(239,229,206,0.2)',
                            backgroundColor: tier.featured ? 'rgba(211,163,71,0.12)' : 'rgba(239,229,206,0.05)',
                          }}
                        >
                          {tier.featured
                            ? lang === 'as'
                              ? 'জনপ্ৰিয় ভি-আই-পি'
                              : 'FEATURED PASS'
                            : tier.entryZone || 'MAIN GROUND'}
                        </span>
                        <h3 className="font-editorial font-semibold text-2xl sm:text-[28px] leading-tight text-[#efe5ce] pt-1">
                          {tier.name[lang] || tier.name.en}
                        </h3>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-editorial font-bold text-3xl text-[#d3a347] tabular-nums leading-none">
                          {isFree
                            ? lang === 'as'
                              ? 'বিনামূলীয়া'
                              : 'Free'
                            : `₹${formatNumberForLang(tier.price, lang)}`}
                        </p>
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-[#efe5ce]/55 mt-1">
                          {isFree ? 'Verified Pass' : 'Per Guest'}
                        </span>
                      </div>
                    </div>

                    <p className="mt-3.5 text-sm leading-relaxed text-[#efe5ce]/75">
                      {tier.description[lang] || tier.description.en}
                    </p>

                    {/* Night & Zone Meta */}
                    <div className="mt-5 pt-4 border-t border-[#efe5ce]/10 space-y-1.5 text-xs text-[#efe5ce]/80">
                      <p className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-[#d3a347] shrink-0" />
                        <span>{tier.eventNight[lang] || tier.eventNight.en || ticketing.design.eventDate}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#d3a347] shrink-0" />
                        <span>{tier.entryZone}</span>
                      </p>
                    </div>

                    {/* Perks List */}
                    {tier.perks && tier.perks.length > 0 && (
                      <ul className="mt-5 space-y-2.5 flex-1">
                        {tier.perks.map((perk, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-[13px] text-[#efe5ce]/85 leading-snug">
                            <Check className="w-4 h-4 text-[#d3a347] shrink-0 mt-0.5" />
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Live Seat Availability Bar */}
                    <div className="mt-6 pt-4 border-t border-[#efe5ce]/10 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                        <span className={soldOut ? 'text-red-400 font-semibold' : 'text-[#efe5ce]/70'}>
                          {soldOut
                            ? 'SOLD OUT'
                            : `${formatNumberForLang(remaining, lang)} ${lang === 'as' ? 'আসন উপলব্ধ' : 'passes remaining'}`}
                        </span>
                        <span className="text-[#efe5ce]/45">
                          {tier.capacity.toLocaleString('en-IN')} total
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#efe5ce]/10 overflow-hidden">
                        <div
                          className="h-full transition-all duration-500"
                          style={{
                            width: `${soldOut ? 100 : Math.max(4, pctFilled)}%`,
                            backgroundColor: soldOut ? '#ef4444' : tier.featured ? '#d3a347' : '#8a151e',
                          }}
                        />
                      </div>
                    </div>

                    {/* Book CTA */}
                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => openBookingForTier(tier)}
                      className={`mt-5 w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl font-kicker text-[11px] tracking-[0.18em] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        tier.featured
                          ? 'bg-[#d3a347] text-[#140b09] font-semibold hover:bg-[#e1b45a]'
                          : 'bg-[#8a151e] text-[#efe5ce] hover:bg-[#a11b25]'
                      }`}
                    >
                      <span>
                        {soldOut
                          ? lang === 'as'
                            ? 'আসন শেষ হৈছে'
                            : 'SOLD OUT'
                          : lang === 'as'
                            ? 'পাছ অনুৰোধ কৰক'
                            : isFree
                              ? 'REQUEST FREE PASS'
                              : 'BOOK PASS NOW'}
                      </span>
                      {!soldOut && <ArrowRight className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Trust / Gate Verification Footnote */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#efe5ce]/10 pt-6 text-xs text-[#efe5ce]/60">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#d3a347] shrink-0" />
            <span>
              {lang === 'as'
                ? 'প্ৰতিটো ডিজিটেল পাছত ইউনিক কিউ-আৰ কোড থাকিব, যি মাটিয়া প্ৰৱেশ দ্বাৰত তাৎক্ষণিকভাৱে পৰীক্ষা কৰা হ’ব।'
                : 'Every digital e-ticket includes a unique QR code verified live at the Matia Anchalik entry gate.'}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#d3a347]/80">
            {autoIssueMode ? 'Instant Digital E-Ticket + WhatsApp Link' : 'Official WhatsApp Pass Delivery'}
          </span>
        </div>
      </div>

      {/* Booking Form Modal / Drawer */}
      <AnimatePresence>
        {modalOpen && selectedTier && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ticket-booking-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-50 bg-[#090504]/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          >
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl bg-[#160c0a] text-[#efe5ce] border border-[#d3a347]/35 rounded-2xl overflow-hidden max-h-[92svh] flex flex-col shadow-2xl"
            >
              <div className="h-1.5 w-full bg-gradient-to-r from-[#8a151e] via-[#d3a347] to-[#8a151e]" />

              <div className="flex items-start justify-between gap-4 px-5 sm:px-7 pt-5 pb-4 border-b border-[#efe5ce]/10">
                <div className="flex items-center gap-3.5">
                  <JaapiMedallion size={40} scrollLinked={false} className="shrink-0" />
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#d3a347]">
                      Matia Anchalik Rongali Bihu Sanmilani
                    </p>
                    <h3
                      id="ticket-booking-modal-title"
                      className="font-editorial font-semibold text-2xl sm:text-3xl leading-tight"
                    >
                      {confirmedBooking
                        ? confirmedBooking.status === 'approved'
                          ? 'Your Official E-Ticket Pass'
                          : 'Booking Request Received'
                        : 'Reserve Digital E-Ticket'}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close booking dialog"
                  className="p-2 rounded-lg text-[#efe5ce]/65 hover:text-[#efe5ce] hover:bg-[#efe5ce]/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-y-auto px-5 sm:px-7 py-5 space-y-5">
                {confirmedBooking ? (
                  confirmedBooking.status === 'approved' ? (
                    <div className="space-y-4 py-1">
                      <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          Your digital pass <strong className="font-mono">{confirmedBooking.ticketId}</strong> is issued and ready for gate entry!
                        </span>
                      </div>

                      {/* Instant On-Screen Collectible Digital E-Ticket */}
                      <div className="rounded-2xl bg-[#0c0706] p-3 sm:p-4 flex justify-center border border-[#efe5ce]/10">
                        <DigitalTicketPass ticket={confirmedBooking} design={ticketing.design} />
                      </div>

                      {/* Primary Action Buttons: Download PNG + Save Link to My WhatsApp */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          disabled={downloadingPassPng}
                          onClick={async () => {
                            setDownloadingPassPng(true);
                            try {
                              await downloadTicketPng(confirmedBooking, ticketing.design);
                            } finally {
                              setDownloadingPassPng(false);
                            }
                          }}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#d3a347] text-[#140b09] px-4 py-3 text-xs font-bold tracking-wide hover:bg-[#e1b45a] transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <Download className="w-4 h-4" />
                          <span>{downloadingPassPng ? 'Generating PNG…' : 'Download E-Ticket (PNG)'}</span>
                        </button>

                        <a
                          href={buildSelfWhatsappSaveUrl(confirmedBooking, ticketing.design)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 text-white px-4 py-3 text-xs font-bold tracking-wide hover:bg-emerald-500 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Save Link to My WhatsApp</span>
                        </a>
                      </div>

                      {/* Secondary Actions: Direct Pass Link, Copy Link, Add to Calendar */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                        <a
                          href={getPublicTicketUrl(confirmedBooking.ticketId)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#efe5ce]/15 bg-[#1f1210] px-3 py-2 font-medium text-[#efe5ce] hover:border-[#d3a347]/50 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-[#d3a347]" />
                          <span>Open Pass</span>
                        </a>

                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyText(getPublicTicketUrl(confirmedBooking.ticketId), () => {
                              setCopiedPassLink(true);
                              window.setTimeout(() => setCopiedPassLink(false), 2400);
                            })
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#efe5ce]/15 bg-[#1f1210] px-3 py-2 font-medium text-[#efe5ce] hover:border-[#d3a347]/50 transition-colors cursor-pointer"
                        >
                          {copiedPassLink ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-[#d3a347]" />
                          )}
                          <span>{copiedPassLink ? 'Copied!' : 'Copy Link'}</span>
                        </button>

                        <a
                          href={buildGoogleCalendarUrl(confirmedBooking, ticketing.design)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#efe5ce]/15 bg-[#1f1210] px-3 py-2 font-medium text-[#efe5ce] hover:border-[#d3a347]/50 transition-colors"
                        >
                          <CalendarPlus className="w-3.5 h-3.5 text-[#d3a347]" />
                          <span>Google Cal</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => downloadTicketIcsFile(confirmedBooking, ticketing.design)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#efe5ce]/15 bg-[#1f1210] px-3 py-2 font-medium text-[#efe5ce] hover:border-[#d3a347]/50 transition-colors cursor-pointer"
                        >
                          <Calendar className="w-3.5 h-3.5 text-[#d3a347]" />
                          <span>Save .ICS</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setModalOpen(false)}
                        className="w-full py-2.5 rounded-xl border border-[#efe5ce]/20 text-xs font-kicker tracking-[0.18em] hover:bg-[#efe5ce]/10 cursor-pointer"
                      >
                        DONE
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-5 py-2">
                      <div className="flex flex-col items-center text-center space-y-3">
                        <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
                          <CheckCircle2 className="w-8 h-8" />
                        </div>
                        <p className="text-sm sm:text-[15px] leading-relaxed text-[#efe5ce]/90 max-w-md">
                          Thank you! Your ticket request has been received. Your official digital e-ticket pass will be verified and shared directly on your WhatsApp shortly.
                        </p>
                      </div>

                      {/* Booking Reference Box */}
                      <div className="rounded-xl border border-[#d3a347]/40 bg-[#1f1210] p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="block font-mono text-[10px] uppercase tracking-widest text-[#efe5ce]/60">
                            Your Booking Reference ID
                          </span>
                          <span className="font-mono text-xl sm:text-2xl font-bold tracking-wider text-[#d3a347] tabular-nums">
                            {confirmedBooking.ticketId}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyText(confirmedBooking.ticketId, () => {
                              setCopiedTicketId(true);
                              window.setTimeout(() => setCopiedTicketId(false), 2400);
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#d3a347] text-[#140b09] px-3.5 py-2 text-xs font-semibold hover:bg-[#e1b45a] cursor-pointer"
                        >
                          {copiedTicketId ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> Copied ID
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" /> Copy Reference ID
                            </>
                          )}
                        </button>
                      </div>

                      {/* Summary Grid */}
                      <div className="rounded-xl border border-[#efe5ce]/10 bg-[#120908] p-4 grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-[#efe5ce]/50">Attendee</span>
                          <span className="font-medium text-[#efe5ce] mt-0.5 block">{confirmedBooking.fullName}</span>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-[#efe5ce]/50">WhatsApp</span>
                          <span className="font-medium text-[#efe5ce] tabular-nums mt-0.5 block">
                            {formatIndianPhone(confirmedBooking.phone)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-[#efe5ce]/50">Pass Tier</span>
                          <span className="font-medium text-[#efe5ce] mt-0.5 block">
                            {confirmedBooking.tierName} × {confirmedBooking.quantity}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-[#efe5ce]/50">Total Value</span>
                          <span className="font-medium text-[#d3a347] tabular-nums mt-0.5 block">
                            {confirmedBooking.totalAmount > 0
                              ? `₹${confirmedBooking.totalAmount.toLocaleString('en-IN')}`
                              : 'Free Entry'}
                          </span>
                        </div>
                        {confirmedBooking.utrReference && (
                          <div className="col-span-2">
                            <span className="block text-[10px] uppercase tracking-wider text-[#efe5ce]/50">
                              UPI / UTR Reference
                            </span>
                            <span className="font-mono text-[#efe5ce] mt-0.5 block">{confirmedBooking.utrReference}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <a
                          href={getPublicTicketUrl(confirmedBooking.ticketId)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d3a347]/40 bg-[#1f1210] px-4 py-2.5 text-xs font-medium text-[#d3a347] hover:bg-[#2a1714]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Track Pass Status
                        </a>
                        <button
                          type="button"
                          onClick={() => setModalOpen(false)}
                          className="flex-1 py-2.5 rounded-xl border border-[#efe5ce]/20 text-xs font-kicker tracking-[0.18em] hover:bg-[#efe5ce]/10 cursor-pointer"
                        >
                          DONE
                        </button>
                      </div>
                    </div>
                  )
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Tier Selector & Quantity */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-7">
                        <label
                          htmlFor="booking-tier-select"
                          className="block font-mono text-[10px] uppercase tracking-wider text-[#efe5ce]/65 mb-1.5"
                        >
                          Ticket Tier
                        </label>
                        <select
                          id="booking-tier-select"
                          value={selectedTier.id}
                          onChange={(e) => {
                            setSelectedTierId(e.target.value);
                            setQuantity(1);
                          }}
                          className="w-full rounded-xl border border-[#efe5ce]/15 bg-[#1f1210] px-3.5 py-2.5 text-sm text-[#efe5ce] focus:outline-none focus:border-[#d3a347]"
                        >
                          {visibleTiers.map((t) => (
                            <option key={t.id} value={t.id} disabled={t.capacity - t.bookedCount <= 0}>
                              {t.name.en} — {t.price > 0 ? `₹${t.price}` : 'Free'} (
                              {Math.max(0, t.capacity - t.bookedCount)} left)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-5">
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-[#efe5ce]/65 mb-1.5">
                          Quantity (Max {maxQty})
                        </span>
                        <div className="flex items-center justify-between rounded-xl border border-[#efe5ce]/15 bg-[#1f1210] px-2 py-1.5">
                          <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                            aria-label="Decrease quantity"
                            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#efe5ce]/10 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono text-base font-bold tabular-nums">{quantity}</span>
                          <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                            aria-label="Increase quantity"
                            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#efe5ce]/10 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Auto-Calculated Total Banner */}
                    <div className="rounded-xl border border-[#d3a347]/30 bg-[#1f1210]/80 px-4 py-3 flex items-center justify-between">
                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-[#efe5ce]/60">
                          Total Payable ({quantity} {quantity === 1 ? 'Pass' : 'Passes'})
                        </span>
                        <span className="text-xs text-[#efe5ce]/75">{selectedTier.entryZone}</span>
                      </div>
                      <span className="font-editorial font-bold text-2xl sm:text-3xl text-[#d3a347] tabular-nums">
                        {totalAmount > 0 ? `₹${totalAmount.toLocaleString('en-IN')}` : 'Free Entry'}
                      </span>
                    </div>

                    {/* Attendee Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="booking-fullname"
                          className="block font-mono text-[10px] uppercase tracking-wider text-[#efe5ce]/65 mb-1.5"
                        >
                          Full Name *
                        </label>
                        <input
                          id="booking-fullname"
                          type="text"
                          required
                          maxLength={120}
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Bhaskar Jyoti Rabha"
                          className="w-full rounded-xl border border-[#efe5ce]/15 bg-[#1f1210] px-3.5 py-2.5 text-sm text-[#efe5ce] placeholder:text-[#efe5ce]/35 focus:outline-none focus:border-[#d3a347]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="booking-whatsapp"
                          className="block font-mono text-[10px] uppercase tracking-wider text-[#efe5ce]/65 mb-1.5"
                        >
                          WhatsApp Number (+91) *
                        </label>
                        <div className="flex items-center rounded-xl border border-[#efe5ce]/15 bg-[#1f1210] overflow-hidden focus-within:border-[#d3a347]">
                          <span className="px-3 py-2.5 bg-[#efe5ce]/8 text-xs font-mono text-[#d3a347] border-r border-[#efe5ce]/12 shrink-0">
                            +91
                          </span>
                          <input
                            id="booking-whatsapp"
                            type="tel"
                            required
                            inputMode="numeric"
                            maxLength={12}
                            value={phoneInput}
                            onChange={(e) => setPhoneInput(e.target.value.replace(/[^\d\s]/g, ''))}
                            placeholder="98765 43210"
                            className="w-full bg-transparent px-3 py-2.5 text-sm text-[#efe5ce] placeholder:text-[#efe5ce]/35 tabular-nums focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="booking-village"
                          className="block font-mono text-[10px] uppercase tracking-wider text-[#efe5ce]/65 mb-1.5"
                        >
                          Village / Town (Optional)
                        </label>
                        <input
                          id="booking-village"
                          type="text"
                          maxLength={120}
                          value={village}
                          onChange={(e) => setVillage(e.target.value)}
                          placeholder="e.g. Matia, Goalpara"
                          className="w-full rounded-xl border border-[#efe5ce]/15 bg-[#1f1210] px-3.5 py-2.5 text-sm text-[#efe5ce] placeholder:text-[#efe5ce]/35 focus:outline-none focus:border-[#d3a347]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="booking-email"
                          className="block font-mono text-[10px] uppercase tracking-wider text-[#efe5ce]/65 mb-1.5"
                        >
                          Email Address (Optional)
                        </label>
                        <input
                          id="booking-email"
                          type="email"
                          maxLength={160}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full rounded-xl border border-[#efe5ce]/15 bg-[#1f1210] px-3.5 py-2.5 text-sm text-[#efe5ce] placeholder:text-[#efe5ce]/35 focus:outline-none focus:border-[#d3a347]"
                        />
                      </div>
                    </div>

                    {/* Paid Tier: Committee UPI QR + Optional UTR Reference */}
                    {totalAmount > 0 && (
                      <div className="rounded-xl border border-[#d3a347]/35 bg-[#120908] p-4 space-y-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] uppercase tracking-widest text-[#d3a347]">
                            Committee UPI Payment (₹{totalAmount.toLocaleString('en-IN')})
                          </span>
                          <a
                            href={upiUri}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#d3a347] hover:underline"
                          >
                            Open UPI App <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-[126px_1fr] gap-4 items-center">
                          <div className="mx-auto sm:mx-0 p-2 rounded-lg bg-[#f7f1e3] border border-[#d3a347]/50 inline-flex flex-col items-center">
                            {upiQrUrl ? (
                              <img
                                src={upiQrUrl}
                                alt={`UPI QR for ₹${totalAmount}`}
                                className="w-[106px] h-[106px] block"
                              />
                            ) : (
                              <div className="w-[106px] h-[106px] flex items-center justify-center text-xs text-[#1c100c]">
                                QR
                              </div>
                            )}
                          </div>

                          <div className="space-y-2.5">
                            <p className="text-xs text-[#efe5ce]/75 leading-relaxed">
                              Scan using GPay, PhonePe, or Paytm to pay{' '}
                              <strong className="text-[#d3a347] tabular-nums">
                                ₹{totalAmount.toLocaleString('en-IN')}
                              </strong>{' '}
                              to {site.donation.payeeName}, or enter your UTR below once paid.
                            </p>

                            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#efe5ce]/12 bg-[#1c100e] px-2.5 py-1.5">
                              <code className="text-xs font-mono text-[#efe5ce] truncate">
                                {site.donation.upiId}
                              </code>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyText(site.donation.upiId, () => {
                                    setCopiedUpi(true);
                                    window.setTimeout(() => setCopiedUpi(false), 2000);
                                  })
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#d3a347] shrink-0 cursor-pointer"
                              >
                                {copiedUpi ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>

                            <input
                              type="text"
                              maxLength={80}
                              value={utrReference}
                              onChange={(e) => setUtrReference(e.target.value)}
                              placeholder="Optional UTR / UPI Transaction ID (12 digits)"
                              className="w-full rounded-lg border border-[#efe5ce]/15 bg-[#1f1210] px-3 py-2 text-xs text-[#efe5ce] placeholder:text-[#efe5ce]/35 font-mono focus:outline-none focus:border-[#d3a347]"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {formError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
                      >
                        {formError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3.5 px-5 rounded-xl bg-[#d3a347] text-[#140b09] font-kicker text-xs font-semibold tracking-[0.18em] hover:bg-[#e1b45a] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {submitting
                        ? autoIssueMode
                          ? 'GENERATING YOUR E-TICKET…'
                          : 'SUBMITTING REQUEST…'
                        : autoIssueMode
                          ? totalAmount > 0
                            ? `GENERATE E-TICKET PASS · ₹${totalAmount.toLocaleString('en-IN')}`
                            : 'GENERATE FREE E-TICKET NOW'
                          : totalAmount > 0
                            ? `CONFIRM PASS REQUEST · ₹${totalAmount.toLocaleString('en-IN')}`
                            : 'CONFIRM FREE PASS REQUEST'}
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
