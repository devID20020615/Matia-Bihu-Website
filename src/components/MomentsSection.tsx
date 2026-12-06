import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Language, UI_COPY, toAssameseDigits } from '../data/festivalData';
import { CmsMomentRecord, CmsReelRecord, SiteStateData } from '../types/cms';
import { CulturalArchivalPlate } from './AssameseAnimations';
import { InstagramReelsCarousel } from './InstagramReelsCarousel';

interface MomentsSectionProps {
  lang: Language;
  site: SiteStateData;
  moments: CmsMomentRecord[];
  reels: CmsReelRecord[];
  showReels?: boolean;
  showMoments?: boolean;
  chapterNum?: string;
}

export function MomentsSection({
  lang,
  site,
  moments,
  reels,
  showReels = true,
  showMoments = true,
  chapterNum,
}: MomentsSectionProps) {
  const prefersReduced = useReducedMotion();
  const [activeYear, setActiveYear] = useState<'All' | number>('All');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const years = useMemo(() => {
    const unique = Array.from(new Set(moments.map((m) => m.year))).sort((a, b) => b - a);
    return ['All' as const, ...unique];
  }, [moments]);

  const filteredMoments = useMemo(() => {
    if (activeYear === 'All') return moments;
    return moments.filter((m) => m.year === activeYear);
  }, [activeYear, moments]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIdx(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev + 1) % filteredMoments.length
        );
      } else if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredMoments.length) % filteredMoments.length
        );
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxIdx, filteredMoments.length]);

  const fmtNum = (n: string | number) =>
    lang === 'as' ? toAssameseDigits(n) : String(n);

  const activeMoment =
    lightboxIdx !== null ? filteredMoments[lightboxIdx] ?? null : null;

  if (!showReels && !showMoments) return null;

  return (
    <section
      id="moments"
      className="max-w-[1440px] mx-auto px-[4vw] py-[clamp(72px,9vw,140px)] border-t border-[var(--line)] grid grid-cols-1 lg:grid-cols-[1fr_4fr] gap-10 lg:gap-[3vw]"
    >
      {/* Chapter Rail */}
      <div className="lg:sticky lg:top-24 self-start text-[var(--mute)] transform-gpu">
        <span className="block font-editorial italic font-medium text-[42px] leading-none text-[var(--crimson)] mb-2">
          {chapterNum || UI_COPY.moments.chapterNum[lang]}
        </span>
        <span className="font-kicker block">
          {site.momentsSection.chapterLabel[lang] || UI_COPY.moments.chapterLabel[lang]}
        </span>
        {showMoments && (
          <p className="mt-3 font-kicker tabular-nums opacity-80">
            {fmtNum(filteredMoments.length)} {UI_COPY.moments.framesWord[lang]}
          </p>
        )}
      </div>

      {/* Gallery Column — min-w-0 prevents horizontal Reels carousel from blowing out grid bounds */}
      <div className="min-w-0 w-full">
        <motion.h2
          initial={prefersReduced ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="font-editorial font-medium text-[clamp(38px,5.8vw,90px)] leading-[0.98] tracking-[-0.01em] mb-8 headline-balance"
        >
          {(site.momentsSection.headingPrefix[lang] || UI_COPY.moments.headingPrefix[lang]).trimEnd()}{' '}
          <em className="italic text-[var(--crimson)]">
            {(site.momentsSection.headingItalic[lang] || UI_COPY.moments.headingItalic[lang]).trimStart()}
          </em>
        </motion.h2>

        {/* Live Instagram Reels Carousel */}
        {showReels && <InstagramReelsCarousel lang={lang} site={site} reels={reels} />}

        {/* Photographic Archive */}
        {showMoments && (
          <>
            <div className="mb-4">
              <h3 className="font-editorial italic font-medium text-2xl sm:text-3xl text-[var(--ink)]">
                {site.momentsSection.stillsHeading[lang] || UI_COPY.moments.stillsHeading[lang]}
              </h3>
            </div>

            <div
              role="tablist"
              aria-label="Filter archive by year"
              className="flex flex-wrap items-center gap-x-7 gap-y-2 mb-12 border-b border-[var(--line)] pb-3"
            >
              {years.map((yr) => {
                const isSelected = activeYear === yr;
                return (
                  <button
                    key={String(yr)}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setActiveYear(yr);
                      setLightboxIdx(null);
                    }}
                    className={`relative pb-1.5 font-editorial italic font-medium text-2xl whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200 tabular-nums ${
                      isSelected
                        ? 'text-[var(--ink)]'
                        : 'text-[var(--mute)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {yr === 'All' ? UI_COPY.moments.allFilter[lang] : fmtNum(yr)}
                    {isSelected && (
                      <motion.span
                        layoutId="archive-year-underline"
                        className="absolute left-0 right-0 -bottom-[13px] h-[2px] bg-[var(--crimson)]"
                        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-y-12 md:gap-x-7 items-start min-h-[360px]">
              {filteredMoments.map((moment, idx) => {
                const showPlate = !moment.image || failedImages[moment.id];

                return (
                  <motion.figure
                    key={moment.id}
                    initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className={`col-span-1 ${
                      activeYear === 'All' ? moment.layoutSpan : 'md:col-span-6'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxIdx(idx)}
                      className="group block w-full text-left cursor-zoom-in"
                    >
                      <div
                        style={{ aspectRatio: moment.aspectRatio || '4 / 3' }}
                        className="relative w-full overflow-hidden border border-[var(--line)] bg-[var(--surface)]"
                      >
                        {!showPlate ? (
                          <img
                            src={moment.image}
                            alt={moment.caption.en}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({
                                ...prev,
                                [moment.id]: true,
                              }))
                            }
                            className="w-full h-full object-cover object-center saturate-[0.78] transition-[filter,transform] duration-500 ease-out group-hover:saturate-100 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <CulturalArchivalPlate
                            motif={moment.motif ?? 'xorai'}
                            tone={moment.tone}
                            title={moment.location[lang] || moment.location.en}
                            subtitle={fmtNum(moment.year)}
                            className="transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                          />
                        )}
                      </div>

                      <figcaption className="mt-3 flex items-baseline justify-between gap-4">
                        <span className="font-kicker text-[var(--mute)] group-hover:text-[var(--ink)] transition-colors">
                          {UI_COPY.moments.framePrefix[lang]} {fmtNum(moment.frameNo)} —{' '}
                          {moment.caption[lang] || moment.caption.en}
                        </span>
                        <span className="font-kicker text-[var(--crimson)] tabular-nums shrink-0">
                          {fmtNum(moment.year)}
                        </span>
                      </figcaption>
                    </button>
                  </motion.figure>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Filter-Aware Accessible Lightbox Modal */}
      <AnimatePresence>
        {activeMoment && lightboxIdx !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={activeMoment.caption[lang]}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-50 bg-[#0c0605]/95 backdrop-blur-md text-[#efe5ce] flex flex-col items-center justify-center p-5 md:p-10"
          >
            <div className="absolute top-0 inset-x-0 px-[4vw] py-5 flex items-center justify-between">
              <span className="font-kicker text-[#efe5ce]/70 tabular-nums">
                {fmtNum(lightboxIdx + 1)} / {fmtNum(filteredMoments.length)} ·{' '}
                {activeMoment.location[lang] || activeMoment.location.en}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                className="inline-flex items-center gap-2 font-kicker text-[#efe5ce] hover:text-[#d3a347] cursor-pointer py-2 px-3"
                aria-label={UI_COPY.moments.closeLightbox[lang]}
              >
                <span>{UI_COPY.moments.closeLightbox[lang]}</span>
                <X className="w-4 h-4" />
              </button>
            </div>

            {filteredMoments.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIdx(
                      (lightboxIdx - 1 + filteredMoments.length) %
                        filteredMoments.length
                    );
                  }}
                  aria-label={UI_COPY.moments.previousPhoto[lang]}
                  className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 w-11 h-11 inline-flex items-center justify-center border border-[#efe5ce]/25 bg-[#110807]/70 hover:border-[#d3a347] hover:text-[#d3a347] transition-colors cursor-pointer z-10"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIdx((lightboxIdx + 1) % filteredMoments.length);
                  }}
                  aria-label={UI_COPY.moments.nextPhoto[lang]}
                  className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 w-11 h-11 inline-flex items-center justify-center border border-[#efe5ce]/25 bg-[#110807]/70 hover:border-[#d3a347] hover:text-[#d3a347] transition-colors cursor-pointer z-10"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <motion.div
              key={activeMoment.id}
              initial={prefersReduced ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl flex flex-col items-center"
            >
              <div className="w-full max-h-[72svh] aspect-[16/10] overflow-hidden border border-[#efe5ce]/20 bg-[#1a0e0b]">
                {activeMoment.image && !failedImages[activeMoment.id] ? (
                  <img
                    src={activeMoment.image}
                    alt={activeMoment.caption[lang]}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain bg-[#110807]"
                  />
                ) : (
                  <CulturalArchivalPlate
                    motif={activeMoment.motif ?? 'xorai'}
                    tone={activeMoment.tone}
                    title={activeMoment.caption[lang]}
                    subtitle={`${activeMoment.location[lang]} · ${fmtNum(
                      activeMoment.year
                    )}`}
                  />
                )}
              </div>

              <div className="w-full mt-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 text-left">
                <p className="font-editorial text-xl md:text-2xl text-[#efe5ce]">
                  {UI_COPY.moments.framePrefix[lang]} {fmtNum(activeMoment.frameNo)} —{' '}
                  {activeMoment.caption[lang] || activeMoment.caption.en}
                </p>
                <span className="font-kicker text-[#d3a347] tabular-nums shrink-0">
                  {fmtNum(activeMoment.year)}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
