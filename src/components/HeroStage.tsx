import { memo, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Language, UI_COPY, toAssameseDigits } from '../data/festivalData';
import { CmsArtistRecord, SiteStateData } from '../types/cms';
import { KopouPetalsCanvas } from './AssameseAnimations';

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  arrived: boolean;
}

function getCountdown(targetIso: string): CountdownParts {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, arrived: true };
  }
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1_000);
  return { days, hours, minutes, seconds, arrived: false };
}

function AnimatedCountdownUnit({
  value,
  unit,
  reducedMotion,
}: {
  value: string;
  unit: string;
  reducedMotion: boolean;
}) {
  return (
    <span className="inline-flex items-baseline">
      <span className="relative inline-flex overflow-hidden align-baseline">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={reducedMotion ? false : { y: 11, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { y: -11, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="inline-block tabular-nums"
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </span>
      <span>{unit}</span>
    </span>
  );
}

// Isolated 1Hz countdown component so ticking seconds never re-render the full HeroStage during scroll
const HeroCountdown = memo(function HeroCountdown({
  countdownIso,
  countdownLabel,
  lang,
  prefersReduced,
}: {
  countdownIso: string;
  countdownLabel: string;
  lang: Language;
  prefersReduced: boolean;
}) {
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    getCountdown(countdownIso)
  );

  useEffect(() => {
    setCountdown(getCountdown(countdownIso));
    const id = window.setInterval(() => {
      setCountdown(getCountdown(countdownIso));
    }, 1_000);
    return () => window.clearInterval(id);
  }, [countdownIso]);

  const fmt = (n: number, pad = false) => {
    const raw = pad ? String(n).padStart(2, '0') : String(n);
    return lang === 'as' ? toAssameseDigits(raw) : raw;
  };

  return (
    <p className="font-kicker tabular-nums text-[#efe5ce]/80">
      {countdown.arrived ? (
        <span className="text-[#d3a347]">{UI_COPY.hero.celebrating[lang]}</span>
      ) : (
        <span className="inline-flex flex-wrap items-baseline justify-end gap-x-1.5">
          <span>{countdownLabel}</span>
          <span aria-hidden="true">·</span>
          <strong className="inline-flex items-baseline gap-x-1.5 text-[#d3a347] font-semibold">
            <AnimatedCountdownUnit
              value={fmt(countdown.days, false)}
              unit={UI_COPY.hero.daysUnit[lang]}
              reducedMotion={prefersReduced}
            />
            <AnimatedCountdownUnit
              value={fmt(countdown.hours, true)}
              unit={UI_COPY.hero.hoursUnit[lang]}
              reducedMotion={prefersReduced}
            />
            <AnimatedCountdownUnit
              value={fmt(countdown.minutes, true)}
              unit={UI_COPY.hero.minsUnit[lang]}
              reducedMotion={prefersReduced}
            />
            <AnimatedCountdownUnit
              value={fmt(countdown.seconds, true)}
              unit={UI_COPY.hero.secsUnit[lang]}
              reducedMotion={prefersReduced}
            />
          </strong>
          <span>{UI_COPY.hero.toGo[lang]}</span>
        </span>
      )}
    </p>
  );
});

interface HeroStageProps {
  lang: Language;
  site: SiteStateData;
  artists: CmsArtistRecord[];
  heroImageReady?: boolean;
}

export function HeroStage({ lang, site, artists, heroImageReady = true }: HeroStageProps) {
  const rawMaskId = useId();
  const maskId = `bihu-hollow-mask-${rawMaskId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const heroRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const spotStateRef = useRef({
    x: 0,
    y: 0,
    idleSince: 0,
    initialized: false,
  });
  const prefersReduced = Boolean(useReducedMotion());
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [imgNaturalSize, setImgNaturalSize] = useState<{ width: number; height: number } | null>(
    null
  );
  const [maxPanPx, setMaxPanPx] = useState<number>(() => {
    if (typeof window === 'undefined' || window.innerWidth >= 768) return 0;
    const estWidth = window.innerHeight * (1376 / 768);
    return Math.max(0, Math.ceil(estWidth - window.innerWidth));
  });

  // Mutable state ref for zero-latency 60/120fps touch, inertia, and scroll synchronization
  const panStateRef = useRef({
    panPx: 0,
    maxPanPx: 0,
    stageHeightPx: 0,
    lastViewportWidth: 0,
    isTouching: false,
    touchLockedToHorizontal: false,
    directionDecided: false,
    startTouchY: 0,
    startTouchX: 0,
    lastTouchY: 0,
    lastTouchX: 0,
    lastTouchTime: 0,
    velocityY: 0,
    inertiaRafId: 0,
    syncScrollRafId: 0,
    pendingScrollTop: -1,
    wheelLockedUntil: 0,
    wheelGestureStartedMidPan: false,
    lastWheelTime: 0,
    programmaticScroll: false,
  });

  const { features } = site.appearance;

  // Dual Hero Darkness Controls (0–90% overall darkness, 0–95% bottom gradient fade)
  const overallDarkness = Math.max(0, Math.min(90, Number(site.hero.overlayOpacity ?? 50)));
  const bottomFade = Math.max(0, Math.min(95, Number(site.hero.bottomFadeOpacity ?? 85)));

  const photoOpacity = Number(((100 - overallDarkness) / 100).toFixed(3));
  const topFadeAlpha = Number(((overallDarkness / 100) * 0.65).toFixed(3));
  const midFadeAlpha = Number(((overallDarkness / 100) * 0.32).toFixed(3));
  const lowerFadeAlpha = Number(((bottomFade / 100) * 0.96).toFixed(3));
  const bottomEdgeAlpha = Number(Math.min(1, (bottomFade / 100) * 1.05).toFixed(3));

  useEffect(() => {
    setImgFailed(false);
    setImgNaturalSize(null);
    const imgEl = imgRef.current;
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0 && imgEl.naturalHeight > 0) {
      setImgLoaded(true);
      setImgNaturalSize({ width: imgEl.naturalWidth, height: imgEl.naturalHeight });
    } else {
      setImgLoaded(false);
    }
  }, [site.hero.backgroundImage, heroImageReady]);

  // Dynamically measure exact viewport height and physical rendered image width on mobile (< 768px)
  // Locks stageHeightPx against 1px mobile address-bar vertical jitter so active touch swipes never reflow mid-gesture
  useEffect(() => {
    const computeMetrics = (forceHeightUpdate = false) => {
      const currentWidth = window.innerWidth;
      const mobile = currentWidth < 768;
      setIsMobile((prev) => (prev !== mobile ? mobile : prev));

      if (!mobile) {
        panStateRef.current.maxPanPx = 0;
        panStateRef.current.panPx = 0;
        panStateRef.current.lastViewportWidth = currentWidth;
        setMaxPanPx(0);
        if (imgRef.current) {
          imgRef.current.style.transform = '';
        }
        return;
      }

      const stageEl = stageRef.current;
      const imgEl = imgRef.current;
      const widthChanged =
        forceHeightUpdate ||
        panStateRef.current.stageHeightPx <= 0 ||
        Math.abs(currentWidth - panStateRef.current.lastViewportWidth) > 2;

      panStateRef.current.lastViewportWidth = currentWidth;

      // Measure the CSS-locked 100svh stage element height so mobile browser URL bar show/hide never jumps vertical height
      const measuredHeight =
        stageEl && stageEl.clientHeight > 0
          ? Math.ceil(stageEl.clientHeight)
          : Math.ceil(window.innerHeight);
      const activeViewportHeight = widthChanged
        ? measuredHeight
        : panStateRef.current.stageHeightPx;
      const activeViewportWidth = stageEl?.clientWidth || currentWidth;

      // Compute exact rendered image width from natural aspect ratio and locked 100svh stage height
      const aspect =
        imgNaturalSize && imgNaturalSize.height > 0
          ? imgNaturalSize.width / imgNaturalSize.height
          : 1376 / 768;

      const expectedImgWidth = activeViewportHeight * aspect;
      const domImgWidth = imgEl ? imgEl.offsetWidth : 0;
      const effectiveImgWidth =
        domImgWidth > activeViewportWidth &&
        Math.abs(domImgWidth - expectedImgWidth) < activeViewportWidth * 0.25
          ? domImgWidth
          : expectedImgWidth;

      const nextMaxPan = Math.max(0, Math.ceil(effectiveImgWidth - activeViewportWidth));
      const prevMaxPan = panStateRef.current.maxPanPx;

      // Never alter hero total height mid-scroll if the visitor has already scrolled below the hero
      if (
        !widthChanged &&
        prevMaxPan > 0 &&
        window.scrollY > prevMaxPan + 40 &&
        Math.abs(nextMaxPan - prevMaxPan) > 2
      ) {
        return;
      }

      // Preserve normalized horizontal pan progress across viewport/orientation resizes
      if (prevMaxPan > 0 && nextMaxPan > 0 && prevMaxPan !== nextMaxPan) {
        const progress = Math.max(0, Math.min(1, panStateRef.current.panPx / prevMaxPan));
        panStateRef.current.panPx = Math.round(progress * nextMaxPan);
      } else if (nextMaxPan > 0) {
        panStateRef.current.panPx = Math.max(
          0,
          Math.min(nextMaxPan, panStateRef.current.panPx)
        );
      }

      panStateRef.current.stageHeightPx = activeViewportHeight;
      panStateRef.current.maxPanPx = nextMaxPan;

      setMaxPanPx((prev) => (prev !== nextMaxPan ? nextMaxPan : prev));

      if (imgEl && nextMaxPan > 0) {
        imgEl.style.transform = `translate3d(${-panStateRef.current.panPx.toFixed(2)}px, 0, 0)`;
      }
    };

    computeMetrics(true);

    const onWindowResize = () => computeMetrics(false);
    const onOrientationChange = () => {
      window.setTimeout(() => computeMetrics(true), 80);
      window.setTimeout(() => computeMetrics(true), 240);
    };

    window.addEventListener('resize', onWindowResize, { passive: true });
    window.addEventListener('orientationchange', onOrientationChange, { passive: true });

    return () => {
      window.removeEventListener('resize', onWindowResize);
      window.removeEventListener('orientationchange', onOrientationChange);
    };
  }, [imgNaturalSize]);

  // Keep panStateRef synchronized when state metrics update without tearing down active touch listeners
  useEffect(() => {
    panStateRef.current.maxPanPx = maxPanPx;
  }, [maxPanPx]);

  // 3-Stage Mobile Pinned Horizontal Scroll Controller (Touch + Wheel + Native Scroll Sync)
  // Dependent ONLY on [isMobile] so mid-scroll metric updates never tear down active touch gestures
  useEffect(() => {
    const heroEl = heroRef.current;
    const imgEl = imgRef.current;
    if (!heroEl || !imgEl) return;

    if (!isMobile) {
      imgEl.style.transform = '';
      return;
    }

    const cancelInertia = () => {
      if (panStateRef.current.inertiaRafId) {
        window.cancelAnimationFrame(panStateRef.current.inertiaRafId);
        panStateRef.current.inertiaRafId = 0;
      }
    };

    const cancelSyncScrollRaf = () => {
      if (panStateRef.current.syncScrollRafId) {
        window.cancelAnimationFrame(panStateRef.current.syncScrollRafId);
        panStateRef.current.syncScrollRafId = 0;
      }
    };

    const applyPanAndSyncScroll = (nextPan: number, syncWindowScroll: boolean) => {
      const limit = panStateRef.current.maxPanPx;
      if (limit <= 0) return;

      const clamped = Math.max(0, Math.min(limit, nextPan));
      panStateRef.current.panPx = clamped;

      if (imgRef.current) {
        imgRef.current.style.transform = `translate3d(${-clamped.toFixed(2)}px, 0, 0)`;
      }

      if (syncWindowScroll) {
        panStateRef.current.pendingScrollTop = clamped;
        if (!panStateRef.current.syncScrollRafId) {
          panStateRef.current.syncScrollRafId = window.requestAnimationFrame(() => {
            panStateRef.current.syncScrollRafId = 0;
            const targetTop = panStateRef.current.pendingScrollTop;
            if (targetTop >= 0 && Math.abs(window.scrollY - targetTop) > 0.5) {
              panStateRef.current.programmaticScroll = true;
              window.scrollTo({ top: targetTop, behavior: 'instant' as ScrollBehavior });
              window.requestAnimationFrame(() => {
                panStateRef.current.programmaticScroll = false;
              });
            }
          });
        }
      }
    };

    // Initialize pan position from current scroll offset on mount
    const initLimit = panStateRef.current.maxPanPx;
    if (initLimit > 0) {
      const initScrollY = Math.max(0, window.scrollY);
      applyPanAndSyncScroll(Math.min(initLimit, initScrollY), false);
    }

    // 1. Native scroll listener: syncs scrollbar drags and reverse upward scrolling from lower sections
    const onScroll = () => {
      if (panStateRef.current.programmaticScroll || panStateRef.current.touchLockedToHorizontal) {
        return;
      }
      const limit = panStateRef.current.maxPanPx;
      if (limit <= 0) return;

      const currentScrollY = Math.max(0, window.scrollY);

      // If a fast wheel or native momentum burst started before the right edge was reached,
      // clamp firmly at the right edge (limit) so vertical scrolling cannot begin prematurely.
      if (
        (panStateRef.current.wheelGestureStartedMidPan ||
          performance.now() < panStateRef.current.wheelLockedUntil) &&
        currentScrollY > limit
      ) {
        applyPanAndSyncScroll(limit, true);
        return;
      }

      if (currentScrollY <= limit + 64) {
        const clampedPan = Math.max(0, Math.min(limit, currentScrollY));
        if (Math.abs(panStateRef.current.panPx - clampedPan) > 0.1) {
          panStateRef.current.panPx = clampedPan;
          if (imgRef.current) {
            imgRef.current.style.transform = `translate3d(${-clampedPan.toFixed(2)}px, 0, 0)`;
          }
        }
      } else if (panStateRef.current.panPx < limit) {
        panStateRef.current.panPx = limit;
        if (imgRef.current) {
          imgRef.current.style.transform = `translate3d(${-limit.toFixed(2)}px, 0, 0)`;
        }
      }
    };

    // 2. Touch controller: intercepts vertical/horizontal swipes while inside the horizontal pan range
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      cancelInertia();

      const touch = e.touches[0];
      const limit = panStateRef.current.maxPanPx;
      if (limit <= 0) return;

      const currentScrollY = Math.max(0, window.scrollY);

      // Sync panPx with actual scrollY if within hero track
      if (currentScrollY <= limit + 2) {
        panStateRef.current.panPx = Math.max(0, Math.min(limit, currentScrollY));
      }

      panStateRef.current.isTouching = true;
      panStateRef.current.directionDecided = false;
      panStateRef.current.touchLockedToHorizontal = false;
      panStateRef.current.startTouchY = touch.clientY;
      panStateRef.current.startTouchX = touch.clientX;
      panStateRef.current.lastTouchY = touch.clientY;
      panStateRef.current.lastTouchX = touch.clientX;
      panStateRef.current.lastTouchTime = performance.now();
      panStateRef.current.velocityY = 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!panStateRef.current.isTouching || e.touches.length !== 1) return;

      const limit = panStateRef.current.maxPanPx;
      if (limit <= 0) return;

      const touch = e.touches[0];
      const now = performance.now();
      const dt = Math.max(1, now - panStateRef.current.lastTouchTime);
      const dy = panStateRef.current.lastTouchY - touch.clientY; // > 0 means scrolling down
      const dx = panStateRef.current.lastTouchX - touch.clientX;
      const delta = Math.abs(dy) >= Math.abs(dx) ? dy : dx;

      const currentScrollY = Math.max(0, window.scrollY);
      const currentPan = panStateRef.current.panPx;

      // Decide on the first meaningful finger movement whether this gesture belongs to the horizontal hero controller
      if (!panStateRef.current.directionDecided) {
        if (Math.abs(dy) < 2 && Math.abs(dx) < 2) return;
        panStateRef.current.directionDecided = true;

        const inHeroZone = currentScrollY <= limit + 2;
        if (inHeroZone) {
          if (delta > 0 && currentPan < limit - 0.5) {
            // Stage 1 / Stage 2 downward swipe: horizontal travel still remains! Lock gesture to horizontal pan.
            panStateRef.current.touchLockedToHorizontal = true;
          } else if (delta < 0 && currentPan > 0.5 && currentScrollY <= limit + 2) {
            // Reverse upward swipe while inside hero: pan from RIGHT to LEFT.
            panStateRef.current.touchLockedToHorizontal = true;
          } else {
            // Either at right edge (currentPan >= limit) swiping down (Stage 3 release!),
            // or at left edge (currentPan === 0) swiping up. Allow normal vertical scrolling.
            panStateRef.current.touchLockedToHorizontal = false;
          }
        } else {
          panStateRef.current.touchLockedToHorizontal = false;
        }
      }

      // What if the user started scrolling UP from below the hero (currentScrollY > limit)
      // and reached the hero pin boundary (currentScrollY <= limit) mid-gesture?
      if (
        !panStateRef.current.touchLockedToHorizontal &&
        delta < 0 &&
        currentScrollY <= limit &&
        panStateRef.current.panPx > 0
      ) {
        panStateRef.current.touchLockedToHorizontal = true;
      }

      panStateRef.current.lastTouchY = touch.clientY;
      panStateRef.current.lastTouchX = touch.clientX;
      panStateRef.current.lastTouchTime = now;

      if (panStateRef.current.touchLockedToHorizontal) {
        if (e.cancelable) {
          e.preventDefault();
        }
        const instVelocity = delta / dt;
        panStateRef.current.velocityY =
          panStateRef.current.velocityY * 0.65 + instVelocity * 0.35;

        const nextPan = currentPan + delta;
        applyPanAndSyncScroll(nextPan, true);
      }
    };

    const onTouchEnd = () => {
      if (!panStateRef.current.isTouching) return;
      panStateRef.current.isTouching = false;

      if (!panStateRef.current.touchLockedToHorizontal) {
        return;
      }

      // Smooth inertial glide strictly clamped within [0, maxPanPx] so fast swipes reach the right edge
      // smoothly and stop firmly at maxPanPx without ever spilling into vertical page scroll.
      let velocity = panStateRef.current.velocityY * 16; // px per 16ms frame
      let lastFrameTime = performance.now();

      const stepInertia = (now: number) => {
        const dtFactor = Math.min(2.5, Math.max(0.5, (now - lastFrameTime) / 16.67));
        lastFrameTime = now;

        velocity *= Math.pow(0.92, dtFactor);
        const currentPan = panStateRef.current.panPx;
        const limit = panStateRef.current.maxPanPx;
        const nextPan = currentPan + velocity * dtFactor;

        if (nextPan <= 0) {
          applyPanAndSyncScroll(0, true);
          panStateRef.current.touchLockedToHorizontal = false;
          panStateRef.current.inertiaRafId = 0;
          return;
        }

        if (nextPan >= limit) {
          // Firm stop at exact right edge!
          applyPanAndSyncScroll(limit, true);
          panStateRef.current.touchLockedToHorizontal = false;
          panStateRef.current.inertiaRafId = 0;
          return;
        }

        applyPanAndSyncScroll(nextPan, true);

        if (Math.abs(velocity) > 0.35) {
          panStateRef.current.inertiaRafId = window.requestAnimationFrame(stepInertia);
        } else {
          panStateRef.current.touchLockedToHorizontal = false;
          panStateRef.current.inertiaRafId = 0;
        }
      };

      if (Math.abs(velocity) > 0.6) {
        panStateRef.current.inertiaRafId = window.requestAnimationFrame(stepInertia);
      } else {
        panStateRef.current.touchLockedToHorizontal = false;
      }
    };

    // 3. Wheel / Trackpad controller (for desktop responsive mode & mobile mice/trackpads)
    const onWheel = (e: WheelEvent) => {
      const limit = panStateRef.current.maxPanPx;
      if (limit <= 0) return;

      const now = performance.now();
      const timeSinceLastWheel = now - panStateRef.current.lastWheelTime;
      panStateRef.current.lastWheelTime = now;

      const currentScrollY = Math.max(0, window.scrollY);
      const currentPan = panStateRef.current.panPx;
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;

      // Detect start of a new wheel gesture after a pause (> 140ms)
      if (timeSinceLastWheel > 140) {
        panStateRef.current.wheelGestureStartedMidPan =
          currentScrollY <= limit + 2 && currentPan < limit - 0.5;
      }

      if (currentScrollY <= limit + 2) {
        // Scrolling down while pan is not yet at right edge, OR continuing a fast wheel gesture that started mid-pan
        if (delta > 0 && (currentPan < limit - 0.5 || panStateRef.current.wheelGestureStartedMidPan)) {
          if (e.cancelable) {
            e.preventDefault();
          }
          const nextPan = Math.min(limit, currentPan + delta);
          if (nextPan >= limit - 0.5) {
            // Hold firm at the right edge for the remainder of this wheel burst
            panStateRef.current.wheelLockedUntil = now + 160;
          }
          applyPanAndSyncScroll(nextPan, true);
          return;
        }

        // Scrolling up while inside the hero section (pan > 0)
        if (delta < 0 && currentPan > 0.5) {
          if (e.cancelable) {
            e.preventDefault();
          }
          panStateRef.current.wheelGestureStartedMidPan = false;
          const nextPan = Math.max(0, currentPan + delta);
          applyPanAndSyncScroll(nextPan, true);
          return;
        }
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      cancelInertia();
      cancelSyncScrollRaf();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('wheel', onWheel);
    };
  }, [isMobile]);

  // 1-to-1 cursor-synced golden stage spotlight + smooth idle drift
  // Zero getBoundingClientRect() inside scroll events — reads geometry only on resize/intersection
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    const cachedRect = {
      width: window.innerWidth,
      height: window.innerHeight,
      docTop: 0,
      left: 0,
    };

    const updateCachedRect = () => {
      const targetEl = stageRef.current && stageRef.current.clientWidth > 0 ? stageRef.current : heroEl;
      const rect = targetEl.getBoundingClientRect();
      cachedRect.width = rect.width || window.innerWidth;
      cachedRect.height = rect.height || window.innerHeight;
      cachedRect.docTop = rect.top + window.scrollY;
      cachedRect.left = rect.left;
    };

    const applySpot = (x: number, y: number) => {
      spotStateRef.current.x = x;
      spotStateRef.current.y = y;
      heroEl.style.setProperty('--mx', `${x.toFixed(1)}px`);
      heroEl.style.setProperty('--my', `${y.toFixed(1)}px`);
    };

    updateCachedRect();
    applySpot(cachedRect.width * 0.5, cachedRect.height * 0.44);
    spotStateRef.current.initialized = true;

    let isHeroVisible = true;
    let isPointerInside = false;
    let lastScrollTime = 0;
    let pointerRafId = 0;
    let resizeRafId = 0;
    let idleRafId = 0;
    let pendingClientX = 0;
    let pendingClientY = 0;

    spotStateRef.current.idleSince = 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (!isHeroVisible || e.pointerType === 'touch') return;
      pendingClientX = e.clientX;
      pendingClientY = e.clientY;

      if (!pointerRafId) {
        pointerRafId = window.requestAnimationFrame(() => {
          pointerRafId = 0;
          const currentTop = isMobile
            ? Math.min(0, panStateRef.current.maxPanPx - window.scrollY)
            : cachedRect.docTop - window.scrollY;
          const relX = pendingClientX - cachedRect.left;
          const relY = pendingClientY - currentTop;
          if (
            relX >= 0 &&
            relX <= cachedRect.width &&
            relY >= 0 &&
            relY <= cachedRect.height
          ) {
            isPointerInside = true;
            spotStateRef.current.idleSince = performance.now();
            applySpot(relX, relY);
          } else {
            isPointerInside = false;
            spotStateRef.current.idleSince = 0;
          }
        });
      }
    };

    const handlePointerLeave = () => {
      isPointerInside = false;
      spotStateRef.current.idleSince = 0;
    };

    const onResize = () => {
      if (!isHeroVisible || resizeRafId) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        if (isHeroVisible) {
          updateCachedRect();
        }
      });
    };

    // Pure timestamp stamp on scroll — zero layout reads, zero RAF queuing
    const onScrollStamp = () => {
      lastScrollTime = performance.now();
    };

    const startIdleLoop = () => {
      if (prefersReduced || idleRafId || !isHeroVisible) return;
      const tick = (t: number) => {
        if (!isHeroVisible) {
          idleRafId = 0;
          return;
        }
        const isActivelyScrolling = t - lastScrollTime < 140;
        const shouldAutoSweep =
          !isPointerInside || t - spotStateRef.current.idleSince > 1100;

        if (!isActivelyScrolling && shouldAutoSweep) {
          const targetX = cachedRect.width * (0.5 + 0.3 * Math.sin(t / 2100));
          const targetY = cachedRect.height * (0.44 + 0.11 * Math.cos(t / 1550));
          const nextX = spotStateRef.current.x + (targetX - spotStateRef.current.x) * 0.055;
          const nextY = spotStateRef.current.y + (targetY - spotStateRef.current.y) * 0.055;
          applySpot(nextX, nextY);
        }
        idleRafId = window.requestAnimationFrame(tick);
      };
      idleRafId = window.requestAnimationFrame(tick);
    };

    const stopIdleLoop = () => {
      if (idleRafId) {
        window.cancelAnimationFrame(idleRafId);
        idleRafId = 0;
      }
    };

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              isHeroVisible = Boolean(entry?.isIntersecting);
              if (isHeroVisible) {
                updateCachedRect();
                startIdleLoop();
              } else {
                stopIdleLoop();
              }
            },
            { threshold: 0.02 }
          )
        : null;

    io?.observe(heroEl);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    heroEl.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    heroEl.addEventListener('mouseleave', handlePointerLeave, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave, { passive: true });
    window.addEventListener('blur', handlePointerLeave, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onScrollStamp, { passive: true });
    startIdleLoop();

    return () => {
      io?.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      heroEl.removeEventListener('pointerleave', handlePointerLeave);
      heroEl.removeEventListener('mouseleave', handlePointerLeave);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('blur', handlePointerLeave);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScrollStamp);
      if (pointerRafId) window.cancelAnimationFrame(pointerRafId);
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      stopIdleLoop();
    };
  }, [prefersReduced, isMobile]);

  return (
    <header
      id="hero"
      ref={heroRef}
      data-mobile-max-pan={isMobile ? maxPanPx : 0}
      style={
        isMobile && maxPanPx > 0
          ? {
              height: `calc(100svh + ${maxPanPx}px)`,
            }
          : undefined
      }
      className={
        isMobile
          ? 'relative w-full min-h-[100svh] bg-[#110807] text-[#efe5ce]'
          : 'relative min-h-[100svh] w-full bg-[#110807] text-[#efe5ce] overflow-hidden flex flex-col justify-end'
      }
    >
      <div
        ref={stageRef}
        className={
          isMobile
            ? 'sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col justify-end transform-gpu'
            : 'contents'
        }
      >
        {/* Night Stage Photography with CMS-controlled overall darkness — waits for live CMS URL before painting so old fallback image never flashes */}
        {heroImageReady && !imgFailed && site.hero.backgroundImage && (
          <img
            key={site.hero.backgroundImage}
            ref={imgRef}
            src={site.hero.backgroundImage}
            alt="Matia Anchalik Rongali Bihu evening stage illuminated with warm golden spotlights"
            fetchPriority="high"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={(e) => {
              setImgLoaded(true);
              const target = e.currentTarget;
              if (target.naturalWidth > 0 && target.naturalHeight > 0) {
                setImgNaturalSize({
                  width: target.naturalWidth,
                  height: target.naturalHeight,
                });
              }
            }}
            onError={() => setImgFailed(true)}
            style={{ opacity: imgLoaded ? photoOpacity : 0 }}
            className={
              isMobile
                ? 'absolute top-0 left-0 h-full w-auto max-w-none select-none pointer-events-none transition-opacity duration-300 will-change-transform'
                : 'absolute inset-0 w-full h-full object-cover object-center scale-[1.01] transition-opacity duration-300'
            }
          />
        )}

        {/* Interactive stage spotlight scrim + CMS-controlled bottom gradient fade */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle clamp(200px, 34vw, 520px) at var(--mx, 50%) var(--my, 44%), rgba(211, 163, 71, 0.30) 0%, rgba(185, 138, 46, 0.12) 38%, transparent 72%), linear-gradient(180deg, rgba(17, 8, 7, ${topFadeAlpha}) 0%, rgba(17, 8, 7, ${midFadeAlpha}) 45%, rgba(17, 8, 7, ${lowerFadeAlpha}) 90%, rgba(17, 8, 7, ${bottomEdgeAlpha}) 100%)`,
          }}
        />

        {/* Drifting Kopou Phul petals */}
        {features.showKopouPetals && <KopouPetalsCanvas density="hero" />}

        {/* Accessible document title */}
        <h1 className="sr-only">
          {site.brand.en} — {site.hero.line1} {site.hero.line2}
        </h1>

        {/* Sculptural Assamese Display — Merged exterior-only Retina vector outline (zero internal matra overlaps) */}
        {(() => {
          const svgContainerStyle: React.CSSProperties = {
            height: '3.15em',
            fontFamily: '"Noto Serif Bengali", serif',
            fontWeight: 600,
            fontSize: 'clamp(26px, 8.2vw, 118px)',
            fontStyle: 'normal',
          };
          const svgTextStyle: React.CSSProperties = {
            fontFamily: '"Noto Serif Bengali", serif',
            fontWeight: 600,
            fontSize: 'clamp(26px, 8.2vw, 118px)',
            fontStyle: 'normal',
          };

          return (
            <>
              <div
                aria-hidden="true"
                className="bihu-hero-layer absolute inset-0 grid place-items-center pb-[8svh] px-[4vw] pointer-events-none select-none z-[3]"
              >
                <svg className="w-full overflow-visible block" style={svgContainerStyle}>
                  <defs>
                    <mask
                      id={maskId}
                      maskUnits="userSpaceOnUse"
                      x="-10%"
                      y="-15%"
                      width="120%"
                      height="130%"
                    >
                      <rect x="-10%" y="-15%" width="120%" height="130%" fill="white" />
                      <text x="50%" y="36.5%" textAnchor="middle" fill="black" style={svgTextStyle}>
                        {site.hero.line1}
                      </text>
                      <text x="50%" y="79.5%" textAnchor="middle" fill="black" style={svgTextStyle}>
                        {site.hero.line2}
                      </text>
                    </mask>
                  </defs>
                  <g mask={`url(#${maskId})`}>
                    <text
                      x="50%"
                      y="36.5%"
                      textAnchor="middle"
                      className="bihu-svg-outline-text"
                      style={svgTextStyle}
                    >
                      {site.hero.line1}
                    </text>
                    <text
                      x="50%"
                      y="79.5%"
                      textAnchor="middle"
                      className="bihu-svg-outline-text"
                      style={svgTextStyle}
                    >
                      {site.hero.line2}
                    </text>
                  </g>
                </svg>
              </div>

              {/* Illuminated Golden Layer — Exact 1:1 vector & cursor sync */}
              <div
                aria-hidden="true"
                className="bihu-hero-layer bihu-spotlight-mask absolute inset-0 grid place-items-center pb-[8svh] px-[4vw] pointer-events-none select-none z-[3]"
              >
                <svg className="w-full overflow-visible block" style={svgContainerStyle}>
                  <g>
                    <text
                      x="50%"
                      y="36.5%"
                      textAnchor="middle"
                      className="bihu-svg-lit-text"
                      style={svgTextStyle}
                    >
                      {site.hero.line1}
                    </text>
                    <text
                      x="50%"
                      y="79.5%"
                      textAnchor="middle"
                      className="bihu-svg-lit-text"
                      style={svgTextStyle}
                    >
                      {site.hero.line2}
                    </text>
                  </g>
                </svg>
              </div>
            </>
          );
        })()}

        {/* Minimalist Lower Hero Metadata Row */}
        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-[4vw] pb-[44px] pt-24 flex items-end justify-end">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="text-right text-[#efe5ce]/85 space-y-1.5"
          >
            <p className="font-kicker text-[#efe5ce]">
              {site.hero.location[lang] || site.hero.location.en}
            </p>
            {features.showCountdown && (
              <HeroCountdown
                countdownIso={site.hero.countdownIso}
                countdownLabel={site.hero.countdownLabel[lang] || UI_COPY.hero.countdownLabel[lang]}
                lang={lang}
                prefersReduced={prefersReduced}
              />
            )}
          </motion.div>
        </div>

        {/* Seamless Bilingual Artist Roster Marquee with Equal Symmetrical Spacing */}
        {features.showHeroMarquee && artists.length > 0 && (
          <div
            className="marquee-container relative z-10 w-full border-t border-[#efe5ce]/20 bg-[#110807]/85 backdrop-blur-xs py-3.5 overflow-hidden"
            aria-label="Hosted artists marquee"
          >
            <div className="marquee-track font-kicker text-[#efe5ce]/85 tabular-nums">
              {[0, 1].map((dup) => (
                <div key={dup} className="inline-flex items-center shrink-0" aria-hidden={dup === 1}>
                  {artists.map((artist) => (
                    <span
                      key={`${dup}-${artist.id}`}
                      className="inline-flex items-center whitespace-nowrap shrink-0"
                    >
                      <span
                        className="inline-flex items-center justify-center text-[#d3a347] px-8 select-none"
                        aria-hidden="true"
                      >
                        ✦
                      </span>
                      <span>{artist.name[lang] || artist.name.en}</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
