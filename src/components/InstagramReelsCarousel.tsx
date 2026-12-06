import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Instagram,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  Language,
  SANMILANI_CONTACT,
  UI_COPY,
  toAssameseDigits,
} from '../data/festivalData';
import { CmsReelRecord, SiteStateData } from '../types/cms';

interface InstagramReelsCarouselProps {
  lang: Language;
  site: SiteStateData;
  reels: CmsReelRecord[];
}

const CONTROLS_HIDE_DELAY_MS = 2500;

const BUNDLED_REEL_SHORTCODES = new Set([
  'C6ImeXdyb7_',
  'C6IwWMGy2uL',
  'C6JHLttJK3A',
  'Crp3M_-JZiJ',
  'DXg8cjTgZH6',
]);

function isDirectVideoFile(url?: string): boolean {
  if (!url) return false;
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url.trim()) || url.trim().startsWith('data:video/');
}

function resolveReelMedia(reel: CmsReelRecord): {
  videoSrc: string;
  posterSrc: string;
  embedUrl: string;
} {
  const sc = (reel.shortcode || '').trim();
  const hasBundled = sc && BUNDLED_REEL_SHORTCODES.has(sc);

  const customVideo = isDirectVideoFile(reel.videoUrl)
    ? reel.videoUrl!.trim()
    : isDirectVideoFile(reel.url)
    ? reel.url.trim()
    : '';

  const videoSrc = customVideo || (hasBundled ? `/assets/reels/${sc}.mp4` : '');
  const posterSrc = hasBundled ? `/assets/reels/${sc}.webp` : '';
  const embedUrl = !videoSrc && sc ? `https://www.instagram.com/p/${sc}/embed/` : '';

  return { videoSrc, posterSrc, embedUrl };
}

export function InstagramReelsCarousel({
  lang,
  site,
  reels,
}: InstagramReelsCarouselProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const sectionRef = useRef<HTMLDivElement>(null);
  const controlsTimerRef = useRef<number | null>(null);
  const lastWakeTimeRef = useRef<number>(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [focusedIdx, setFocusedIdx] = useState<number>(() =>
    Math.max(0, Math.floor((reels.length - 1) / 2))
  );
  const [isNearViewport, setIsNearViewport] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [hoveredControlsVisible, setHoveredControlsVisible] = useState<boolean>(true);
  const [playingStates, setPlayingStates] = useState<Record<string, boolean>>({});

  const igPlatform = site.socialPlatforms.find((p) => p.icon === 'instagram' && p.visible);
  const instagramUrl = igPlatform?.url || SANMILANI_CONTACT.instagramUrl;
  const reelsHandle =
    site.momentsSection.reelsHandle || igPlatform?.handle || UI_COPY.moments.reelsHandle;

  const scheduleHoveredControlsHide = useCallback(() => {
    if (controlsTimerRef.current !== null) {
      window.clearTimeout(controlsTimerRef.current);
    }
    controlsTimerRef.current = window.setTimeout(() => {
      setHoveredControlsVisible(false);
      controlsTimerRef.current = null;
    }, CONTROLS_HIDE_DELAY_MS);
  }, []);

  // Throttled wake handler so mouse movements over the hovered card never cause 120Hz React re-renders
  const wakeHoveredControls = useCallback(
    (force = false) => {
      const now = performance.now();
      if (!force && now - lastWakeTimeRef.current < 160) {
        return;
      }
      lastWakeTimeRef.current = now;
      setHoveredControlsVisible((prev) => (prev ? prev : true));
      scheduleHoveredControlsHide();
    },
    [scheduleHoveredControlsHide]
  );

  useEffect(() => {
    return () => {
      if (controlsTimerRef.current !== null) {
        window.clearTimeout(controlsTimerRef.current);
      }
    };
  }, []);

  // Detect when the Reels section approaches the viewport so videos preload only when nearby
  useEffect(() => {
    if (isNearViewport) return;
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsNearViewport(true);
          io.disconnect();
        }
      },
      { rootMargin: '450px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [isNearViewport]);

  useEffect(() => {
    const onResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Keep focusedIdx in bounds whenever reels array changes
  useEffect(() => {
    if (reels.length === 0) return;
    setFocusedIdx((prev) =>
      prev >= reels.length ? Math.max(0, Math.floor((reels.length - 1) / 2)) : prev
    );
  }, [reels.length]);

  const stopAllVideosExcept = useCallback((activeId: string | null) => {
    Object.entries(videoRefs.current).forEach(([id, el]) => {
      if (el && id !== activeId && !el.paused) {
        el.pause();
      }
    });
  }, []);

  const playReelVideo = useCallback(
    (reelId: string) => {
      stopAllVideosExcept(reelId);
      const videoEl = videoRefs.current[reelId];
      if (!videoEl) return;
      videoEl.muted = isMuted;
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // If unmuted autoplay was blocked by browser policy, fall back to muted autoplay immediately
          videoEl.muted = true;
          setIsMuted(true);
          void videoEl.play().catch(() => {});
        });
      }
    },
    [isMuted, stopAllVideosExcept]
  );

  const handleCardMouseEnter = (idx: number, reel: CmsReelRecord) => {
    if (isMobile) return;
    setHoveredIdx(idx);
    setFocusedIdx(idx);
    wakeHoveredControls(true);
    playReelVideo(reel.id);
  };

  const handleDeckMouseLeave = () => {
    if (isMobile) return;
    setHoveredIdx(null);
    stopAllVideosExcept(null);
    if (controlsTimerRef.current !== null) {
      window.clearTimeout(controlsTimerRef.current);
      controlsTimerRef.current = null;
    }
    setHoveredControlsVisible(true);
  };

  const handleCycleCard = (dir: -1 | 1) => {
    if (reels.length <= 1) return;
    const current = hoveredIdx !== null ? hoveredIdx : focusedIdx;
    const next = (current + dir + reels.length) % reels.length;
    setFocusedIdx(next);
    if (!isMobile) {
      setHoveredIdx(next);
    }
    wakeHoveredControls(true);
    const nextReel = reels[next];
    if (nextReel) {
      playReelVideo(nextReel.id);
    }
  };

  const toggleMute = (e: React.MouseEvent, reelId: string) => {
    e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    const v = videoRefs.current[reelId];
    if (v) {
      v.muted = nextMuted;
      if (v.paused) {
        void v.play().catch(() => {});
      }
    }
    wakeHoveredControls(true);
  };

  const fmtIdx = (n: number) => {
    const raw = String(n + 1).padStart(2, '0');
    return lang === 'as' ? toAssameseDigits(raw) : raw;
  };

  // Active index driving the fan spread (hover takes priority on desktop; focusedIdx drives mobile/keyboard)
  const activeIdx = isMobile ? focusedIdx : hoveredIdx;
  const centerIdx = (reels.length - 1) / 2;

  // Precompute fan transform geometry for each card in the deck
  const cardTransforms = useMemo(() => {
    const count = reels.length;
    if (count === 0) return [];

    const baseStepX = isMobile
      ? count > 5
        ? 44
        : 54
      : count > 6
      ? 112
      : count > 5
      ? 128
      : 148;

    const baseAngleStep = isMobile ? 5.5 : count > 5 ? 5.2 : 6.4;
    const arcDropFactor = isMobile ? 9 : 13;

    return reels.map((_, idx) => {
      const rel = isMobile ? idx - focusedIdx : idx - centerIdx;
      const absRel = Math.abs(rel);

      let x = rel * baseStepX;
      let y = Math.pow(absRel, 1.55) * arcDropFactor;
      let rotate = rel * baseAngleStep;
      let scale = isMobile
        ? idx === focusedIdx
          ? 1.04
          : Math.max(0.84, 0.96 - absRel * 0.04)
        : 1;

      if (activeIdx !== null) {
        if (idx === activeIdx) {
          y = isMobile ? -10 : -26;
          scale = isMobile ? 1.05 : 1.08;
          rotate = rotate * 0.25;
        } else if (!isMobile) {
          const distFromHovered = idx - activeIdx;
          const direction = distFromHovered < 0 ? -1 : 1;
          const repulsion =
            Math.abs(distFromHovered) === 1
              ? 56
              : Math.abs(distFromHovered) === 2
              ? 38
              : 24;
          x += direction * repulsion;
          y += 6;
          rotate += direction * 1.8;
          scale = 0.965;
        } else {
          const direction = idx < activeIdx ? -1 : 1;
          x += direction * 18;
        }
      }

      let zIndex = Math.max(1, 10 - Math.round(absRel * 2));
      if (activeIdx !== null) {
        if (idx === activeIdx) {
          zIndex = 20;
        } else {
          zIndex = Math.max(1, 15 - Math.abs(idx - activeIdx) * 2);
        }
      }

      return { x, y, rotate, scale, zIndex };
    });
  }, [reels, isMobile, focusedIdx, centerIdx, activeIdx]);

  if (reels.length === 0) return null;

  return (
    <div ref={sectionRef} className="relative z-0 isolate mb-20 min-w-0 w-full">
      {/* Editorial Header Row */}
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

        {/* Interactive Fan Controls & Counter */}
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-kicker text-[var(--mute)] tabular-nums">
            {fmtIdx(hoveredIdx ?? focusedIdx)} /{' '}
            {lang === 'as'
              ? toAssameseDigits(String(reels.length).padStart(2, '0'))
              : String(reels.length).padStart(2, '0')}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleCycleCard(-1)}
              disabled={reels.length <= 1}
              aria-label={UI_COPY.moments.scrollPrevReels[lang]}
              className="w-9 h-9 rounded-full inline-flex items-center justify-center border border-[var(--line-strong)] bg-[var(--bg)] text-[var(--ink)] transition-colors duration-150 cursor-pointer hover:border-[var(--crimson)] hover:text-[var(--crimson)] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleCycleCard(1)}
              disabled={reels.length <= 1}
              aria-label={UI_COPY.moments.scrollNextReels[lang]}
              className="w-9 h-9 rounded-full inline-flex items-center justify-center border border-[var(--line-strong)] bg-[var(--bg)] text-[var(--ink)] transition-colors duration-150 cursor-pointer hover:border-[var(--crimson)] hover:text-[var(--crimson)] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Fanned Arc Stage */}
      <div
        onMouseLeave={handleDeckMouseLeave}
        onTouchStart={(e) => {
          if (e.touches.length === 1) {
            touchStartRef.current = {
              x: e.touches[0].clientX,
              y: e.touches[0].clientY,
            };
          }
        }}
        onTouchEnd={(e) => {
          if (!touchStartRef.current || e.changedTouches.length === 0) return;
          const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
          const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
          touchStartRef.current = null;
          if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
            handleCycleCard(dx < 0 ? 1 : -1);
          }
        }}
        className="relative z-0 isolate w-full h-[430px] sm:h-[490px] md:h-[540px] flex items-center justify-center overflow-x-clip sm:overflow-visible select-none py-6"
      >
        {reels.map((reel, index) => {
          const tf = cardTransforms[index] || {
            x: 0,
            y: 0,
            rotate: 0,
            scale: 1,
            zIndex: 10,
          };
          const isFocused = (isMobile ? focusedIdx : hoveredIdx) === index;
          const { videoSrc, posterSrc, embedUrl } = resolveReelMedia(reel);
          const isPlaying = Boolean(playingStates[reel.id]) && isFocused;

          // Controls auto-hide ONLY on the hovered/focused reel after 2.5s; non-hovered cards keep steady controls
          const showControlsOnThisCard = isFocused ? hoveredControlsVisible : true;

          return (
            <motion.article
              key={reel.id}
              onMouseEnter={() => handleCardMouseEnter(index, reel)}
              onMouseMove={isFocused ? () => wakeHoveredControls(false) : undefined}
              onClick={() => {
                wakeHoveredControls(true);
                if (isMobile && focusedIdx !== index) {
                  setFocusedIdx(index);
                  playReelVideo(reel.id);
                  return;
                }
                if (videoSrc) {
                  const v = videoRefs.current[reel.id];
                  if (v) {
                    if (v.paused) {
                      playReelVideo(reel.id);
                    } else {
                      v.pause();
                    }
                  }
                } else if (reel.url) {
                  window.open(reel.url, '_blank', 'noopener,noreferrer');
                }
              }}
              initial={false}
              animate={{
                x: tf.x,
                y: tf.y,
                rotate: prefersReduced ? 0 : tf.rotate,
                scale: prefersReduced ? 1 : tf.scale,
              }}
              transition={{
                type: 'spring',
                stiffness: 330,
                damping: 28,
                mass: 0.65,
              }}
              style={{
                zIndex: tf.zIndex,
                transformOrigin: '50% 88%',
              }}
              className={`group absolute w-[228px] h-[348px] sm:w-[264px] sm:h-[396px] md:w-[292px] md:h-[436px] rounded-[28px] overflow-hidden bg-[#110807] cursor-pointer will-change-transform transition-shadow duration-300 ${
                isFocused
                  ? 'ring-2 ring-[#d3a347]/85 shadow-[0_32px_64px_-12px_rgba(17,8,7,0.72)] dark:shadow-[0_32px_68px_-10px_rgba(0,0,0,0.88)]'
                  : 'ring-1 ring-white/18 shadow-[0_20px_42px_-14px_rgba(17,8,7,0.52)] dark:shadow-[0_20px_44px_-12px_rgba(0,0,0,0.75)]'
              }`}
            >
              {/* Full-Bleed Real Reel Frame & Instant Hover Autoplay Video Layer */}
              <div className="absolute inset-0 overflow-hidden bg-[#110807]">
                {videoSrc ? (
                  <>
                    {posterSrc && (
                      <img
                        src={posterSrc}
                        alt={reel.caption[lang] || reel.caption.en}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
                      />
                    )}
                    <video
                      ref={(el) => {
                        videoRefs.current[reel.id] = el;
                      }}
                      src={isNearViewport ? videoSrc : undefined}
                      poster={posterSrc || undefined}
                      muted={isMuted}
                      loop
                      playsInline
                      preload={isNearViewport ? 'metadata' : 'none'}
                      onPlay={() =>
                        setPlayingStates((prev) =>
                          prev[reel.id] ? prev : { ...prev, [reel.id]: true }
                        )
                      }
                      onPause={() =>
                        setPlayingStates((prev) =>
                          !prev[reel.id] ? prev : { ...prev, [reel.id]: false }
                        )
                      }
                      className={`relative z-10 w-full h-full object-cover object-center transition-opacity duration-200 ${
                        isPlaying ? 'opacity-100' : 'opacity-95'
                      }`}
                    />
                  </>
                ) : embedUrl && isFocused ? (
                  <iframe
                    src={embedUrl}
                    title={`Instagram Reel ${index + 1} — ${reel.caption.en}`}
                    loading="lazy"
                    scrolling="no"
                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                    allowFullScreen
                    style={{
                      width: '326px',
                      height: '540px',
                      left: '50%',
                      top: '50%',
                      marginLeft: '-163px',
                      marginTop: '-250px',
                      transformOrigin: '163px 250px',
                    }}
                    className="absolute max-w-none border-0 overflow-hidden bg-transparent scale-[1.12] sm:scale-[1.26] md:scale-[1.38]"
                  />
                ) : null}
              </div>

              {/* Minimal Top Card Controls — Auto-Hides After 2.5s ONLY on the Hovered Reel */}
              <div
                className={`absolute top-3.5 inset-x-3.5 z-30 flex items-center justify-between gap-2 pointer-events-none transition-opacity duration-300 ${
                  showControlsOnThisCard ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#110807]/75 backdrop-blur-md border border-white/15 font-kicker text-[10px] text-[#efe5ce] tabular-nums">
                  <Play className="w-2.5 h-2.5 fill-[#d3a347] text-[#d3a347]" />
                  <span>{fmtIdx(index)}</span>
                </span>

                <div
                  className={`flex items-center gap-1.5 ${
                    showControlsOnThisCard ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                >
                  {isFocused && videoSrc && (
                    <button
                      type="button"
                      onClick={(e) => toggleMute(e, reel.id)}
                      aria-label={isMuted ? 'Unmute Reel audio' : 'Mute Reel audio'}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#110807]/75 backdrop-blur-md border border-white/15 text-[#efe5ce] hover:border-[#d3a347] hover:text-[#d3a347] transition-colors cursor-pointer"
                    >
                      {isMuted ? (
                        <VolumeX className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-[#d3a347]" />
                      )}
                    </button>
                  )}

                  <a
                    href={reel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`${UI_COPY.moments.openOnInstagram[lang]}: ${reel.caption[lang] || reel.caption.en}`}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#110807]/75 backdrop-blur-md border border-white/15 text-[#efe5ce] hover:border-[#d3a347] hover:text-[#d3a347] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Subtle Active Reel Dot Indicator Strip */}
      <div className="mt-2 flex flex-col items-center justify-center gap-2.5 text-center">
        <div className="flex items-center justify-center gap-2">
          {reels.map((reel, idx) => {
            const isCurrent = (hoveredIdx ?? focusedIdx) === idx;
            return (
              <button
                key={reel.id}
                type="button"
                onClick={() => {
                  setFocusedIdx(idx);
                  if (!isMobile) setHoveredIdx(idx);
                  wakeHoveredControls(true);
                  playReelVideo(reel.id);
                }}
                aria-label={`Focus Reel ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  isCurrent
                    ? 'w-7 bg-[var(--crimson)]'
                    : 'w-1.5 bg-[var(--ink)]/25 hover:bg-[var(--ink)]/50'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
