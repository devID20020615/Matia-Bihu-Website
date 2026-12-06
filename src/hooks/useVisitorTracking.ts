import { useEffect, useRef, useState } from 'react';
import type { LivePresenceSnapshot, PresenceHandle } from '../services/visitorAnalytics';

const EMPTY_PRESENCE: LivePresenceSnapshot = {
  liveCount: 0,
  visitors: [],
  pageBreakdown: [],
  deviceBreakdown: { mobile: 0, desktop: 0 },
};

/**
 * Registers active visitor presence and logs a session-deduplicated page view
 * on public website routes (never called on /admin, /cms, /login, or preview).
 * Deferred until after initial paint and dynamically imported so RTDB/analytics
 * never block First Contentful Paint or Largest Contentful Paint.
 */
export function useRegisterPublicVisitor(pagePath: string, enabled: boolean) {
  const handleRef = useRef<PresenceHandle | null>(null);
  const latestPathRef = useRef(pagePath);
  latestPathRef.current = pagePath;

  useEffect(() => {
    if (!enabled) {
      if (handleRef.current) {
        handleRef.current.cleanup();
        handleRef.current = null;
      }
      return;
    }

    let cancelled = false;
    let idleHandle: number | null = null;
    let timeoutHandle: number | null = null;

    const startTracking = () => {
      if (cancelled) return;
      void import('../services/visitorAnalytics')
        .then(({ registerVisitorPresence, trackSessionPageViewIfNeeded }) => {
          if (cancelled) return;
          const activePath = latestPathRef.current;
          const handle = registerVisitorPresence(activePath);
          handleRef.current = handle;
          void trackSessionPageViewIfNeeded(activePath);
        })
        .catch(() => {
          // Ignore analytics chunk load errors
        });
    };

    const win =
      typeof window !== 'undefined'
        ? (window as Window & {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
            cancelIdleCallback?: (id: number) => void;
          })
        : null;

    if (win && typeof win.requestIdleCallback === 'function') {
      idleHandle = win.requestIdleCallback(startTracking, { timeout: 1800 });
    } else {
      timeoutHandle = globalThis.setTimeout(startTracking, 1200) as unknown as number;
    }

    return () => {
      cancelled = true;
      if (idleHandle !== null && win && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleHandle);
      }
      if (timeoutHandle !== null) {
        globalThis.clearTimeout(timeoutHandle);
      }
      if (handleRef.current) {
        handleRef.current.cleanup();
        handleRef.current = null;
      }
    };
  }, [enabled]);

  useEffect(() => {
    if (enabled && handleRef.current) {
      handleRef.current.updatePath(pagePath);
    }
  }, [pagePath, enabled]);
}

/**
 * Subscribes in real time to live visitor count & active path breakdown.
 */
export function useLiveVisitorPresence(enabled: boolean): LivePresenceSnapshot {
  const [snapshot, setSnapshot] = useState<LivePresenceSnapshot>(EMPTY_PRESENCE);

  useEffect(() => {
    if (!enabled) {
      setSnapshot(EMPTY_PRESENCE);
      return;
    }

    let cancelled = false;
    let unsub: (() => void) | null = null;

    void import('../services/visitorAnalytics')
      .then(({ subscribeLiveVisitors }) => {
        if (cancelled) return;
        unsub = subscribeLiveVisitors((next) => {
          if (!cancelled) {
            setSnapshot(next);
          }
        });
      })
      .catch(() => {
        // Ignore analytics chunk load errors
      });

    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, [enabled]);

  return snapshot;
}
