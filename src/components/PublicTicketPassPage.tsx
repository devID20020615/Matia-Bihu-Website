import { useEffect, useMemo, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  MapPin,
  MessageCircle,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { db } from '../firebase';
import {
  PublicTicketPassRecord,
  SiteStateData,
  getDefaultTicketingConfig,
} from '../types/cms';
import { DigitalTicketPass } from './DigitalTicketPass';
import {
  TicketRenderData,
  buildGoogleCalendarUrl,
  buildSelfWhatsappSaveUrl,
  downloadTicketIcsFile,
  downloadTicketPng,
  getPublicTicketUrl,
  printTicketAsPdf,
} from '../utils/ticketUtils';

interface PublicTicketPassPageProps {
  ticketId: string;
  site: SiteStateData;
  onBackToSite: () => void;
}

export function PublicTicketPassPage({
  ticketId,
  site,
  onBackToSite,
}: PublicTicketPassPageProps) {
  const cleanId = useMemo(
    () => ticketId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
    [ticketId]
  );

  const [pass, setPass] = useState<PublicTicketPassRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [printingPdf, setPrintingPdf] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [calendarMenuOpen, setCalendarMenuOpen] = useState(false);

  const ticketing = site.ticketing || getDefaultTicketingConfig();
  const design = ticketing.design;

  useEffect(() => {
    if (!cleanId || cleanId.length < 4) {
      setPass(null);
      setNotFound(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setNotFound(false);

    const ref = doc(db, 'public_passes', cleanId);
    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setPass({
            id: snap.id,
            ...(snap.data() as Omit<PublicTicketPassRecord, 'id'>),
          });
          setNotFound(false);
        } else {
          setPass(null);
          setNotFound(true);
        }
        setLoading(false);
      },
      (err) => {
        console.error('Error loading public ticket pass:', err);
        setError('Unable to load your digital ticket pass right now. Please check your connection and try again.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [cleanId]);

  const renderTicket: TicketRenderData | null = useMemo(() => {
    if (!pass) return null;
    return {
      ticketId: pass.ticketId,
      verificationHash: pass.verificationHash,
      fullName: pass.fullName,
      phone: pass.maskedPhone || '+91 ••••• •••••',
      tierName: pass.tierName,
      entryZone: pass.entryZone,
      eventNight: pass.eventNight || design.eventDate,
      quantity: pass.quantity,
      totalAmount: pass.totalAmount,
      status: pass.status,
    };
  }, [pass, design.eventDate]);

  const shareUrl = useMemo(() => getPublicTicketUrl(cleanId), [cleanId]);

  const googleCalUrl = useMemo(() => {
    if (!pass) return '';
    return buildGoogleCalendarUrl(pass, design);
  }, [pass, design]);

  const whatsappShareUrl = useMemo(() => {
    if (!pass) return '';
    return buildSelfWhatsappSaveUrl(
      {
        ticketId: pass.ticketId,
        fullName: pass.fullName,
        phone: '',
        tierName: pass.tierName,
        entryZone: pass.entryZone,
        eventNight: pass.eventNight,
        quantity: pass.quantity,
      },
      design
    );
  }, [pass, design]);

  const handleDownloadPng = async () => {
    if (!renderTicket) return;
    setDownloadingPng(true);
    try {
      await downloadTicketPng(renderTicket, design);
    } finally {
      setDownloadingPng(false);
    }
  };

  const handlePrintPdf = async () => {
    if (!renderTicket) return;
    setPrintingPdf(true);
    try {
      await printTicketAsPdf(renderTicket, design);
    } finally {
      setPrintingPdf(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const temp = document.createElement('input');
      temp.value = shareUrl;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2400);
  };

  const isIssued =
    pass !== null &&
    (pass.status === 'approved' || pass.status === 'sent' || pass.status === 'checked_in');
  const isPending = pass !== null && pass.status === 'pending';
  const isCancelled = pass !== null && pass.status === 'cancelled';

  return (
    <div className="min-h-[100svh] bg-[#0e0706] text-[#efe5ce] flex flex-col selection:bg-[#8a151e] selection:text-[#efe5ce]">
      {/* Warm Festive Radial Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle 480px at 50% 8%, rgba(211, 163, 71, 0.14) 0%, transparent 72%), radial-gradient(circle 420px at 85% 88%, rgba(138, 21, 30, 0.16) 0%, transparent 72%)',
        }}
      />

      {/* Top Brand Header */}
      <header className="relative z-10 border-b border-[#efe5ce]/10 bg-[#120908]/90 backdrop-blur-md transform-gpu">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2.5 text-left group cursor-pointer"
          >
            <img
              src={design.logoUrl || '/logo.png'}
              alt="Matia Anchalik Rongali Bihu Sanmilani"
              className="w-9 h-9 object-contain shrink-0"
            />
            <div className="min-w-0">
              <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#d3a347]">
                Official Digital E-Ticket
              </p>
              <p className="font-editorial font-semibold text-base sm:text-lg leading-tight truncate text-[#efe5ce] group-hover:text-[#d3a347] transition-colors">
                Matia Anchalik Rongali Bihu Sanmilani
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#efe5ce]/15 bg-[#efe5ce]/5 px-3 py-1.5 text-xs font-medium text-[#efe5ce]/85 hover:bg-[#efe5ce]/10 hover:text-[#efe5ce] transition-colors shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Festival Home</span>
            <span className="sm:hidden">Home</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 py-8 sm:py-12">
        {loading ? (
          <div className="mx-auto max-w-md rounded-2xl border border-[#d3a347]/25 bg-[#160c0a] p-10 text-center space-y-4">
            <img
              src={design.logoUrl || '/logo.png'}
              alt="Loading pass"
              className="w-14 h-14 mx-auto object-contain animate-pulse"
            />
            <p className="font-editorial text-2xl font-semibold text-[#efe5ce]">
              Verifying Official Pass…
            </p>
            <p className="font-mono text-xs text-[#d3a347] tracking-wider">{cleanId}</p>
          </div>
        ) : error ? (
          <div className="mx-auto max-w-md rounded-2xl border border-red-500/35 bg-[#160c0a] p-8 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-red-500/15 border border-red-500/35 flex items-center justify-center text-red-400">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="font-editorial text-2xl font-semibold">Unable to Load Ticket</h1>
            <p className="text-sm text-[#efe5ce]/75">{error}</p>
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-2 rounded-xl bg-[#d3a347] text-[#140b09] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              Return to Festival Website
            </button>
          </div>
        ) : notFound || !pass ? (
          <div className="mx-auto max-w-md rounded-2xl border border-[#efe5ce]/15 bg-[#160c0a] p-8 sm:p-10 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#d3a347]/10 border border-[#d3a347]/30 flex items-center justify-center text-[#d3a347]">
              <Ticket className="w-7 h-7" />
            </div>
            <h1 className="font-editorial text-3xl font-semibold">Ticket Pass Not Found</h1>
            <p className="text-sm text-[#efe5ce]/75 leading-relaxed">
              We could not find an official digital pass matching{' '}
              <span className="font-mono text-[#d3a347]">{cleanId || 'this link'}</span>. Please check your Ticket ID or book a fresh pass on our website.
            </p>
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-2 rounded-xl bg-[#d3a347] text-[#140b09] px-5 py-3 text-xs font-semibold uppercase tracking-wider hover:bg-[#e1b45a] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Go to Matia Bihu Website
            </button>
          </div>
        ) : isPending ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-amber-500/35 bg-[#170e0c] p-7 sm:p-9 space-y-6 shadow-2xl">
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-400">
                <Clock className="w-7 h-7" />
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300 px-2.5 py-1 rounded border border-amber-500/35 bg-amber-500/10">
                Pending Committee Verification
              </span>
              <h1 className="font-editorial text-3xl font-semibold text-[#efe5ce]">
                Your Pass Request Is Being Verified
              </h1>
              <p className="text-sm text-[#efe5ce]/75 leading-relaxed">
                Namaskar <strong className="text-[#efe5ce]">{pass.fullName}</strong>! The Matia Anchalik Rongali Bihu committee is reviewing your booking. As soon as your pass is approved, your scannable QR ticket will automatically appear right on this page.
              </p>
            </div>

            <div className="rounded-xl border border-[#efe5ce]/12 bg-[#110908] p-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="block font-mono text-[10px] uppercase text-[#efe5ce]/55">Ticket Reference</span>
                <span className="font-mono text-sm font-bold text-[#d3a347] mt-0.5 block">{pass.ticketId}</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-[#efe5ce]/55">Pass Tier</span>
                <span className="font-medium text-[#efe5ce] mt-0.5 block">
                  {pass.tierName} × {pass.quantity}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-[#efe5ce]/55">Event Night</span>
                <span className="font-medium text-[#efe5ce] mt-0.5 block">{pass.eventNight || design.eventDate}</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-[#efe5ce]/55">Entry Zone</span>
                <span className="font-medium text-[#efe5ce] mt-0.5 block">{pass.entryZone}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#d3a347] text-[#140b09] px-4 py-3 text-xs font-semibold hover:bg-[#e1b45a] cursor-pointer"
              >
                {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedLink ? 'Pass Link Copied!' : 'Copy Pass Link'}</span>
              </button>
              <button
                type="button"
                onClick={onBackToSite}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#efe5ce]/20 px-4 py-3 text-xs font-medium hover:bg-[#efe5ce]/10 cursor-pointer"
              >
                Back to Site
              </button>
            </div>
          </div>
        ) : isCancelled ? (
          <div className="mx-auto max-w-md rounded-2xl border border-red-500/40 bg-[#170c0b] p-8 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-full bg-red-500/15 border border-red-500/40 flex items-center justify-center text-red-400">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <span className="inline-block font-mono text-[10px] uppercase tracking-widest text-red-300 px-2.5 py-1 rounded border border-red-500/35 bg-red-500/10">
              Pass Cancelled
            </span>
            <h1 className="font-editorial text-3xl font-semibold">This E-Ticket Is No Longer Valid</h1>
            <p className="text-sm text-[#efe5ce]/75 leading-relaxed">
              Ticket <span className="font-mono text-[#efe5ce]">{pass.ticketId}</span> ({pass.fullName}) was marked as cancelled by the festival committee and cannot be used for gate entry.
            </p>
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-2 rounded-xl bg-[#d3a347] text-[#140b09] px-5 py-3 text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              Return to Festival Website
            </button>
          </div>
        ) : (
          isIssued &&
          renderTicket && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left / Top: Official Collectible Digital Ticket Pass */}
              <div className="lg:col-span-6 flex flex-col items-center">
                <DigitalTicketPass ticket={renderTicket} design={design} />
              </div>

              {/* Right / Bottom: Primary Download, Calendar & Share Actions */}
              <div className="lg:col-span-6 space-y-5">
                <div className="rounded-2xl border border-[#d3a347]/30 bg-[#160c0a] p-6 space-y-5 shadow-2xl">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {pass.status === 'checked_in'
                        ? 'Checked-In at Matia Entry Gate'
                        : 'Verified Official Digital Pass'}
                    </div>
                    <h1 className="font-editorial font-semibold text-3xl sm:text-4xl leading-tight text-[#efe5ce]">
                      {pass.fullName}
                    </h1>
                    <p className="text-xs sm:text-sm text-[#efe5ce]/70">
                      {pass.tierName} · Admits {pass.quantity}{' '}
                      {pass.quantity === 1 ? 'Guest' : 'Guests'} · {pass.entryZone}
                    </p>
                  </div>

                  {/* BIG Primary Download Ticket (PNG) Button */}
                  <button
                    type="button"
                    disabled={downloadingPng}
                    onClick={() => void handleDownloadPng()}
                    className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#d3a347] text-[#140b09] px-5 py-4 text-sm font-bold tracking-wide hover:bg-[#e1b45a] transition-colors shadow-lg shadow-[#d3a347]/15 cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-5 h-5" />
                    <span>{downloadingPng ? 'Generating High-Res PNG…' : 'Download Ticket (PNG)'}</span>
                  </button>

                  {/* BIG Add to Calendar Button + Menu */}
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setCalendarMenuOpen((prev) => !prev)}
                      className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-[#d3a347]/45 bg-[#20120f] text-[#efe5ce] px-5 py-3.5 text-sm font-semibold hover:bg-[#2a1714] transition-colors cursor-pointer"
                    >
                      <CalendarPlus className="w-4 h-4 text-[#d3a347]" />
                      <span>Add to Calendar</span>
                    </button>

                    {calendarMenuOpen && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <a
                          href={googleCalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#efe5ce]/15 bg-[#120908] px-3.5 py-2.5 text-xs font-medium text-[#efe5ce] hover:border-[#d3a347]/50 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-[#d3a347]" />
                          <span>Google Calendar</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => downloadTicketIcsFile(pass, design)}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#efe5ce]/15 bg-[#120908] px-3.5 py-2.5 text-xs font-medium text-[#efe5ce] hover:border-[#d3a347]/50 transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-[#d3a347]" />
                          <span>Apple / Outlook (.ics)</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Secondary Utility Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#efe5ce]/10">
                    <a
                      href={whatsappShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white px-3 py-2.5 text-xs font-semibold transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Share on WA</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => void handleCopyLink()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#efe5ce]/15 bg-[#efe5ce]/5 hover:bg-[#efe5ce]/10 px-3 py-2.5 text-xs font-medium text-[#efe5ce] transition-colors cursor-pointer"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={printingPdf}
                      onClick={() => void handlePrintPdf()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#efe5ce]/15 bg-[#efe5ce]/5 hover:bg-[#efe5ce]/10 px-3 py-2.5 text-xs font-medium text-[#efe5ce] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{printingPdf ? 'Preparing…' : 'Print / PDF'}</span>
                    </button>
                  </div>
                </div>

                {/* Gate Entry Tips Card */}
                <div className="rounded-2xl border border-[#efe5ce]/12 bg-[#140b09] p-5 space-y-3 text-xs text-[#efe5ce]/75">
                  <div className="flex items-center gap-2 text-[#d3a347] font-mono text-[10px] uppercase tracking-widest">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Entry Gate Instructions</span>
                  </div>
                  <ul className="space-y-2 leading-relaxed">
                    <li className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#d3a347] shrink-0 mt-0.5" />
                      <span>
                        <strong>Venue:</strong> {design.venue} · Gates open at{' '}
                        <strong>{design.gateTime}</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#d3a347] shrink-0 mt-0.5" />
                      <span>
                        Save the PNG image to your phone gallery or bookmark this link so your QR code is ready even if mobile network is busy at the festival ground.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#d3a347] shrink-0 mt-0.5" />
                      <span>
                        Keep screen brightness high when presenting the QR code at{' '}
                        <strong>{pass.entryZone || 'the Matia Entry Gate'}</strong>.
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )
        )}
      </main>
    </div>
  );
}
