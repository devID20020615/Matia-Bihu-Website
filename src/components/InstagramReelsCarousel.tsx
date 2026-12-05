import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Instagram,
  Play,
} from 'lucide-react';
import { Language, SANMILANI_CONTACT, UI_COPY } from '../data/festivalData';
import { CmsReelRecord, SiteStateData } from '../types/cms';

interface InstagramReelsCarouselProps {
  lang: Language;
  site: SiteStateData;
  reels: CmsReelRecord[];
}

export function InstagramReelsCarousel({
  lang,
  site,
  reels,
}: InstagramReelsCarouselProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [loadedFrames, setLoadedFrames] = useState<Record<string, boolean>>({});

  const igPlatform = site.socialPlatforms.find((p) => p.icon === 'instagram' && p.visible);
  const instagramUrl = igPlatform?.url || SANMILANI_CONTACT.instagramUrl;
  const reelsHandle =
    site.momentsSection.reelsHandle || igPlatform?.handle || UI_COPY.moments.reelsHandle;

  const updateScrollBounds = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    updateScrollBounds();
    const el = railRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateScrollBounds, { passive: true });
    window.addEventListener('resize', updateScrollBounds, { passive: true });
    return () => {
      el.removeEventListener('scroll', updateScrollBounds);
      window.removeEventListener('resize', updateScrollBounds);
    };
  }, [updateScrollBounds, reels.length]);

  const scrollByCard = (direction: 'prev' | 'next') => {
    const el = railRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild as HTMLElement | null;
    const distance = (firstCard ? firstCard.getBoundingClientRect().width : 326) + 20;
    el.scrollBy({
      left: direction === 'next' ? distance : -distance,
      behavior: 'smooth',
    });
  };

  if (reels.length === 0) return null;

  return (
    <div className="mb-16 min-w-0 w-full">
      {/* Carousel Header Row */}
      <div className="flex flex-wrap items-baseline justify-between gap-4 pb-3.5 mb-6 border-b border-[var(--line)]">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 min-w-0">
          <h3 className="font-editorial italic font-medium text-2xl sm:text-3xl text-[var(--ink)]">
            {site.momentsSection.reelsTitle[lang] || UI_COPY.moments.reelsTitle[lang]}
          </h3>
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-kicker text-[var(--crimson)] hover:opacity-75 transition-opacity whitespace-nowrap"
          >
            <Instagram className="w-3.5 h-3.5" />
            <span>{reelsHandle}</span>
          </a>
        </div>

        {/* Header Navigation Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => scrollByCard('prev')}
            disabled={!canScrollLeft}
            aria-label={UI_COPY.moments.scrollPrevReels[lang]}
            className="w-9 h-9 rounded-full inline-flex items-center justify-center border border-[var(--line-strong)] bg-[var(--bg)] text-[var(--ink)] transition-colors duration-150 cursor-pointer hover:border-[var(--crimson)] hover:text-[var(--crimson)] disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard('next')}
            disabled={!canScrollRight}
            aria-label={UI_COPY.moments.scrollNextReels[lang]}
            className="w-9 h-9 rounded-full inline-flex items-center justify-center border border-[var(--line-strong)] bg-[var(--bg)] text-[var(--ink)] transition-colors duration-150 cursor-pointer hover:border-[var(--crimson)] hover:text-[var(--crimson)] disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Contained Horizontal Scroll-Snap Reels Deck */}
      <div className="relative w-full min-w-0">
        {canScrollLeft && (
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute inset-y-0 left-0 w-14 z-10 bg-gradient-to-r from-[var(--bg)] via-[var(--bg)]/60 to-transparent"
          />
        )}
        {canScrollRight && (
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute inset-y-0 right-0 w-16 z-10 bg-gradient-to-l from-[var(--bg)] via-[var(--bg)]/65 to-transparent"
          />
        )}

        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scrollByCard('prev')}
            aria-label={UI_COPY.moments.scrollPrevReels[lang]}
            className="hidden md:inline-flex items-center justify-center w-11 h-11 rounded-full bg-[var(--bg)]/95 text-[var(--ink)] border border-[var(--line-strong)] shadow-xl backdrop-blur-sm absolute left-3 top-[190px] -translate-y-1/2 z-20 cursor-pointer hover:border-[var(--crimson)] hover:text-[var(--crimson)] hover:scale-105 transition-all"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {canScrollRight && (
          <button
            type="button"
            onClick={() => scrollByCard('next')}
            aria-label={UI_COPY.moments.scrollNextReels[lang]}
            className="hidden md:inline-flex items-center justify-center w-11 h-11 rounded-full bg-[var(--bg)]/95 text-[var(--ink)] border border-[var(--line-strong)] shadow-xl backdrop-blur-sm absolute right-3 top-[190px] -translate-y-1/2 z-20 cursor-pointer hover:border-[var(--crimson)] hover:text-[var(--crimson)] hover:scale-105 transition-all"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}

        <div
          ref={railRef}
          className="no-scrollbar flex gap-5 overflow-x-auto snap-x snap-mandatory pb-3 scroll-smooth"
        >
          {reels.map((reel, index) => {
            const embedUrl = reel.shortcode
              ? `https://www.instagram.com/p/${reel.shortcode}/embed/`
              : '';
            const isLoaded = Boolean(loadedFrames[reel.id]);

            return (
              <article
                key={reel.id}
                className="group snap-start shrink-0 w-[min(326px,calc(100vw-2.25rem))] rounded-2xl flex flex-col border border-[var(--line)] bg-[var(--bg)] shadow-[0_12px_28px_-16px_rgba(28,16,12,0.28)] dark:shadow-[0_12px_28px_-14px_rgba(0,0,0,0.65)] overflow-hidden transition-[border-color,transform] duration-200 hover:border-[var(--crimson)]/60 hover:-translate-y-0.5"
              >
                {/* Cropped, Scrollbar-Free Live Video Window (up to 326px × 378px) */}
                <div className="relative w-full h-[378px] bg-[#0b0605] overflow-hidden">
                  <div
                    className={`absolute inset-0 transition-opacity duration-500 ${
                      isLoaded && embedUrl ? 'opacity-0 pointer-events-none' : 'opacity-100'
                    }`}
                  >
                    {reel.fallbackImage && (
                      <img
                        src={reel.fallbackImage}
                        alt={reel.caption[lang] || reel.caption.en}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center opacity-60"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b0605]/90 via-[#0b0605]/35 to-[#0b0605]/50 flex flex-col items-center justify-center p-6 text-center text-[#efe5ce]">
                      <a
                        href={reel.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center w-12 h-12 rounded-full border border-[#d3a347]/80 bg-[#110807]/75 text-[#d3a347] mb-3 hover:bg-[var(--crimson)] hover:border-[var(--crimson)] hover:text-[#efe5ce] transition-colors"
                        aria-label={`${UI_COPY.moments.openOnInstagram[lang]} — ${reel.caption[lang]}`}
                      >
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </a>
                      <span className="font-kicker text-[10px] text-[#efe5ce]/80">
                        {UI_COPY.moments.openOnInstagram[lang]}
                      </span>
                    </div>
                  </div>

                  <div className="absolute top-3 left-3 z-10 pointer-events-none inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#8a151e]/95 text-[#efe5ce] text-[11px] font-medium tracking-wider shadow-md backdrop-blur-xs">
                    <Play className="w-2.5 h-2.5 fill-current" />
                    <span>{UI_COPY.moments.reelsBadge[lang]}</span>
                  </div>

                  {embedUrl && (
                    <iframe
                      src={embedUrl}
                      title={`Instagram Reel ${index + 1} — ${reel.caption.en}`}
                      loading="lazy"
                      scrolling="no"
                      allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                      allowFullScreen
                      onLoad={() =>
                        setLoadedFrames((prev) => ({ ...prev, [reel.id]: true }))
                      }
                      className="absolute left-1/2 -translate-x-1/2 -top-[56px] w-[326px] max-w-full h-[640px] border-0 overflow-hidden z-[5] bg-transparent"
                    />
                  )}
                </div>

                {/* Editorial Card Footer Bar */}
                <div className="px-4 py-3.5 flex items-center justify-between gap-3 bg-[var(--surface)]/55 dark:bg-[var(--surface)] border-t border-[var(--line)]">
                  <div className="min-w-0 space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-[11px] text-[var(--crimson)] font-medium tracking-wide">
                      <Instagram className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{reelsHandle}</span>
                    </div>
                    <p className="text-[13.5px] leading-snug text-[var(--ink)] line-clamp-2 min-h-[2.6em]">
                      {reel.caption[lang] || reel.caption.en}
                    </p>
                  </div>

                  <a
                    href={reel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${UI_COPY.moments.openOnInstagram[lang]}: ${reel.caption[lang]}`}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg shrink-0 border border-[var(--line)] bg-[var(--bg)] text-[var(--mute)] hover:border-[var(--crimson)] hover:text-[var(--crimson)] transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
