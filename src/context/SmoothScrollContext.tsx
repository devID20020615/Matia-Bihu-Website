import React, { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { SECTION_ANCHOR_MAP, getTargetSectionKeysForNavItem } from '../types/cms';

interface ScrollToOptions {
  offset?: number;
  duration?: number;
  immediate?: boolean;
}

interface SmoothScrollContextValue {
  scrollToTarget: (target: string | number | HTMLElement, options?: ScrollToOptions) => void;
  stopScroll: () => void;
  startScroll: () => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollToTarget: () => {},
  stopScroll: () => {},
  startScroll: () => {},
});

const EDITORIAL_EASING = (t: number): number => Math.min(1, 1.001 - Math.pow(2, -10 * t));

export function resolveAnchorElement(hrefOrSelector: string): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const trimmed = hrefOrSelector.trim();
  const normalizedHash = trimmed.startsWith('/#')
    ? trimmed.slice(1)
    : trimmed.startsWith('#')
    ? trimmed
    : '';

  if (normalizedHash) {
    const directId = normalizedHash.slice(1);
    const directEl = directId ? document.getElementById(directId) : null;
    if (directEl) return directEl;

    // Resolve friendly CMS aliases (#story -> #about, #committee -> #team, #reels -> #moments, #footer -> #contact)
    const mappedKeys = getTargetSectionKeysForNavItem({ id: '', href: normalizedHash });
    for (const key of mappedKeys) {
      const canonicalHash = SECTION_ANCHOR_MAP[key];
      if (canonicalHash) {
        const canonicalEl = document.getElementById(canonicalHash.slice(1));
        if (canonicalEl) return canonicalEl;
      }
    }
    return null;
  }

  try {
    return document.querySelector(trimmed) as HTMLElement | null;
  } catch {
    return null;
  }
}

interface SmoothScrollProviderProps {
  enabled: boolean;
  children: React.ReactNode;
}

export function SmoothScrollProvider({ enabled, children }: SmoothScrollProviderProps) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      lenisRef.current = null;
      return;
    }

    const lenis = new Lenis({
      lerp: 0.12,
      wheelMultiplier: 0.9,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: false,
      prevent: (node: HTMLElement) => {
        if (!node) return false;

        // 1. Pause Lenis wheel interception when any modal or drawer has locked body scroll
        if (document.body.style.overflow === 'hidden') {
          return true;
        }

        // 2. Yield to the 3-Stage Mobile Hero Horizontal Pan controller while inside the pinned hero range
        if (window.innerWidth < 768) {
          const heroEl = document.getElementById('hero');
          const maxPanAttr = heroEl?.getAttribute('data-mobile-max-pan');
          const maxPan = maxPanAttr ? Number(maxPanAttr) : 0;
          if (maxPan > 0 && window.scrollY <= maxPan + 4) {
            return true;
          }
        }

        // 3. Allow native scrolling inside nested scrollable containers (Reels carousel, modals, code/admin panes)
        if (
          node.closest('[data-lenis-prevent]') ||
          node.closest('.no-scrollbar') ||
          node.closest('[role="dialog"]')
        ) {
          return true;
        }

        return false;
      },
    });

    lenisRef.current = lenis;
    document.documentElement.classList.add('lenis', 'lenis-smooth');

    let rafId = 0;
    let resizeRafId = 0;
    let isLockedByModal = document.body.style.overflow === 'hidden';

    const startRaf = () => {
      if (rafId || document.hidden) return;
      const tick = (time: number) => {
        lenis.raf(time);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    };

    const stopRaf = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const scheduleResize = () => {
      if (resizeRafId) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        lenis.resize();
      });
    };

    if (isLockedByModal) {
      lenis.stop();
    }

    // Keep Lenis scroll limits synchronized whenever dynamic CMS data, images, or accordions alter document height
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            scheduleResize();
          })
        : null;
    resizeObserver?.observe(document.body);

    // Automatically pause/resume Lenis when modals or drawers toggle body overflow: hidden so residual inertia never jumps
    const styleObserver =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            const nextLocked = document.body.style.overflow === 'hidden';
            if (nextLocked !== isLockedByModal) {
              isLockedByModal = nextLocked;
              if (nextLocked) {
                lenis.stop();
              } else {
                lenis.start();
                scheduleResize();
              }
            }
          })
        : null;
    styleObserver?.observe(document.body, {
      attributes: true,
      attributeFilter: ['style'],
    });

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopRaf();
      } else {
        scheduleResize();
        startRaf();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    startRaf();

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObserver?.disconnect();
      styleObserver?.disconnect();
      if (resizeRafId) {
        window.cancelAnimationFrame(resizeRafId);
      }
      stopRaf();
      lenis.destroy();
      lenisRef.current = null;
      document.documentElement.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped');
    };
  }, [enabled]);

  const stopScroll = useCallback(() => {
    lenisRef.current?.stop();
  }, []);

  const startScroll = useCallback(() => {
    lenisRef.current?.start();
  }, []);

  const scrollToTarget = useCallback(
    (target: string | number | HTMLElement, options?: ScrollToOptions) => {
      const offset = options?.offset ?? -60;
      const duration = options?.duration ?? 1.05;
      const immediate = Boolean(options?.immediate);
      const lenis = lenisRef.current;

      if (target === '#hero' || target === '/#hero' || target === 0) {
        if (lenis) {
          lenis.scrollTo(0, {
            immediate,
            duration: immediate ? 0 : duration,
            easing: EDITORIAL_EASING,
          });
        } else {
          window.scrollTo({ top: 0, behavior: immediate ? 'instant' : 'smooth' });
        }
        return;
      }

      const resolvedElement =
        typeof target === 'string' ? resolveAnchorElement(target) : target;

      if (!resolvedElement) return;

      if (lenis && typeof resolvedElement !== 'number') {
        lenis.scrollTo(resolvedElement, {
          offset,
          immediate,
          duration: immediate ? 0 : duration,
          easing: EDITORIAL_EASING,
        });
      } else if (typeof resolvedElement !== 'number') {
        const rect = resolvedElement.getBoundingClientRect();
        const targetTop = Math.max(0, window.scrollY + rect.top + offset);
        window.scrollTo({
          top: targetTop,
          behavior: immediate ? 'instant' : 'smooth',
        });
      }
    },
    []
  );

  return (
    <SmoothScrollContext.Provider value={{ scrollToTarget, stopScroll, startScroll }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}
