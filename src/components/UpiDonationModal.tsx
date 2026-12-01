import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import {
  Language,
  SANMILANI_CONTACT,
  UI_COPY,
  formatNumberForLang,
} from '../data/festivalData';
import { JaapiMedallion } from './AssameseAnimations';

interface UpiDonationModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
}

export function UpiDonationModal({ open, onClose, lang }: UpiDonationModalProps) {
  const prefersReduced = useReducedMotion();
  const [selectedPreset, setSelectedPreset] = useState<number>(501);
  const [customInput, setCustomInput] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const parsedCustom = customInput.trim() === '' ? null : Number(customInput);
  const isCustomInvalid =
    parsedCustom !== null &&
    (!Number.isFinite(parsedCustom) || parsedCustom < 1 || parsedCustom > 100000);

  const effectiveAmount =
    parsedCustom !== null && !isCustomInvalid ? Math.floor(parsedCustom) : selectedPreset;

  const upiUri = useMemo(() => {
    const params = new URLSearchParams({
      pa: SANMILANI_CONTACT.upiId,
      pn: SANMILANI_CONTACT.payeeName,
      am: String(effectiveAmount),
      cu: 'INR',
      tn: 'Rongali Bihu Contribution - Matia',
    });
    return `upi://pay?${params.toString()}`;
  }, [effectiveAmount]);

  // Generate crisp, real scannable UPI QR code data URL on amount change
  useEffect(() => {
    if (!open) return;
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#1c100c',
        light: '#f7f1e3',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [upiUri, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(SANMILANI_CONTACT.upiId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy via temporary input
      const temp = document.createElement('input');
      temp.value = SANMILANI_CONTACT.upiId;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="upi-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#0c0605]/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-[var(--bg)] text-[var(--ink)] border border-[var(--line-strong)] overflow-hidden max-h-[92svh] overflow-y-auto"
          >
            {/* Top Gamosa Crimson Hairline Strip */}
            <div className="h-1.5 w-full bg-[var(--crimson)]" />

            <div className="p-6 sm:p-8 space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <JaapiMedallion size={44} scrollLinked={false} className="shrink-0" />
                  <div>
                    <h2
                      id="upi-modal-title"
                      className="font-editorial font-semibold text-2xl sm:text-3xl leading-tight"
                    >
                      {UI_COPY.donation.title[lang]}
                    </h2>
                    <p className="text-sm text-[var(--mute)] mt-1 leading-relaxed">
                      {UI_COPY.donation.subtitle[lang]}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label={UI_COPY.donation.close[lang]}
                  className="inline-flex items-center justify-center w-10 h-10 -mr-2 -mt-1 text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Contribution Amount Controls */}
              <div className="space-y-3 border-t border-[var(--line)] pt-5">
                <span className="block font-kicker text-[var(--mute)]">
                  {UI_COPY.donation.selectAmount[lang]}
                </span>

                <div className="grid grid-cols-4 gap-2">
                  {SANMILANI_CONTACT.suggestedAmounts.map((amt) => {
                    const isActive =
                      customInput.trim() === '' && selectedPreset === amt;
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setSelectedPreset(amt);
                          setCustomInput('');
                        }}
                        className={`py-2.5 px-2 text-sm font-medium tabular-nums border transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-[var(--crimson)] text-[#efe5ce] border-[var(--crimson)]'
                            : 'bg-[var(--surface)]/60 text-[var(--ink)] border-[var(--line)] hover:border-[var(--crimson)]'
                        }`}
                      >
                        ₹{formatNumberForLang(amt, lang)}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-1">
                  <label
                    htmlFor="custom-upi-amount"
                    className="block font-kicker text-[var(--mute)] mb-1.5"
                  >
                    {UI_COPY.donation.customAmountLabel[lang]}
                  </label>
                  <input
                    id="custom-upi-amount"
                    type="number"
                    min={1}
                    max={100000}
                    inputMode="numeric"
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    placeholder={UI_COPY.donation.customPlaceholder[lang]}
                    className="w-full px-3.5 py-2.5 bg-[var(--surface)]/50 border border-[var(--line)] text-[var(--ink)] placeholder:text-[var(--mute)]/70 tabular-nums focus:outline-none focus:border-[var(--crimson)]"
                  />
                  {isCustomInvalid && (
                    <p className="mt-1.5 text-xs text-[var(--crimson)]" role="alert">
                      {UI_COPY.donation.amountError[lang]}
                    </p>
                  )}
                </div>
              </div>

              {/* Live Scannable UPI QR Code + Copyable Handle */}
              <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-6 items-center border-t border-[var(--line)] pt-5">
                <div className="mx-auto sm:mx-0 p-3 bg-[#f7f1e3] border border-[var(--line-strong)] inline-flex flex-col items-center">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`UPI QR code to donate ₹${effectiveAmount} to ${SANMILANI_CONTACT.payeeName}`}
                      width={164}
                      height={164}
                      className="block w-[164px] h-[164px]"
                    />
                  ) : (
                    <div className="w-[164px] h-[164px] flex items-center justify-center text-xs text-[#6b5b4e]">
                      QR
                    </div>
                  )}
                  <span className="mt-2 font-kicker text-[10px] text-[#1c100c] tabular-nums">
                    ₹{formatNumberForLang(effectiveAmount, lang)}
                  </span>
                </div>

                <div className="space-y-4">
                  <p className="text-sm text-[var(--mute)] leading-relaxed">
                    {UI_COPY.donation.scanPrompt[lang]}
                  </p>

                  <div>
                    <span className="block font-kicker text-[var(--mute)] mb-1">
                      {UI_COPY.donation.upiIdLabel[lang]}
                    </span>
                    <div className="flex items-center justify-between gap-2 px-3 py-2 border border-[var(--line)] bg-[var(--surface)]/50">
                      <code className="text-sm font-mono text-[var(--ink)] truncate">
                        {SANMILANI_CONTACT.upiId}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--crimson)] hover:opacity-80 cursor-pointer shrink-0 py-1 px-1.5"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{UI_COPY.donation.copied[lang]}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{UI_COPY.donation.copyUpi[lang]}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <a
                    href={upiUri}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-[var(--crimson)] text-[#efe5ce] font-kicker hover:opacity-90 transition-opacity"
                  >
                    <span>
                      {UI_COPY.donation.openUpiApp[lang]} · ₹
                      {formatNumberForLang(effectiveAmount, lang)}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
