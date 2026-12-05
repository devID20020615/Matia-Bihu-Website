import { useEffect, useRef, useState } from 'react';
import {
  LivePresenceSnapshot,
  PresenceHandle,
  registerVisitorPresence,
  subscribeLiveVisitors,
  trackSessionPageViewIfNeeded,
} from '../services/visitorAnalytics';

const EMPTY_PRESENCE: LivePresenceSnapshot = {
  liveCount: 0,
  visitors: [],
  pageBreakdown: [],
  deviceBreakdown: { mobile: 0, desktop: 0 },
};

/**
 * Registers active visitor presence and logs a session-deduplicated page view
 * on public website routes (never called on /admin, /cms, /login, or preview).
 */
export function useRegisterPublicVisitor(pagePath: string, enabled: boolean) {
  const handleRef = useRef<PresenceHandle | null>(null);

  useEffect(() => {
    if (!enabled) {
      if (handleRef.current) {
        handleRef.current.cleanup();
        handleRef.current = null;
      }
      return;
    }

    const handle = registerVisitorPresence(pagePath);
    handleRef.current = handle;
    void trackSessionPageViewIfNeeded(pagePath);

    return () => {
      handle.cleanup();
      if (handleRef.current === handle) {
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

    const unsub = subscribeLiveVisitors((next) => {
      setSnapshot(next);
    });

    return () => {
      unsub();
    };
  }, [enabled]);

  return snapshot;
}
