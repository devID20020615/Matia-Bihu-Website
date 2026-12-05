import { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { Language } from '../data/festivalData';
import { AnnouncementBarConfig, PromoPopupConfig } from '../types/cms';
import { useSmoothScroll } from '../context/SmoothScrollContext';

export function AnnouncementRibbon({
  lang,
  config,
  dismissed: controlledDismissed,
  onDismiss,
}: {
  lang: Language;
  config: AnnouncementBarConfig;
  dismissed?: boolean;
  onDismiss?: () => void;
}) {
  const [internalDismissed, setInternalDismissed] = useState(false);
  const { scrollToTarget } = useSmoothScroll();
  const isDismissed = controlledDismissed ?? internalDismissed;

  if (!config.enabled || isDismissed || (!config.text[lang] && !config.text.en)) {
    return null;
  }

  const isExternal = /^https?:\/\//i.test(config.linkUrl);
  const isHashLink =
    config.linkUrl.trim().startsWith('#') || config.linkUrl.trim().startsWith('/#');

  const handleDismiss = () => {
    setInternalDismissed(true);
    onDismiss?.();
  };

  return (
    <div className="relative z-50 bg-[var(--crimson)] text-[#efe5ce] px-[4vw] py-2 text-xs">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 min-w-0">
          <span className="font-medium leading-snug">
            {config.text[lang] || config.text.en}
          </span>
          {config.linkUrl && (config.linkLabel[lang] || config.linkLabel.en) && (
            <a
              href={config.linkUrl}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              onClick={
                isHashLink
                  ? (e) => {
                      e.preventDefault();
                      scrollToTarget(config.linkUrl, { offset: -60 });
                    }
                  : undefined
              }
              className="inline-flex items-center gap-1 underline underline-offset-2 font-kicker text-[#f2d084] hover:text-white whitespace-nowrap"
            >
              <span>{config.linkLabel[lang] || config.linkLabel.en}</span>
              <ArrowUpRight className="w-3 h-3" />
            </a>
          )}
        </div>

        {config.dismissible && (
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss announcement"
            className="p-1 text-[#efe5ce]/80 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export function PromoPopupModal({
  lang,
  config,
  forcePreview = false,
}: {
  lang: Language;
  config: PromoPopupConfig;
  forcePreview?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const { scrollToTarget } = useSmoothScroll();

  useEffect(() => {
    setImgFailed(false);
  }, [config.imageUrl]);

  useEffect(() => {
    if (!config.enabled) {
      setOpen(false);
      return;
    }
    if (forcePreview) {
      setOpen(true);
      return;
    }
    const seen = window.sessionStorage.getItem('marbs-promo-seen');
    if (!seen) {
      const id = window.setTimeout(() => setOpen(true), 1200);
      return () => window.clearTimeout(id);
    }
  }, [config.enabled, forcePreview]);

  const dismiss = useCallback(() => {
    if (!forcePreview) {
      window.sessionStorage.setItem('marbs-promo-seen', '1');
    }
    setOpen(false);
  }, [forcePreview]);

  useEffect(() => {
    if (!open || !config.enabled || forcePreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, config.enabled, forcePreview, dismiss]);

  if (!open || !config.enabled) return null;

  const isExternal = /^https?:\/\//i.test(config.ctaUrl);
  const isHashLink =
    config.ctaUrl.trim().startsWith('#') || config.ctaUrl.trim().startsWith('/#');
  const showImage = Boolean(config.imageUrl && !imgFailed);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={config.title[lang] || config.title.en || 'Festival invitation'}
      onClick={dismiss}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0c0605]/80 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden border border-[var(--line-strong)] bg-[var(--bg)] text-[var(--ink)] shadow-2xl"
      >
        <div className="h-1.5 w-full bg-[var(--crimson)]" />
        {showImage && (
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#110807]">
            <img
              src={config.imageUrl}
              alt={config.title.en || 'Festival invitation'}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close popup"
              className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center bg-[#110807]/80 text-[#efe5ce] hover:text-[#d3a347] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <div className="p-6 sm:p-7 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              {(config.kicker[lang] || config.kicker.en) && (
                <p className="font-kicker text-[var(--crimson)] mb-1">
                  {config.kicker[lang] || config.kicker.en}
                </p>
              )}
              <h3 className="font-editorial font-medium text-2xl sm:text-3xl leading-tight">
                {config.title[lang] || config.title.en}
              </h3>
            </div>
            {!showImage && (
              <button
                type="button"
                onClick={dismiss}
                aria-label="Close popup"
                className="p-1 text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {(config.body[lang] || config.body.en) && (
            <p className="text-sm leading-relaxed text-[var(--mute)]">
              {config.body[lang] || config.body.en}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={dismiss}
              className="px-4 py-2 font-kicker text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
            >
              {lang === 'as' ? 'বন্ধ কৰক' : 'Close'}
            </button>
            {config.ctaUrl && (config.ctaLabel[lang] || config.ctaLabel.en) && (
              <a
                href={config.ctaUrl}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                onClick={(e) => {
                  dismiss();
                  if (isHashLink) {
                    e.preventDefault();
                    window.requestAnimationFrame(() => {
                      scrollToTarget(config.ctaUrl, { offset: -60 });
                    });
                  }
                }}
                className="inline-flex items-center gap-1.5 bg-[var(--crimson)] px-5 py-2.5 font-kicker text-[#efe5ce] hover:opacity-90 transition-opacity"
              >
                <span>{config.ctaLabel[lang] || config.ctaLabel.en}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
