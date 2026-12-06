import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Database,
  getDatabase,
  onDisconnect,
  onValue,
  ref as rtdbRef,
  remove as rtdbRemove,
  serverTimestamp as rtdbServerTimestamp,
  set as rtdbSet,
  update as rtdbUpdate,
} from 'firebase/database';
import { CONFIGURED_RTDB_URL, HAS_REALTIME_DB, db, firebaseApp } from '../firebase';
import {
  PageViewRecord,
  PresenceVisitor,
  TrafficBucketRecord,
  TrafficReferrerSource,
  TrafficSummaryRecord,
  VisitorDeviceType,
} from '../types/cms';

let rtdb: Database | null = null;
if (HAS_REALTIME_DB && CONFIGURED_RTDB_URL) {
  try {
    rtdb = getDatabase(firebaseApp, CONFIGURED_RTDB_URL);
  } catch {
    rtdb = null;
  }
}

const SESSION_ID_KEY = 'marbs_visitor_sid_v1';
const VIEW_LOGGED_KEY = 'marbs_view_logged_v1';
const HEARTBEAT_INTERVAL_MS = 25_000;
const STALE_VISITOR_MS = 75_000;

let fallbackSessionIdMemory = '';
let inFlightViewPromise: Promise<void> | null = null;
let sessionViewLoggedMemory = false;

export interface LivePresenceSnapshot {
  liveCount: number;
  visitors: PresenceVisitor[];
  pageBreakdown: { path: string; count: number }[];
  deviceBreakdown: { mobile: number; desktop: number };
}

export interface TrafficAnalyticsData {
  summary: TrafficSummaryRecord;
  daily: TrafficBucketRecord[];
  monthly: TrafficBucketRecord[];
  yearly: TrafficBucketRecord[];
  recentPageViews: PageViewRecord[];
}

export function normalizeTrackedPath(rawPath?: string): string {
  const base =
    typeof rawPath === 'string' && rawPath.trim()
      ? rawPath.trim()
      : typeof window !== 'undefined'
        ? window.location.pathname || '/'
        : '/';
  const cleaned = base.split('?')[0].split('#')[0].trim() || '/';
  return cleaned.startsWith('/') ? cleaned.slice(0, 200) : `/${cleaned}`.slice(0, 200);
}

export function getOrCreateVisitorSessionId(): string {
  if (typeof window !== 'undefined') {
    try {
      const existing = window.sessionStorage.getItem(SESSION_ID_KEY);
      if (existing && /^[a-zA-Z0-9_-]{8,100}$/.test(existing)) {
        return existing;
      }
      const next = `sid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem(SESSION_ID_KEY, next);
      return next;
    } catch {
      // Fallback for restricted sessionStorage environments
    }
  }
  if (!fallbackSessionIdMemory) {
    fallbackSessionIdMemory = `sid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
  return fallbackSessionIdMemory;
}

export function detectDeviceType(): VisitorDeviceType {
  if (typeof window === 'undefined') return 'Desktop';
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  if (
    window.innerWidth < 768 ||
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)
  ) {
    return 'Mobile';
  }
  return 'Desktop';
}

export function detectReferrerSource(): TrafficReferrerSource {
  if (typeof window === 'undefined') return 'Direct';
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = (params.get('utm_source') || '').toLowerCase();
    const ref = (typeof document !== 'undefined' ? document.referrer || '' : '').toLowerCase();

    if (utmSource.includes('whatsapp') || ref.includes('whatsapp') || ref.includes('wa.me')) {
      return 'WhatsApp';
    }
    if (
      utmSource.includes('instagram') ||
      ref.includes('instagram.com') ||
      ref.includes('l.instagram.com')
    ) {
      return 'Instagram';
    }
    if (
      utmSource.includes('facebook') ||
      utmSource === 'fb' ||
      params.has('fbclid') ||
      ref.includes('facebook.com') ||
      ref.includes('fb.com')
    ) {
      return 'Facebook';
    }
    if (utmSource.includes('google') || /\bgoogle\.[a-z.]+/i.test(ref)) {
      return 'Google Search';
    }
  } catch {
    // Ignore URL / referrer inspection errors
  }
  return 'Direct';
}

export function getAssamDateKeys(date: Date = new Date()): {
  dateKey: string;
  monthKey: string;
  yearKey: string;
} {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);

    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;

    if (year && month && day) {
      return {
        dateKey: `${year}-${month}-${day}`,
        monthKey: `${year}-${month}`,
        yearKey: year,
      };
    }
  } catch {
    // Fallback to local clock if Intl timeZone is unavailable
  }

  const y = String(date.getFullYear());
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return {
    dateKey: `${y}-${m}-${d}`,
    monthKey: `${y}-${m}`,
    yearKey: y,
  };
}

function hasAlreadyLoggedSessionView(): boolean {
  if (sessionViewLoggedMemory) return true;
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(VIEW_LOGGED_KEY) === '1';
  } catch {
    return false;
  }
}

function markSessionViewLogged() {
  sessionViewLoggedMemory = true;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(VIEW_LOGGED_KEY, '1');
    } catch {
      // Ignore sessionStorage write errors
    }
  }
}

export async function trackSessionPageViewIfNeeded(rawPath?: string): Promise<void> {
  if (typeof window === 'undefined') return;
  const pagePath = normalizeTrackedPath(rawPath);

  if (
    pagePath.startsWith('/admin') ||
    pagePath.startsWith('/cms') ||
    pagePath.startsWith('/login')
  ) {
    return;
  }

  if (hasAlreadyLoggedSessionView()) return;
  if (inFlightViewPromise) return inFlightViewPromise;

  inFlightViewPromise = (async () => {
    try {
      const { dateKey, monthKey, yearKey } = getAssamDateKeys();
      const deviceType = detectDeviceType();
      const referrer = detectReferrerSource();
      const isMobile = deviceType === 'Mobile';
      const viewId = `view_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

      const batch = writeBatch(db);

      batch.set(doc(db, 'page_views', viewId), {
        timestamp: serverTimestamp(),
        dateKey,
        monthKey,
        yearKey,
        pagePath,
        deviceType,
        referrer,
      });

      batch.set(
        doc(db, 'traffic_stats', 'summary'),
        {
          totalViews: increment(1),
          lastUpdated: serverTimestamp(),
        },
        { merge: true }
      );

      batch.set(
        doc(db, 'traffic_stats', 'daily', 'items', dateKey),
        {
          dateKey,
          count: increment(1),
          mobile: increment(isMobile ? 1 : 0),
          desktop: increment(isMobile ? 0 : 1),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      batch.set(
        doc(db, 'traffic_stats', 'monthly', 'items', monthKey),
        {
          monthKey,
          count: increment(1),
          mobile: increment(isMobile ? 1 : 0),
          desktop: increment(isMobile ? 0 : 1),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      batch.set(
        doc(db, 'traffic_stats', 'yearly', 'items', yearKey),
        {
          yearKey,
          count: increment(1),
          mobile: increment(isMobile ? 1 : 0),
          desktop: increment(isMobile ? 0 : 1),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      await batch.commit();
      markSessionViewLogged();
    } catch {
      // Do not break user experience if analytics commit fails (e.g. offline/blocked)
    } finally {
      inFlightViewPromise = null;
    }
  })();

  return inFlightViewPromise;
}

export interface PresenceHandle {
  updatePath: (nextPath: string) => void;
  cleanup: () => void;
}

export function registerVisitorPresence(initialPath?: string): PresenceHandle {
  const sessionId = getOrCreateVisitorSessionId();
  const device = detectDeviceType();
  let currentPath = normalizeTrackedPath(initialPath);
  let disposed = false;

  let stopFirestoreHeartbeat: (() => void) | null = null;
  let stopRtdbPresence: (() => void) | null = null;

  const startFirestoreHeartbeat = () => {
    if (disposed || stopFirestoreHeartbeat) return;
    const presenceDocRef = doc(db, 'presence_visitors', sessionId);
    let created = false;

    const writeHeartbeat = async () => {
      if (disposed) return;
      try {
        if (!created) {
          await setDoc(presenceDocRef, {
            sessionId,
            path: currentPath,
            device,
            joinedAt: serverTimestamp(),
            lastSeen: serverTimestamp(),
          });
          created = true;
        } else {
          await updateDoc(presenceDocRef, {
            path: currentPath,
            device,
            lastSeen: serverTimestamp(),
          });
        }
      } catch {
        // Fallback create if document was pruned
        try {
          await setDoc(presenceDocRef, {
            sessionId,
            path: currentPath,
            device,
            joinedAt: serverTimestamp(),
            lastSeen: serverTimestamp(),
          });
          created = true;
        } catch {
          // Ignore transient network errors
        }
      }
    };

    void writeHeartbeat();
    const intervalId = window.setInterval(() => {
      void writeHeartbeat();
    }, HEARTBEAT_INTERVAL_MS);

    const onVisibilityOrPageHide = () => {
      if (document.visibilityState === 'visible') {
        void writeHeartbeat();
      }
    };

    const onUnload = () => {
      void deleteDoc(presenceDocRef).catch(() => undefined);
    };

    document.addEventListener('visibilitychange', onVisibilityOrPageHide);
    window.addEventListener('pagehide', onUnload);

    stopFirestoreHeartbeat = () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityOrPageHide);
      window.removeEventListener('pagehide', onUnload);
      void deleteDoc(presenceDocRef).catch(() => undefined);
    };
  };

  if (HAS_REALTIME_DB && rtdb) {
    const activeRtdb = rtdb;
    const visitorNodeRef = rtdbRef(activeRtdb, `presence/visitors/${sessionId}`);
    const connectedRef = rtdbRef(activeRtdb, '.info/connected');

    let rtdbConnected = false;
    const fallbackTimer = window.setTimeout(() => {
      if (!rtdbConnected && !disposed) {
        startFirestoreHeartbeat();
      }
    }, 4000);

    const unsubConn = onValue(
      connectedRef,
      async (snap) => {
        if (disposed) return;
        const connected = snap.val() === true;
        if (!connected) return;
        rtdbConnected = true;
        window.clearTimeout(fallbackTimer);
        if (stopFirestoreHeartbeat) {
          stopFirestoreHeartbeat();
          stopFirestoreHeartbeat = null;
        }
        try {
          await onDisconnect(visitorNodeRef).remove();
          await rtdbSet(visitorNodeRef, {
            joinedAt: rtdbServerTimestamp(),
            path: currentPath,
            device,
          });
        } catch {
          startFirestoreHeartbeat();
        }
      },
      () => {
        window.clearTimeout(fallbackTimer);
        startFirestoreHeartbeat();
      }
    );

    const onUnload = () => {
      void rtdbRemove(visitorNodeRef).catch(() => undefined);
    };
    window.addEventListener('pagehide', onUnload);

    stopRtdbPresence = () => {
      window.clearTimeout(fallbackTimer);
      unsubConn();
      window.removeEventListener('pagehide', onUnload);
      void rtdbRemove(visitorNodeRef).catch(() => undefined);
    };
  } else {
    startFirestoreHeartbeat();
  }

  return {
    updatePath: (nextPath: string) => {
      const normalized = normalizeTrackedPath(nextPath);
      if (normalized === currentPath) return;
      currentPath = normalized;

      if (HAS_REALTIME_DB && rtdb && !stopFirestoreHeartbeat) {
        void rtdbUpdate(rtdbRef(rtdb, `presence/visitors/${sessionId}`), {
          path: currentPath,
        }).catch(() => undefined);
      } else {
        void updateDoc(doc(db, 'presence_visitors', sessionId), {
          path: currentPath,
          lastSeen: serverTimestamp(),
        }).catch(() => undefined);
      }
    },
    cleanup: () => {
      disposed = true;
      if (stopRtdbPresence) {
        stopRtdbPresence();
        stopRtdbPresence = null;
      }
      if (stopFirestoreHeartbeat) {
        stopFirestoreHeartbeat();
        stopFirestoreHeartbeat = null;
      }
    },
  };
}

function timestampToMs(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && val !== null) {
    const maybe = val as { toMillis?: () => number; seconds?: number };
    if (typeof maybe.toMillis === 'function') return maybe.toMillis();
    if (typeof maybe.seconds === 'number') return maybe.seconds * 1000;
  }
  return 0;
}

function buildPresenceSnapshot(visitors: PresenceVisitor[]): LivePresenceSnapshot {
  const pageMap = new Map<string, number>();
  let mobile = 0;
  let desktop = 0;

  for (const v of visitors) {
    const p = normalizeTrackedPath(v.path || '/');
    pageMap.set(p, (pageMap.get(p) || 0) + 1);
    if (v.device === 'Mobile') mobile += 1;
    else desktop += 1;
  }

  const pageBreakdown = Array.from(pageMap.entries())
    .map(([path, count]) => ({ path, count }))
    .sort((a, b) => b.count - a.count);

  const sortedVisitors = [...visitors].sort(
    (a, b) => timestampToMs(b.joinedAt) - timestampToMs(a.joinedAt)
  );

  return {
    liveCount: sortedVisitors.length,
    visitors: sortedVisitors,
    pageBreakdown,
    deviceBreakdown: { mobile, desktop },
  };
}

export function subscribeLiveVisitors(
  onUpdate: (snapshot: LivePresenceSnapshot) => void
): () => void {
  let rawFirestoreVisitors: PresenceVisitor[] = [];
  let unsubFirestore: (() => void) | null = null;
  let unsubRtdb: (() => void) | null = null;
  let pruneIntervalId = 0;
  let disposed = false;

  const emitFirestoreFiltered = () => {
    if (disposed) return;
    const now = Date.now();
    const active = rawFirestoreVisitors.filter((v) => {
      const seenMs = timestampToMs(v.lastSeen) || timestampToMs(v.joinedAt);
      if (seenMs === 0) return true; // Optimistic pending serverTimestamp
      return now - seenMs <= STALE_VISITOR_MS;
    });
    onUpdate(buildPresenceSnapshot(active));
  };

  const startFirestoreListener = () => {
    if (disposed || unsubFirestore) return;
    unsubFirestore = onSnapshot(
      collection(db, 'presence_visitors'),
      (snap) => {
        rawFirestoreVisitors = snap.docs.map((d) => {
          const data = d.data() as Partial<PresenceVisitor>;
          return {
            sessionId: data.sessionId || d.id,
            path: normalizeTrackedPath(data.path || '/'),
            device: data.device === 'Mobile' ? 'Mobile' : 'Desktop',
            joinedAt: data.joinedAt,
            lastSeen: data.lastSeen,
          };
        });
        emitFirestoreFiltered();
      },
      () => {
        onUpdate(buildPresenceSnapshot([]));
      }
    );

    pruneIntervalId = window.setInterval(emitFirestoreFiltered, 15_000);
  };

  if (HAS_REALTIME_DB && rtdb) {
    let rtdbResolved = false;
    const fallbackTimer = window.setTimeout(() => {
      if (!rtdbResolved && !disposed) {
        startFirestoreListener();
      }
    }, 3500);

    unsubRtdb = onValue(
      rtdbRef(rtdb, 'presence/visitors'),
      (snap) => {
        rtdbResolved = true;
        window.clearTimeout(fallbackTimer);
        if (unsubFirestore) {
          unsubFirestore();
          unsubFirestore = null;
          if (pruneIntervalId) {
            window.clearInterval(pruneIntervalId);
            pruneIntervalId = 0;
          }
        }
        const val = snap.val() as Record<string, Partial<PresenceVisitor>> | null;
        if (!val || typeof val !== 'object') {
          onUpdate(buildPresenceSnapshot([]));
          return;
        }
        const list: PresenceVisitor[] = Object.entries(val).map(([sid, item]) => ({
          sessionId: sid,
          path: normalizeTrackedPath(item?.path || '/'),
          device: item?.device === 'Mobile' ? 'Mobile' : 'Desktop',
          joinedAt: item?.joinedAt,
          lastSeen: item?.lastSeen,
        }));
        onUpdate(buildPresenceSnapshot(list));
      },
      () => {
        window.clearTimeout(fallbackTimer);
        startFirestoreListener();
      }
    );
  } else {
    startFirestoreListener();
  }

  return () => {
    disposed = true;
    if (unsubRtdb) unsubRtdb();
    if (unsubFirestore) unsubFirestore();
    if (pruneIntervalId) window.clearInterval(pruneIntervalId);
  };
}

export async function fetchTrafficAnalyticsSnapshot(): Promise<TrafficAnalyticsData> {
  const [summarySnap, dailySnap, monthlySnap, yearlySnap, viewsSnap] = await Promise.all([
    getDoc(doc(db, 'traffic_stats', 'summary')),
    getDocs(query(collection(db, 'traffic_stats', 'daily', 'items'), orderBy('dateKey', 'desc'), limit(365))),
    getDocs(query(collection(db, 'traffic_stats', 'monthly', 'items'), orderBy('monthKey', 'desc'), limit(60))),
    getDocs(query(collection(db, 'traffic_stats', 'yearly', 'items'), orderBy('yearKey', 'desc'), limit(20))),
    getDocs(query(collection(db, 'page_views'), orderBy('timestamp', 'desc'), limit(500))),
  ]);

  const summaryData = summarySnap.exists()
    ? (summarySnap.data() as Partial<TrafficSummaryRecord>)
    : null;

  const summary: TrafficSummaryRecord = {
    totalViews: Number(summaryData?.totalViews || 0),
    lastUpdated: summaryData?.lastUpdated,
  };

  const daily: TrafficBucketRecord[] = dailySnap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      periodKey: String(data.dateKey || d.id),
      count: Number(data.count || 0),
      mobile: Number(data.mobile || 0),
      desktop: Number(data.desktop || 0),
      dateKey: String(data.dateKey || d.id),
      updatedAt: data.updatedAt,
    };
  });

  const monthly: TrafficBucketRecord[] = monthlySnap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      periodKey: String(data.monthKey || d.id),
      count: Number(data.count || 0),
      mobile: Number(data.mobile || 0),
      desktop: Number(data.desktop || 0),
      monthKey: String(data.monthKey || d.id),
      updatedAt: data.updatedAt,
    };
  });

  const yearly: TrafficBucketRecord[] = yearlySnap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      periodKey: String(data.yearKey || d.id),
      count: Number(data.count || 0),
      mobile: Number(data.mobile || 0),
      desktop: Number(data.desktop || 0),
      yearKey: String(data.yearKey || d.id),
      updatedAt: data.updatedAt,
    };
  });

  const recentPageViews: PageViewRecord[] = viewsSnap.docs.map((d) => {
    const data = d.data() as Omit<PageViewRecord, 'id'>;
    return {
      id: d.id,
      timestamp: data.timestamp,
      dateKey: String(data.dateKey || ''),
      monthKey: String(data.monthKey || ''),
      yearKey: String(data.yearKey || ''),
      pagePath: normalizeTrackedPath(data.pagePath || '/'),
      deviceType: data.deviceType === 'Mobile' ? 'Mobile' : 'Desktop',
      referrer: data.referrer || 'Direct',
    };
  });

  return {
    summary,
    daily,
    monthly,
    yearly,
    recentPageViews,
  };
}
