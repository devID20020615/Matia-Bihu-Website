import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { Language, UI_COPY, toAssameseDigits } from '../data/festivalData';
import { CmsArtistRecord, SiteStateData } from '../types/cms';
import { CulturalArchivalPlate } from './AssameseAnimations';

interface ArtistsSectionProps {
  lang: Language;
  site: SiteStateData;
  artists: CmsArtistRecord[];
  chapterNum?: string;
}

export function ArtistsSection({ lang, site, artists, chapterNum }: ArtistsSectionProps) {
  const prefersReduced = useReducedMotion();
  const [hoveredArtistId, setHoveredArtistId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const rosterRef = useRef<HTMLDivElement>(null);
  const pointerPosRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  // Always resolve the active artist directly from the current artists list by ID
  const hoveredArtist =
    hoveredArtistId !== null
      ? artists.find((a) => a.id === hoveredArtistId) ?? null
      : null;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springConfig = prefersReduced
    ? { stiffness: 1000, damping: 80, mass: 0.1 }
    : { stiffness: 460, damping: 36, mass: 0.35 };
  const springX = useSpring(rawX, springConfig);
  const springY = useSpring(rawY, springConfig);

  // Preload artist portrait images so rapid row-to-row hover switches are instant
  useEffect(() => {
    artists.forEach((artist) => {
      if (artist.image) {
        const img = new Image();
        img.decoding = 'async';
        img.src = artist.image;
      }
    });
  }, [artists]);

  // Keep the floating preview synchronized with whichever row is under the cursor during smooth scroll
  // Throttled (~90ms) so document.elementFromPoint never triggers per-frame layout/hit-test thrashing
  useEffect(() => {
    if (!hoveredArtistId) return;
    let rafId = 0;
    let settleTimer = 0;
    let lastCheckAt = 0;

    const syncUnderCursorOnScroll = () => {
      rafId = 0;
      lastCheckAt = performance.now();
      if (!pointerPosRef.current.active) {
        setHoveredArtistId(null);
        return;
      }
      const { x, y } = pointerPosRef.current;
      if (x <= 0 && y <= 0) {
        setHoveredArtistId(null);
        return;
      }
      const elUnderCursor = document.elementFromPoint(x, y);
      const rowEl = elUnderCursor?.closest('[data-artist-id]') as HTMLElement | null;
      const nextId = rowEl?.getAttribute('data-artist-id') || null;
      setHoveredArtistId((prev) => (prev !== nextId ? nextId : prev));
    };

    const onScroll = () => {
      const now = performance.now();
      if (!rafId && now - lastCheckAt >= 90) {
        rafId = window.requestAnimationFrame(syncUnderCursorOnScroll);
      }
      if (settleTimer) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        settleTimer = 0;
        if (!rafId) {
          rafId = window.requestAnimationFrame(syncUnderCursorOnScroll);
        }
      }, 110);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (settleTimer) window.clearTimeout(settleTimer);
    };
  }, [hoveredArtistId]);

  const computeClampedPos = (clientX: number, clientY: number) => {
    const cardW = Math.min(window.innerWidth * 0.22, 250);
    const cardH = cardW * (4 / 3);
    const pad = 20;

    const preferredX = clientX + 28;
    const clampedX =
      preferredX + cardW + pad > window.innerWidth
        ? Math.max(pad, clientX - cardW - 28)
        : preferredX;

    const clampedY = Math.min(
      Math.max(pad, clientY - cardH * 0.48),
      window.innerHeight - cardH - pad
    );

    return { x: clampedX, y: clampedY };
  };

  const updatePointerAndArtist = (
    clientX: number,
    clientY: number,
    artistId: string,
    wasAlreadyHovering: boolean
  ) => {
    pointerPosRef.current = { x: clientX, y: clientY, active: true };
    const pos = computeClampedPos(clientX, clientY);
    if (!wasAlreadyHovering) {
      rawX.jump(pos.x);
      rawY.jump(pos.y);
      springX.jump(pos.x);
      springY.jump(pos.y);
    } else {
      rawX.set(pos.x);
      rawY.set(pos.y);
    }
    setHoveredArtistId((prev) => (prev !== artistId ? artistId : prev));
  };

  const handleRowPointerEnter = (
    e: React.PointerEvent<HTMLDivElement>,
    artist: CmsArtistRecord
  ) => {
    if (e.pointerType === 'touch') return;
    updatePointerAndArtist(e.clientX, e.clientY, artist.id, hoveredArtistId !== null);
  };

  const handleRowPointerMove = (
    e: React.PointerEvent<HTMLDivElement>,
    artist: CmsArtistRecord
  ) => {
    if (e.pointerType === 'touch') return;
    updatePointerAndArtist(e.clientX, e.clientY, artist.id, hoveredArtistId !== null);
  };

  const clearHover = () => {
    pointerPosRef.current.active = false;
    setHoveredArtistId(null);
  };

  const formatIdx = (i: number) => {
    const raw = String(i + 1).padStart(2, '0');
    return lang === 'as' ? toAssameseDigits(raw) : raw;
  };

  const showFloatingPreview =
    hoveredArtist !== null && expandedId !== hoveredArtist.id;

  return (
    <section
      id="artists"
      className="max-w-[1440px] mx-auto px-[4vw] py-[clamp(72px,9vw,140px)] border-t border-[var(--line)] grid grid-cols-1 lg:grid-cols-[1fr_4fr] gap-10 lg:gap-[3vw]"
    >
      {/* Chapter Rail */}
      <div className="lg:sticky lg:top-24 self-start text-[var(--mute)] transform-gpu">
        <span className="block font-editorial italic font-medium text-[42px] leading-none text-[var(--crimson)] mb-2">
          {chapterNum || UI_COPY.artists.chapterNum[lang]}
        </span>
        <span className="font-kicker block">
          {site.artistsSection.chapterLabel[lang] || UI_COPY.artists.chapterLabel[lang]}
        </span>
        <p className="mt-4 text-xs text-[var(--mute)] max-w-[20ch] leading-relaxed">
          {site.artistsSection.hint[lang] || UI_COPY.artists.hint[lang]}
        </p>
      </div>

      {/* Roster Column */}
      <div>
        <motion.h2
          initial={prefersReduced ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="font-editorial font-medium text-[clamp(38px,5.8vw,90px)] leading-[0.98] tracking-[-0.01em] mb-12 headline-balance"
        >
          {(site.artistsSection.headingPrefix[lang] || UI_COPY.artists.headingPrefix[lang]).trimEnd()}{' '}
          <em className="italic text-[var(--crimson)]">
            {(site.artistsSection.headingItalic[lang] || UI_COPY.artists.headingItalic[lang]).trimStart()}
          </em>
        </motion.h2>

        <div
          ref={rosterRef}
          className="border-t border-[var(--line-strong)] min-h-[320px]"
          onPointerLeave={clearHover}
          onMouseLeave={clearHover}
        >
          {artists.map((artist, idx) => {
            const isExpanded = expandedId === artist.id;
            const isHovered = hoveredArtistId === artist.id;
            const imgBroken = !artist.image || failedImages[artist.id];

            return (
              <div
                key={artist.id}
                data-artist-id={artist.id}
                className="border-b border-[var(--line)]"
                onPointerEnter={(e) => handleRowPointerEnter(e, artist)}
                onPointerMove={(e) => handleRowPointerMove(e, artist)}
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : artist.id)}
                  aria-expanded={isExpanded}
                  className="group w-full text-left py-4 md:py-5 grid grid-cols-[28px_1fr_auto] sm:grid-cols-[42px_1fr_auto] md:grid-cols-[58px_1fr_auto] items-baseline gap-2.5 sm:gap-4 cursor-pointer focus-visible:outline-offset-[-2px]"
                >
                  <span className="font-editorial italic font-medium text-base md:text-lg text-[var(--crimson)] tabular-nums">
                    {formatIdx(idx)}
                  </span>

                  <span className="min-w-0">
                    <span
                      className={`block font-editorial font-medium text-[clamp(22px,3.6vw,54px)] leading-[1.08] transition-transform duration-300 ease-out break-words ${
                        isHovered
                          ? 'translate-x-2 sm:translate-x-3 italic text-[var(--crimson)]'
                          : 'group-hover:translate-x-2 sm:group-hover:translate-x-3 group-hover:italic group-hover:text-[var(--crimson)]'
                      }`}
                    >
                      {artist.name[lang] || artist.name.en}
                    </span>
                    <span className="sm:hidden block font-kicker text-[10px] text-[var(--mute)] mt-1 truncate">
                      {artist.role[lang] || artist.role.en}
                    </span>
                  </span>

                  <span className="inline-flex items-center gap-3 font-kicker text-[var(--mute)] shrink-0">
                    <span className="hidden sm:inline max-w-[24ch] truncate text-right">
                      {artist.role[lang] || artist.role.en}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180 text-[var(--crimson)]' : ''
                      }`}
                    />
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="pb-6 pt-2 pl-0 sm:pl-[42px] md:pl-[58px] grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-5 sm:gap-6 items-start">
                        <div className="aspect-[3/4] w-36 sm:w-full overflow-hidden border border-[var(--line)] bg-[var(--surface)]">
                          {!imgBroken ? (
                            <img
                              src={artist.image}
                              alt={`${artist.name.en} at Matia Rongali Bihu`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedImages((prev) => ({
                                  ...prev,
                                  [artist.id]: true,
                                }))
                              }
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <CulturalArchivalPlate
                              motif={artist.motif}
                              tone={artist.tone}
                              title={artist.name[lang]}
                              subtitle={artist.role[lang]}
                            />
                          )}
                        </div>

                        <div className="space-y-2 max-w-xl">
                          <p className="font-kicker text-[var(--crimson)]">
                            {artist.role[lang] || artist.role.en}
                          </p>
                          <p className="text-[var(--ink)]/85 leading-relaxed">
                            {artist.highlight[lang] || artist.highlight.en}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}

          {/* Closing Editorial Tribute Line: "And Many More…" */}
          <div
            onPointerEnter={clearHover}
            onMouseEnter={clearHover}
            className="py-7 md:py-9 pl-0 sm:pl-[42px] md:pl-[58px] flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 border-b border-[var(--line-strong)]"
          >
            <p className="font-editorial italic font-medium text-[clamp(24px,3.2vw,46px)] leading-tight text-[var(--crimson)]">
              {site.artistsSection.andManyMore[lang] || UI_COPY.artists.andManyMore[lang]}
            </p>
            <p className="text-sm text-[var(--mute)] max-w-md sm:text-right leading-relaxed">
              {site.artistsSection.andManyMoreNote[lang] || UI_COPY.artists.andManyMoreNote[lang]}
            </p>
          </div>
        </div>
      </div>

      {/* Floating Cursor-Synced Portrait Card (instant keyed content swap without mode="wait" deadlock) */}
      <motion.div
        style={{
          x: springX,
          y: springY,
          width: 'min(22vw, 250px)',
        }}
        className="fixed left-0 top-0 z-40 pointer-events-none transform-gpu will-change-transform"
      >
        <AnimatePresence>
          {showFloatingPreview && hoveredArtist && (
            <motion.div
              key="floating-artist-preview-card"
              initial={{ opacity: 0, scale: 0.93 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="relative aspect-[3/4] w-full overflow-hidden border border-[var(--line-strong)] bg-[var(--surface)] shadow-2xl"
            >
              <div key={hoveredArtist.id} className="w-full h-full">
                {hoveredArtist.image && !failedImages[hoveredArtist.id] ? (
                  <img
                    key={hoveredArtist.image}
                    src={hoveredArtist.image}
                    alt=""
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [hoveredArtist.id]: true,
                      }))
                    }
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <CulturalArchivalPlate
                    motif={hoveredArtist.motif}
                    tone={hoveredArtist.tone}
                    title={hoveredArtist.name[lang]}
                    subtitle={hoveredArtist.role[lang]}
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#110807]/90 via-[#110807]/45 to-transparent p-3.5 text-[#efe5ce]">
                  <p className="font-editorial text-lg leading-tight text-[#efe5ce]">
                    {hoveredArtist.name[lang] || hoveredArtist.name.en}
                  </p>
                  <p className="font-kicker text-[10px] text-[#d3a347] mt-0.5">
                    {hoveredArtist.role[lang] || hoveredArtist.role.en}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
