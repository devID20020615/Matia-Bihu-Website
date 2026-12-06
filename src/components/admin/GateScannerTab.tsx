import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Flashlight,
  FlashlightOff,
  Maximize2,
  Minimize2,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { TicketBookingRecord, getDefaultTicketingConfig } from '../../types/cms';
import {
  formatIndianPhone,
  formatTimestampReadable,
  parseTicketQrPayload,
  playScanDuplicateTone,
  playScanErrorTone,
  playScanSuccessChime,
} from '../../utils/ticketUtils';

interface GateScannerTabProps {
  onToast: (msg: string) => void;
}

type ScanOutcome =
  | { kind: 'idle' }
  | { kind: 'valid'; booking: TicketBookingRecord; autoCheckedIn: boolean }
  | { kind: 'duplicate'; booking: TicketBookingRecord }
  | { kind: 'cancelled'; booking: TicketBookingRecord }
  | { kind: 'invalid'; query: string; reason: string };

const READER_ELEMENT_ID = 'marbs-gate-qr-reader';

export function GateScannerTab({ onToast }: GateScannerTabProps) {
  const {
    ticketBookings,
    publishedSite,
    workingDraft,
    isGateScannerOnly,
    checkInTicketBooking,
    lookupTicketBooking,
  } = useCms();

  const design =
    (isGateScannerOnly ? publishedSite.ticketing?.design : workingDraft.ticketing?.design) ||
    publishedSite.ticketing?.design ||
    getDefaultTicketingConfig().design;

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastDecodedRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoCheckIn, setAutoCheckIn] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [manualInput, setManualInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [outcome, setOutcome] = useState<ScanOutcome>({ kind: 'idle' });
  const [flashColor, setFlashColor] = useState<'green' | 'red' | null>(null);

  // Live Gate Stats
  const gateStats = useMemo(() => {
    const validBookings = ticketBookings.filter((b) => b.status !== 'cancelled');
    const totalIssuedPasses = validBookings.reduce((sum, b) => sum + (b.quantity || 1), 0);
    const checkedInBookings = validBookings.filter((b) => b.status === 'checked_in');
    const checkedInPasses = checkedInBookings.reduce((sum, b) => sum + (b.quantity || 1), 0);
    const remainingPasses = Math.max(0, totalIssuedPasses - checkedInPasses);
    const pct = totalIssuedPasses > 0 ? Math.round((checkedInPasses / totalIssuedPasses) * 100) : 0;

    const recentCheckIns = [...checkedInBookings]
      .sort((a, b) => {
        const ta = typeof a.checkedInAt === 'number'
          ? a.checkedInAt
          : (a.checkedInAt as { seconds?: number } | null)?.seconds
            ? ((a.checkedInAt as { seconds: number }).seconds * 1000)
            : 0;
        const tb = typeof b.checkedInAt === 'number'
          ? b.checkedInAt
          : (b.checkedInAt as { seconds?: number } | null)?.seconds
            ? ((b.checkedInAt as { seconds: number }).seconds * 1000)
            : 0;
        return tb - ta;
      })
      .slice(0, 20);

    return {
      totalIssuedPasses,
      totalTickets: validBookings.length,
      checkedInPasses,
      checkedInTickets: checkedInBookings.length,
      remainingPasses,
      pct,
      recentCheckIns,
    };
  }, [ticketBookings]);

  const triggerVisualFlash = useCallback((color: 'green' | 'red') => {
    setFlashColor(color);
    window.setTimeout(() => setFlashColor(null), 550);
  }, []);

  const verifyCode = useCallback(
    async (rawCode: string) => {
      const cleaned = rawCode.trim();
      if (!cleaned) return;
      setVerifying(true);
      try {
        const parsed = parseTicketQrPayload(cleaned);
        const found = await lookupTicketBooking(cleaned);

        if (!found) {
          if (soundEnabled) playScanErrorTone();
          triggerVisualFlash('red');
          setOutcome({
            kind: 'invalid',
            query: cleaned,
            reason: 'No matching ticket record found in Matia Sanmilani database.',
          });
          return;
        }

        // Verify cryptographic hash if scanned from QR payload
        if (
          parsed.verificationHash &&
          parsed.verificationHash.toUpperCase() !== found.verificationHash.toUpperCase()
        ) {
          if (soundEnabled) playScanErrorTone();
          triggerVisualFlash('red');
          setOutcome({
            kind: 'invalid',
            query: cleaned,
            reason: 'QR verification signature mismatch. Pass may be forged or altered.',
          });
          return;
        }

        if (found.status === 'cancelled') {
          if (soundEnabled) playScanErrorTone();
          triggerVisualFlash('red');
          setOutcome({ kind: 'cancelled', booking: found });
          return;
        }

        if (found.status === 'checked_in') {
          if (soundEnabled) playScanDuplicateTone();
          triggerVisualFlash('red');
          setOutcome({ kind: 'duplicate', booking: found });
          return;
        }

        // Valid & first-time scan!
        if (autoCheckIn) {
          await checkInTicketBooking(found);
          if (soundEnabled) playScanSuccessChime();
          triggerVisualFlash('green');
          setOutcome({
            kind: 'valid',
            booking: { ...found, status: 'checked_in', checkedInAt: Date.now() },
            autoCheckedIn: true,
          });
          onToast(`Auto Checked-In: ${found.fullName} (${found.ticketId})`);
        } else {
          if (soundEnabled) playScanSuccessChime();
          triggerVisualFlash('green');
          setOutcome({ kind: 'valid', booking: found, autoCheckedIn: false });
        }
      } catch (err) {
        if (soundEnabled) playScanErrorTone();
        triggerVisualFlash('red');
        setOutcome({
          kind: 'invalid',
          query: cleaned,
          reason: err instanceof Error ? err.message : 'Verification error.',
        });
      } finally {
        setVerifying(false);
      }
    },
    [lookupTicketBooking, soundEnabled, triggerVisualFlash, autoCheckIn, checkInTicketBooking, onToast]
  );

  // Ref wrapper so html5-qrcode callback always calls latest verifyCode without restarting camera
  const verifyRef = useRef(verifyCode);
  useEffect(() => {
    verifyRef.current = verifyCode;
  }, [verifyCode]);

  const stopCamera = useCallback(async () => {
    const inst = scannerRef.current;
    scannerRef.current = null;
    setTorchOn(false);
    setTorchSupported(false);
    if (inst) {
      try {
        if (inst.isScanning) {
          await inst.stop();
        }
      } catch {
        // Ignore stop error
      }
      try {
        inst.clear();
      } catch {
        // Ignore clear error
      }
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user' = facingMode) => {
      await stopCamera();
      setCameraStarting(true);
      setCameraError(null);
      try {
        const html5Qr = new Html5Qrcode(READER_ELEMENT_ID, {
          verbose: false,
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        });
        scannerRef.current = html5Qr;

        await html5Qr.start(
          { facingMode: mode },
          {
            fps: 12,
            qrbox: { width: 240, height: 240 },
            aspectRatio: 1.0,
          },
          (decodedText) => {
            const now = Date.now();
            if (
              lastDecodedRef.current.text === decodedText &&
              now - lastDecodedRef.current.time < 2800
            ) {
              return;
            }
            lastDecodedRef.current = { text: decodedText, time: now };
            void verifyRef.current(decodedText);
          },
          () => {
            // Frame had no QR code — silent
          }
        );

        setCameraActive(true);

        // Check flashlight/torch capability
        try {
          const caps = html5Qr.getRunningTrackCameraCapabilities();
          const torchFeat = caps?.torchFeature?.();
          setTorchSupported(Boolean(torchFeat && torchFeat.isSupported()));
        } catch {
          setTorchSupported(false);
        }
      } catch (err) {
        setCameraActive(false);
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('notallowed')) {
          setCameraError('Camera permission was denied. Allow camera access or use Manual Ticket Lookup below.');
        } else {
          setCameraError('Could not access device camera. Use Manual Ticket Lookup or check camera permissions.');
        }
      } finally {
        setCameraStarting(false);
      }
    },
    [facingMode, stopCamera]
  );

  // Stop camera on unmount
  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const handleSwitchCamera = async () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (cameraActive) {
      await startCamera(next);
    }
  };

  const handleToggleTorch = async () => {
    const inst = scannerRef.current;
    if (!inst || !torchSupported) return;
    try {
      const caps = inst.getRunningTrackCameraCapabilities();
      const torchFeat = caps.torchFeature();
      const next = !torchOn;
      await torchFeat.apply(next);
      setTorchOn(next);
    } catch {
      onToast('Flashlight toggle not supported on this camera.');
    }
  };

  const handleApproveCheckIn = async (booking: TicketBookingRecord) => {
    setCheckingIn(true);
    try {
      await checkInTicketBooking(booking);
      if (soundEnabled) playScanSuccessChime();
      triggerVisualFlash('green');
      setOutcome({
        kind: 'valid',
        booking: { ...booking, status: 'checked_in', checkedInAt: Date.now() },
        autoCheckedIn: true,
      });
      onToast(`Approved & Checked-In: ${booking.fullName} (${booking.quantity} pass${booking.quantity === 1 ? '' : 'es'})`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Check-in failed.');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen may be blocked in sandboxed iframes — fall back to clean viewport fill toggle
      setIsFullscreen((prev) => !prev);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`space-y-5 relative ${
        isFullscreen ? 'fixed inset-0 z-[120] bg-[var(--adm-bg)] overflow-y-auto p-4 sm:p-6' : ''
      }`}
    >
      {/* Full-Screen Visual Flash Feedback Overlay */}
      {flashColor && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-[140] transition-opacity duration-300 ${
            flashColor === 'green' ? 'bg-emerald-500/25' : 'bg-red-600/30'
          }`}
        />
      )}

      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight flex items-center gap-2">
            <QrCode className="w-5 h-5" />
            QR Gate Scanner
          </h1>
          <p className="text-xs text-[var(--adm-muted)] mt-0.5">
            Instant QR code verification & duplicate-entry protection for Matia entry gate volunteers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={autoCheckIn}
              onChange={(e) => setAutoCheckIn(e.target.checked)}
              className="h-3.5 w-3.5 accent-emerald-600"
            />
            <span>Auto Check-In</span>
          </label>

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Sound On' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit Fullscreen' : 'Gate Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* Live Gate Stats Bar */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
            Total Issued Passes
          </p>
          <p className="mt-1 text-2xl sm:text-3xl font-bold tabular-nums">
            {gateStats.totalIssuedPasses.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-[var(--adm-muted)]">{gateStats.totalTickets} valid bookings</p>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            Checked-In ({gateStats.pct}%)
          </p>
          <p className="mt-1 text-2xl sm:text-3xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
            {gateStats.checkedInPasses.toLocaleString('en-IN')}
          </p>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-emerald-500/20 overflow-hidden">
            <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${gateStats.pct}%` }} />
          </div>
        </div>

        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
            Remaining to Arrive
          </p>
          <p className="mt-1 text-2xl sm:text-3xl font-bold tabular-nums">
            {gateStats.remainingPasses.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-[var(--adm-muted)]">Pending gate entry</p>
        </div>
      </div>

      {/* Main Split: Scanner + Verification Result */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Live Camera Feed + Manual Search */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl border border-[var(--adm-border)] bg-[var(--adm-surface)] overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--adm-border)] px-4 py-3">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    cameraActive ? 'bg-emerald-500 animate-pulse' : 'bg-[var(--adm-muted)]/40'
                  }`}
                />
                <span className="text-xs font-semibold">
                  {cameraActive ? 'Live Camera QR Scanner Active' : 'Camera Scanner Ready'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {cameraActive && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleSwitchCamera()}
                      className="rounded-lg border border-[var(--adm-border)] p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
                      title="Switch front/rear camera"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    {torchSupported && (
                      <button
                        type="button"
                        onClick={() => void handleToggleTorch()}
                        className={`rounded-lg border p-1.5 cursor-pointer ${
                          torchOn
                            ? 'border-amber-500 bg-amber-500/20 text-amber-500'
                            : 'border-[var(--adm-border)] text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)]'
                        }`}
                        title="Toggle flashlight"
                      >
                        {torchOn ? <FlashlightOff className="w-3.5 h-3.5" /> : <Flashlight className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </>
                )}

                <button
                  type="button"
                  disabled={cameraStarting}
                  onClick={() => (cameraActive ? void stopCamera() : void startCamera())}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer disabled:opacity-50 ${
                    cameraActive
                      ? 'bg-red-600 text-white hover:bg-red-500'
                      : 'bg-[var(--adm-accent)] text-[var(--adm-accent-fg)] hover:opacity-90'
                  }`}
                >
                  {cameraActive ? (
                    <>
                      <CameraOff className="w-3.5 h-3.5" /> Stop Camera
                    </>
                  ) : (
                    <>
                      <Camera className="w-3.5 h-3.5" /> {cameraStarting ? 'Starting…' : 'Start Camera'}
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Camera Viewport */}
            <div className="relative bg-[#090a0e] min-h-[290px] flex flex-col items-center justify-center p-3">
              <div
                id={READER_ELEMENT_ID}
                className="w-full max-w-[360px] overflow-hidden rounded-xl"
              />
              {!cameraActive && !cameraStarting && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-white/80">
                    <QrCode className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-white">Point Camera at Attendee E-Ticket QR</p>
                    <p className="text-xs text-white/60 max-w-xs">
                      Tap "Start Camera" to verify digital passes live at the Matia entry gate, or use manual lookup below.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-black hover:bg-emerald-400 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" /> Enable Gate Camera
                  </button>
                </div>
              )}
            </div>

            {cameraError && (
              <div className="border-t border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-600 dark:text-red-400">
                {cameraError}
              </div>
            )}
          </div>

          {/* Manual Ticket ID / Phone Lookup Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void verifyCode(manualInput);
            }}
            className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4 space-y-2.5"
          >
            <label
              htmlFor="gate-manual-lookup"
              className="block text-xs font-semibold"
            >
              Manual Ticket ID or Phone Number Lookup
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--adm-muted)]" />
                <input
                  id="gate-manual-lookup"
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="Enter Ticket ID (MARBS-2027-XXXX) or 10-digit Phone Number…"
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] pl-8 pr-3 py-2 text-xs font-mono outline-none focus:border-[var(--adm-ink)]"
                />
              </div>
              <button
                type="submit"
                disabled={verifying || !manualInput.trim()}
                className="rounded-lg bg-[var(--adm-accent)] px-4 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-45"
              >
                {verifying ? 'Checking…' : 'Verify'}
              </button>
            </div>
          </form>
        </div>

        {/* Right: Instant Verification Result Card */}
        <div className="lg:col-span-6 space-y-4">
          {outcome.kind === 'idle' && (
            <div className="rounded-2xl border border-dashed border-[var(--adm-border)] bg-[var(--adm-surface)] p-10 text-center space-y-3">
              <div className="mx-auto w-12 h-12 rounded-xl bg-[var(--adm-surface-2)] flex items-center justify-center text-[var(--adm-muted)]">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h2 className="text-sm font-semibold">Awaiting Scan or Ticket Lookup</h2>
              <p className="text-xs text-[var(--adm-muted)] max-w-sm mx-auto leading-relaxed">
                Scan an attendee&apos;s QR code or enter their Ticket ID / phone number to instantly verify pass authenticity, seat tier, and duplicate-entry status.
              </p>
            </div>
          )}

          {outcome.kind === 'valid' && (
            <div className="rounded-2xl border-2 border-emerald-500 bg-[var(--adm-surface)] overflow-hidden shadow-lg">
              <div className="bg-emerald-600 text-white px-5 py-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-6 h-6 shrink-0" />
                  <div>
                    <p className="font-mono text-xs font-bold uppercase tracking-wider">
                      {outcome.autoCheckedIn ? 'VERIFIED & CHECKED IN' : 'VALID PASS — FIRST SCAN'}
                    </p>
                    <p className="text-[11px] text-emerald-100">
                      Authentic Matia Sanmilani E-Ticket Signature Confirmed
                    </p>
                  </div>
                </div>
                <span className="rounded-md bg-white/20 px-2.5 py-1 font-mono text-xs font-bold tabular-nums">
                  ADMITS {outcome.booking.quantity}
                </span>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
                      Attendee Name
                    </p>
                    <h3 className="text-2xl font-bold tracking-tight">{outcome.booking.fullName}</h3>
                    <p className="font-mono text-xs text-[var(--adm-muted)] tabular-nums mt-0.5">
                      {formatIndianPhone(outcome.booking.phone)}
                      {outcome.booking.village ? ` · ${outcome.booking.village}` : ''}
                    </p>
                  </div>
                  <span className="rounded-lg bg-[var(--adm-surface-2)] px-2.5 py-1 font-mono text-xs font-bold tabular-nums">
                    {outcome.booking.ticketId}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-bg)] p-3.5 text-xs">
                  <div>
                    <span className="block text-[10px] uppercase text-[var(--adm-muted)]">Ticket Tier</span>
                    <span className="font-semibold">{outcome.booking.tierName}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase text-[var(--adm-muted)]">Entry Zone</span>
                    <span className="font-semibold">{outcome.booking.entryZone}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase text-[var(--adm-muted)]">Event Night</span>
                    <span className="font-medium">{outcome.booking.eventNight || design.eventDate}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase text-[var(--adm-muted)]">Featured Artist</span>
                    <span className="font-medium">{design.featuredArtistName}</span>
                  </div>
                </div>

                {!outcome.autoCheckedIn && outcome.booking.status === 'pending' && (
                  <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                    Booking is currently marked <strong>Pending</strong> — allowed for direct check-in at the gate.
                  </div>
                )}

                {outcome.autoCheckedIn ? (
                  <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-center text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Entry Logged at {formatTimestampReadable(outcome.booking.checkedInAt || Date.now())} — Ready for next guest!
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={checkingIn}
                    onClick={() => void handleApproveCheckIn(outcome.booking)}
                    className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {checkingIn
                      ? 'Logging Check-In…'
                      : `Approve & Check-In (${outcome.booking.quantity} Guest${outcome.booking.quantity === 1 ? '' : 's'})`}
                  </button>
                )}
              </div>
            </div>
          )}

          {outcome.kind === 'duplicate' && (
            <div className="rounded-2xl border-2 border-red-600 bg-[var(--adm-surface)] overflow-hidden shadow-lg">
              <div className="bg-red-600 text-white px-5 py-3.5 flex items-center gap-2.5">
                <AlertTriangle className="w-6 h-6 shrink-0" />
                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-wider">
                    ALREADY SCANNED — DUPLICATE ENTRY
                  </p>
                  <p className="text-[11px] text-red-100">
                    This ticket was already checked in previously! Do not admit again.
                  </p>
                </div>
              </div>

              <div className="p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-lg font-bold">{outcome.booking.fullName}</p>
                    <p className="font-mono text-[var(--adm-muted)] tabular-nums">
                      {outcome.booking.ticketId} · {formatIndianPhone(outcome.booking.phone)}
                    </p>
                  </div>
                  <span className="rounded-lg bg-red-500/15 px-2.5 py-1 font-mono text-xs font-bold text-red-600 dark:text-red-400">
                    USED PASS
                  </span>
                </div>

                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 space-y-1">
                  <p className="font-semibold text-red-700 dark:text-red-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    Previously Checked In: {formatTimestampReadable(outcome.booking.checkedInAt)}
                  </p>
                  {outcome.booking.checkedInByName && (
                    <p className="text-[11px] text-red-700/80 dark:text-red-300/80">
                      Verified by gate staff: {outcome.booking.checkedInByName}
                    </p>
                  )}
                </div>

                <p className="text-[var(--adm-muted)]">
                  Tier: <strong>{outcome.booking.tierName}</strong> × {outcome.booking.quantity} · {outcome.booking.entryZone}
                </p>
              </div>
            </div>
          )}

          {outcome.kind === 'cancelled' && (
            <div className="rounded-2xl border-2 border-red-600 bg-[var(--adm-surface)] overflow-hidden shadow-lg">
              <div className="bg-red-600 text-white px-5 py-3.5 flex items-center gap-2.5">
                <ShieldAlert className="w-6 h-6 shrink-0" />
                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-wider">
                    INVALID TICKET — CANCELLED BY COMMITTEE
                  </p>
                  <p className="text-[11px] text-red-100">This pass has been revoked and cannot be used for entry.</p>
                </div>
              </div>
              <div className="p-5 text-xs space-y-1">
                <p className="text-base font-bold">{outcome.booking.fullName}</p>
                <p className="font-mono text-[var(--adm-muted)]">{outcome.booking.ticketId}</p>
              </div>
            </div>
          )}

          {outcome.kind === 'invalid' && (
            <div className="rounded-2xl border-2 border-red-600 bg-[var(--adm-surface)] overflow-hidden shadow-lg">
              <div className="bg-red-600 text-white px-5 py-3.5 flex items-center gap-2.5">
                <ShieldAlert className="w-6 h-6 shrink-0" />
                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-wider">INVALID TICKET</p>
                  <p className="text-[11px] text-red-100">{outcome.reason}</p>
                </div>
              </div>
              <div className="p-5 text-xs space-y-1">
                <p className="text-[var(--adm-muted)]">Scanned / Entered Value:</p>
                <p className="font-mono font-semibold break-all">{outcome.query}</p>
              </div>
            </div>
          )}

          {/* Live Recent Check-In Log */}
          <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] overflow-hidden">
            <div className="border-b border-[var(--adm-border)] px-4 py-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold">Recent Gate Check-Ins</span>
              <span className="font-mono text-[10px] text-[var(--adm-muted)]">
                Latest {gateStats.recentCheckIns.length}
              </span>
            </div>
            {gateStats.recentCheckIns.length === 0 ? (
              <p className="p-5 text-center text-xs text-[var(--adm-muted)]">
                No attendees checked in yet.
              </p>
            ) : (
              <div className="max-h-64 overflow-y-auto divide-y divide-[var(--adm-border)]">
                {gateStats.recentCheckIns.map((b) => (
                  <div
                    key={b.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{b.fullName}</p>
                      <p className="font-mono text-[10px] text-[var(--adm-muted)] truncate">
                        {b.ticketId} · {b.tierName} × {b.quantity}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 block">
                        {formatTimestampReadable(b.checkedInAt)}
                      </span>
                      {b.checkedInByName && (
                        <span className="text-[10px] text-[var(--adm-muted)]">
                          by {b.checkedInByName}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
