import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Eye,
  FileText,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Monitor,
  Moon,
  QrCode,
  Save,
  Send,
  Settings,
  Share2,
  ShieldAlert,
  Smartphone,
  Sun,
  Ticket,
  TicketCheck,
  Users,
  X,
} from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { FIREBASE_PROJECT_INFO, formatFirebaseAuthError } from '../../firebase';
import { useLiveVisitorPresence } from '../../hooks/useVisitorTracking';

const ActivityLogsTab = lazy(() =>
  import('./ActivityLogsTab').then((m) => ({ default: m.ActivityLogsTab }))
);
const ContentTab = lazy(() =>
  import('./ContentTab').then((m) => ({ default: m.ContentTab }))
);
const GateScannerTab = lazy(() =>
  import('./GateScannerTab').then((m) => ({ default: m.GateScannerTab }))
);
const LayoutTab = lazy(() =>
  import('./LayoutTab').then((m) => ({ default: m.LayoutTab }))
);
const MediaLibraryTab = lazy(() =>
  import('./MediaLibraryTab').then((m) => ({ default: m.MediaLibraryTab }))
);
const OverviewTab = lazy(() =>
  import('./OverviewTab').then((m) => ({ default: m.OverviewTab }))
);
const RevisionsPanel = lazy(() =>
  import('./RevisionsPanel').then((m) => ({ default: m.RevisionsPanel }))
);
const SettingsTab = lazy(() =>
  import('./SettingsTab').then((m) => ({ default: m.SettingsTab }))
);
const SocialTab = lazy(() =>
  import('./SocialTab').then((m) => ({ default: m.SocialTab }))
);
const TicketBookingsTab = lazy(() =>
  import('./TicketBookingsTab').then((m) => ({ default: m.TicketBookingsTab }))
);
const TicketsDesignerTab = lazy(() =>
  import('./TicketsDesignerTab').then((m) => ({ default: m.TicketsDesignerTab }))
);
const UsersTab = lazy(() =>
  import('./UsersTab').then((m) => ({ default: m.UsersTab }))
);
const VisitorAnalyticsTab = lazy(() =>
  import('./VisitorAnalyticsTab').then((m) => ({ default: m.VisitorAnalyticsTab }))
);

function AdminTabFallback() {
  return (
    <div className="flex min-h-[280px] items-center justify-center">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--adm-border)] border-t-[var(--adm-ink)]" />
    </div>
  );
}

interface AdminShellProps {
  onExitToPublic: () => void;
  renderDraftPreview: () => React.ReactNode;
}

type AdminTabId =
  | 'overview'
  | 'analytics'
  | 'content'
  | 'tickets_designer'
  | 'ticket_bookings'
  | 'gate_scanner'
  | 'media'
  | 'social'
  | 'layout'
  | 'settings'
  | 'users'
  | 'revisions'
  | 'logs';

const ALL_NAV_ITEMS: {
  id: AdminTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  access?: 'all' | 'admin_or_higher' | 'admin_only' | 'super_admin_only';
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, access: 'all' },
  { id: 'analytics', label: 'Visitor Analytics', icon: BarChart3, access: 'all' },
  { id: 'content', label: 'Content', icon: FileText, access: 'all' },
  { id: 'tickets_designer', label: 'Tickets & Pass Designer', icon: Ticket, access: 'all' },
  { id: 'ticket_bookings', label: 'Ticket Bookings', icon: TicketCheck, access: 'all' },
  { id: 'gate_scanner', label: 'QR Gate Scanner', icon: QrCode, access: 'all' },
  { id: 'media', label: 'Media Library', icon: ImageIcon, access: 'all' },
  { id: 'social', label: 'Social Media', icon: Share2, access: 'all' },
  { id: 'layout', label: 'Pages & Layout', icon: Layers, access: 'all' },
  { id: 'settings', label: 'Settings', icon: Settings, access: 'all' },
  { id: 'users', label: 'Users & Roles', icon: Users, access: 'admin_or_higher' },
  { id: 'revisions', label: 'Version History', icon: History, access: 'admin_only' },
  { id: 'logs', label: 'Activity Logs', icon: Activity, access: 'super_admin_only' },
];

export function AdminShell({ onExitToPublic, renderDraftPreview }: AdminShellProps) {
  const {
    user,
    authLoading,
    signingIn,
    isAuthorizedStaff,
    isGateScannerOnly,
    isSuperAdmin,
    staffRole,
    canPublish,
    hasUnsavedLocalEdits,
    hasUnpublishedChanges,
    pendingDraftItemsCount,
    draftVsLiveDiffs,
    saving,
    signInWithGoogle,
    signOutUser,
    saveDraftSite,
    publishDraftSite,
  } = useCms();

  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const livePresence = useLiveVisitorPresence(
    Boolean(user && isAuthorizedStaff && !isGateScannerOnly)
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [adminDark, setAdminDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('marbs-admin-dark') === 'true';
  });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [publishNote, setPublishNote] = useState('');
  const [publishError, setPublishError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Extract invite or auth query parameters from direct login/invite links (search or hash)
  const inviteContext = useMemo(() => {
    if (typeof window === 'undefined') {
      return { email: '', role: '', isReset: false };
    }
    const hashQueryIdx = window.location.hash.indexOf('?');
    const searchStr =
      window.location.search ||
      (hashQueryIdx >= 0 ? window.location.hash.slice(hashQueryIdx) : '');
    const params = new URLSearchParams(searchStr);
    const rawEmail = (params.get('email') || params.get('inviteEmail') || '').trim().toLowerCase();
    const rawRole = (params.get('role') || '').trim().toLowerCase();
    const mode = (params.get('mode') || '').trim().toLowerCase();
    const isReset =
      mode === 'resetpassword' ||
      window.location.pathname.toLowerCase().includes('reset-password');
    const roleLabel =
      rawRole === 'super_admin'
        ? 'Super Admin'
        : rawRole === 'admin'
        ? 'Admin'
        : rawRole === 'editor'
        ? 'Editor'
        : rawRole === 'gate_scanner'
        ? 'Gate Scanner'
        : '';
    return {
      email: rawEmail.includes('@') ? rawEmail : '',
      role: roleLabel,
      isReset,
    };
  }, []);

  // Strict route & tab lockdown for Gate Scanner role:
  // Force-redirect any other CMS sub-route, query, hash, or tab attempt straight to QR Gate Scanner.
  useEffect(() => {
    if (!isGateScannerOnly) return;
    setActiveTab('gate_scanner');
    setPreviewOpen(false);
    setPublishDialogOpen(false);

    const enforceScannerUrl = () => {
      if (typeof window === 'undefined') return;
      const targetPath = '/admin/gate-scanner';
      if (
        window.location.pathname !== targetPath ||
        window.location.search !== '' ||
        window.location.hash !== ''
      ) {
        window.history.replaceState({}, '', targetPath);
      }
      setActiveTab('gate_scanner');
    };

    enforceScannerUrl();
    window.addEventListener('popstate', enforceScannerUrl);
    window.addEventListener('hashchange', enforceScannerUrl);
    return () => {
      window.removeEventListener('popstate', enforceScannerUrl);
      window.removeEventListener('hashchange', enforceScannerUrl);
    };
  }, [isGateScannerOnly]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [sidebarOpen]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3800);
  };

  const toggleAdminTheme = () => {
    setAdminDark((prev) => {
      const next = !prev;
      window.localStorage.setItem('marbs-admin-dark', String(next));
      return next;
    });
  };

  const themeVars: React.CSSProperties = adminDark
    ? ({
        '--adm-bg': '#0b0c10',
        '--adm-surface': '#13151b',
        '--adm-surface-2': '#1c1f28',
        '--adm-border': '#262a36',
        '--adm-ink': '#f3f4f6',
        '--adm-muted': '#9ca3af',
        '--adm-accent': '#f3f4f6',
        '--adm-accent-fg': '#0b0c10',
      } as React.CSSProperties)
    : ({
        '--adm-bg': '#f6f7f9',
        '--adm-surface': '#ffffff',
        '--adm-surface-2': '#f1f3f6',
        '--adm-border': '#e4e7ec',
        '--adm-ink': '#111827',
        '--adm-muted': '#6b7280',
        '--adm-accent': '#111827',
        '--adm-accent-fg': '#ffffff',
      } as React.CSSProperties);

  const fontStack: React.CSSProperties = {
    fontFamily: "'Plus Jakarta Sans', 'Hanken Grotesk', system-ui, sans-serif",
  };

  if (authLoading) {
    return (
      <div
        style={{ ...themeVars, ...fontStack }}
        className="min-h-screen flex items-center justify-center bg-[var(--adm-bg)] text-[var(--adm-ink)]"
      >
        <p className="font-mono text-xs uppercase tracking-widest text-[var(--adm-muted)]">
          Verifying administrator session…
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div
        style={{ ...themeVars, ...fontStack }}
        className="min-h-[100dvh] flex items-center justify-center bg-[var(--adm-bg)] text-[var(--adm-ink)] p-5 sm:p-6"
      >
        <div className="w-full max-w-md rounded-2xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-7 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--adm-muted)]">
              {inviteContext.role === 'Gate Scanner'
                ? 'Matia Anchalik Rongali Bihu Sanmilani · Gate Access'
                : 'Matia Anchalik Rongali Bihu Sanmilani CMS'}
            </p>
            <h1 className="text-xl font-semibold tracking-tight">
              {inviteContext.role === 'Gate Scanner' ? 'QR Gate Scanner Sign-In' : 'Administrator Sign-In'}
            </h1>
            <p className="text-xs leading-relaxed text-[var(--adm-muted)]">
              {inviteContext.role === 'Gate Scanner'
                ? 'Sign in with your authorized volunteer Google account to verify attendee QR passes at the Matia entry gate.'
                : 'Sign in with your authorized committee Google account to manage website content, tickets, media, social reels, and settings.'}
            </p>
          </div>

          {inviteContext.email && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300 space-y-0.5">
              <p className="font-semibold">
                Committee Invitation{inviteContext.role ? ` · ${inviteContext.role}` : ''}
              </p>
              <p className="text-[11px] opacity-90">
                Continue with Google using <span className="font-mono font-medium">{inviteContext.email}</span> to activate your CMS access automatically.
              </p>
            </div>
          )}

          {inviteContext.isReset && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
              This CMS signs in directly via your authorized Google account—no separate CMS password is required. Click Continue with Google below.
            </div>
          )}

          {authError && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-400">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={async () => {
              setAuthError(null);
              try {
                await signInWithGoogle(inviteContext.email || undefined);
              } catch (err) {
                setAuthError(formatFirebaseAuthError(err));
              }
            }}
            className="w-full rounded-xl bg-[var(--adm-accent)] px-4 py-3 text-sm font-medium text-[var(--adm-accent-fg)] hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
          >
            {signingIn ? 'Opening Google Sign-In…' : 'Continue with Google'}
          </button>

          <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 font-mono text-[10px] text-[var(--adm-muted)] flex flex-wrap items-center justify-between gap-2">
            <span>Host: {typeof window !== 'undefined' ? window.location.hostname : 'localhost'}</span>
            <span>Project: {FIREBASE_PROJECT_INFO.projectId}</span>
          </div>

          <div className="border-t border-[var(--adm-border)] pt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={onExitToPublic}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--adm-muted)] hover:text-[var(--adm-ink)] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Return to Public Website
            </button>
            <button
              type="button"
              onClick={toggleAdminTheme}
              className="rounded-lg p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
              aria-label="Toggle admin color scheme"
            >
              {adminDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthorizedStaff) {
    return (
      <div
        style={{ ...themeVars, ...fontStack }}
        className="min-h-screen flex items-center justify-center bg-[var(--adm-bg)] text-[var(--adm-ink)] p-6"
      >
        <div className="w-full max-w-md rounded-2xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-8 space-y-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-500/25 bg-red-500/10 text-red-600">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-semibold tracking-tight">Restricted Admin Access</h1>
            <p className="text-xs leading-relaxed text-[var(--adm-muted)]">
              The Google account <span className="font-mono text-[var(--adm-ink)]">{user.email}</span> is not authorized as an administrator for Matia Anchalik Rongali Bihu Sanmilani. Ask a Super Admin to authorize your email under Users & Roles.
            </p>
          </div>
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="rounded-lg bg-[var(--adm-accent)] px-4 py-2 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer"
            >
              Sign Out & Switch Account
            </button>
            <button
              type="button"
              onClick={onExitToPublic}
              className="rounded-lg border border-[var(--adm-border)] px-4 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
            >
              Back to Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  // STRICT ISOLATION: Dedicated standalone early-return shell for Gate Scanner role.
  // None of the CMS tabs, navigation items, widgets, stats, preview overlays, or publish controls are mounted in their DOM.
  if (isGateScannerOnly) {
    return (
      <div
        style={{ ...themeVars, ...fontStack }}
        className="min-h-[100dvh] flex bg-[var(--adm-bg)] text-[var(--adm-ink)]"
      >
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          />
        )}

        <aside
          className={`fixed lg:sticky top-0 left-0 z-50 flex h-[100dvh] max-h-[100dvh] w-64 shrink-0 flex-col overflow-hidden border-r border-[var(--adm-border)] bg-[var(--adm-surface)] transition-transform lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div
            className="shrink-0 flex min-h-14 items-center justify-between gap-2 border-b border-[var(--adm-border)] px-4 py-2.5"
            style={{ paddingTop: 'calc(0.625rem + env(safe-area-inset-top, 0px))' }}
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold leading-snug tracking-tight">
                Matia Anchalik Rongali Bihu Sanmilani
              </p>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Gate Scanner
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-1.5 text-[var(--adm-muted)] lg:hidden cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg bg-[var(--adm-accent)] px-3 py-2 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer"
            >
              <QrCode className="h-4 w-4 shrink-0" />
              <span>QR Gate Scanner</span>
            </button>
          </nav>

          <div
            className="shrink-0 border-t border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 pt-3 pb-6 space-y-2.5"
            style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
          >
            <div className="flex items-center gap-2.5 px-2 py-1">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Gate Scanner'}
                  className="h-7 w-7 shrink-0 rounded-full object-cover border border-[var(--adm-border)]"
                />
              ) : (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--adm-surface-2)] text-xs font-semibold">
                  {(user.displayName || user.email || 'G').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{user.displayName || 'Gate Scanner'}</p>
                <p className="truncate font-mono text-[10px] text-[var(--adm-muted)]">{user.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--adm-border)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--adm-border)] bg-[var(--adm-surface)]/95 backdrop-blur px-4 lg:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] lg:hidden cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--adm-ink)] truncate">
                <QrCode className="h-4 w-4 shrink-0" />
                <span className="truncate">QR Gate Scanner</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline truncate max-w-[180px] text-xs text-[var(--adm-muted)]">
                {user.displayName || user.email}
              </span>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 p-4 lg:p-8">
            <Suspense fallback={<AdminTabFallback />}>
              <GateScannerTab onToast={showToast} />
            </Suspense>
          </main>
        </div>

        {toast && (
          <div className="fixed bottom-5 right-5 z-[130] rounded-xl border border-[var(--adm-border)] bg-[var(--adm-ink)] px-4 py-2.5 text-xs font-medium text-[var(--adm-bg)] shadow-lg">
            {toast}
          </div>
        )}
      </div>
    );
  }

  // Role-gated navigation for CMS Staff (Editors, Admins, Super Admins):
  const visibleNavItems = ALL_NAV_ITEMS.filter((n) => {
    if (n.access === 'super_admin_only') return isSuperAdmin;
    if (n.access === 'admin_only') return canPublish && !isSuperAdmin;
    if (n.access === 'admin_or_higher') return canPublish;
    return true;
  });
  const allowedTabIds = new Set(visibleNavItems.map((n) => n.id));
  const safeActiveTab: AdminTabId = allowedTabIds.has(activeTab) ? activeTab : 'overview';
  const currentNav = visibleNavItems.find((n) => n.id === safeActiveTab) || visibleNavItems[0];

  const handleSaveTopBarDraft = async () => {
    try {
      await saveDraftSite(undefined, 'Saved working draft from top bar', safeActiveTab);
      showToast('Draft saved to Firestore.');
    } catch (err) {
      showToast(err instanceof Error ? `Save failed: ${err.message}` : 'Failed to save draft.');
    }
  };

  const handleConfirmPublish = async () => {
    setPublishError(null);
    try {
      const result = await publishDraftSite(
        publishNote.trim() || 'Published website update'
      );
      setPublishNote('');
      setPublishDialogOpen(false);
      showToast(
        result.publishedItems > 0
          ? `Published v${result.version} live (including ${result.publishedItems} draft item${result.publishedItems === 1 ? '' : 's'})!`
          : `Published v${result.version} live to the website!`
      );
    } catch (err) {
      let friendly = 'Failed to publish changes. Please try again.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message);
          friendly = parsed.error || err.message;
        } catch {
          friendly = err.message;
        }
      }
      setPublishError(friendly);
    }
  };

  return (
    <div
      style={{ ...themeVars, ...fontStack }}
      className="min-h-screen flex bg-[var(--adm-bg)] text-[var(--adm-ink)]"
    >
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      {/* Left Sidebar (256px) — uses 100dvh + flex-col + safe-area footer so Sign Out stays visible above mobile browser bars */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 flex h-[100dvh] max-h-[100dvh] w-64 shrink-0 flex-col overflow-hidden border-r border-[var(--adm-border)] bg-[var(--adm-surface)] transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div
          className="shrink-0 flex min-h-14 items-center justify-between gap-2 border-b border-[var(--adm-border)] px-4 py-2.5"
          style={{ paddingTop: 'calc(0.625rem + env(safe-area-inset-top, 0px))' }}
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold leading-snug tracking-tight">
              Matia Anchalik Rongali Bihu Sanmilani CMS
            </p>
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
              {staffRole?.replace('_', ' ')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-[var(--adm-muted)] lg:hidden cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = safeActiveTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(isGateScannerOnly ? 'gate_scanner' : item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--adm-accent)] text-[var(--adm-accent-fg)]'
                    : 'text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] hover:text-[var(--adm-ink)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div
          className="shrink-0 border-t border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 pt-3 pb-6 space-y-2.5"
          style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className="flex items-center gap-2.5 px-2 py-1">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Staff'}
                className="h-7 w-7 shrink-0 rounded-full object-cover border border-[var(--adm-border)]"
              />
            ) : (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--adm-surface-2)] text-xs font-semibold">
                {(user.displayName || user.email || 'S').slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{user.displayName || 'Staff'}</p>
              <p className="truncate font-mono text-[10px] text-[var(--adm-muted)]">{user.email}</p>
            </div>
          </div>

          {isGateScannerOnly ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--adm-border)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onExitToPublic}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--adm-border)] px-2.5 py-2 text-[11px] font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3" /> Live Site
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--adm-border)] px-2.5 py-2 text-[11px] font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
              >
                <LogOut className="h-3 w-3" /> Sign Out
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--adm-border)] bg-[var(--adm-surface)]/95 backdrop-blur px-4 lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[var(--adm-muted)] truncate">
              {!isGateScannerOnly && (
                <>
                  <span className="hidden sm:inline">Admin</span>
                  <span className="hidden sm:inline">/</span>
                </>
              )}
              <span className="font-semibold text-[var(--adm-ink)] truncate">
                {isGateScannerOnly ? 'QR Gate Scanner' : currentNav.label}
              </span>
            </div>
            {!isGateScannerOnly && (hasUnpublishedChanges || hasUnsavedLocalEdits) && (
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-700 dark:text-amber-400">
                {hasUnsavedLocalEdits
                  ? 'Unsaved Edits'
                  : `Unpublished Draft (${draftVsLiveDiffs.length + pendingDraftItemsCount})`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isGateScannerOnly ? (
              <>
                <span className="hidden sm:inline truncate max-w-[180px] text-xs text-[var(--adm-muted)]">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('analytics')}
                  title="Open Visitor Analytics Dashboard"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors cursor-pointer"
                >
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  <span className="tabular-nums">{livePresence.liveCount}</span>
                  <span className="hidden md:inline">Live Watching</span>
                </button>

                <button
                  type="button"
                  onClick={toggleAdminTheme}
                  className="rounded-lg border border-[var(--adm-border)] p-2 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] hover:text-[var(--adm-ink)] cursor-pointer"
                  aria-label="Toggle dashboard light/dark theme"
                >
                  {adminDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                </button>

                {hasUnsavedLocalEdits && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveTopBarDraft()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Save Draft</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Live Preview</span>
                </button>

                {canPublish && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setPublishError(null);
                      setPublishDialogOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{saving ? 'Publishing…' : 'Publish Changes'}</span>
                  </button>
                )}
              </>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 lg:p-8">
          <Suspense fallback={<AdminTabFallback />}>
            {isGateScannerOnly ? (
              <GateScannerTab onToast={showToast} />
            ) : (
              <>
                {safeActiveTab === 'overview' && (
                  <OverviewTab
                    onNavigateTab={(t) => setActiveTab(t as AdminTabId)}
                    onOpenPreview={() => setPreviewOpen(true)}
                    onRequestPublish={() => {
                      setPublishError(null);
                      setPublishDialogOpen(true);
                    }}
                    onToast={showToast}
                  />
                )}
                {safeActiveTab === 'analytics' && (
                  <VisitorAnalyticsTab livePresence={livePresence} onToast={showToast} />
                )}
                {safeActiveTab === 'content' && <ContentTab onToast={showToast} />}
                {safeActiveTab === 'tickets_designer' && <TicketsDesignerTab onToast={showToast} />}
                {safeActiveTab === 'ticket_bookings' && <TicketBookingsTab onToast={showToast} />}
                {safeActiveTab === 'gate_scanner' && <GateScannerTab onToast={showToast} />}
                {safeActiveTab === 'media' && <MediaLibraryTab onToast={showToast} />}
                {safeActiveTab === 'social' && <SocialTab onToast={showToast} />}
                {safeActiveTab === 'layout' && <LayoutTab onToast={showToast} />}
                {safeActiveTab === 'settings' && <SettingsTab onToast={showToast} />}
                {safeActiveTab === 'users' && canPublish && <UsersTab onToast={showToast} />}
                {safeActiveTab === 'revisions' && canPublish && !isSuperAdmin && (
                  <RevisionsPanel onToast={showToast} standalone />
                )}
                {safeActiveTab === 'logs' && isSuperAdmin && <ActivityLogsTab onToast={showToast} />}
              </>
            )}
          </Suspense>
        </main>
      </div>

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[130] rounded-xl border border-[var(--adm-border)] bg-[var(--adm-ink)] px-4 py-2.5 text-xs font-medium text-[var(--adm-bg)] shadow-lg">
          {toast}
        </div>
      )}

      {/* Full-Screen Live Draft Preview Overlay */}
      {!isGateScannerOnly && previewOpen && (
        <div className="fixed inset-0 z-[115] flex flex-col bg-black/80 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-4 border-b border-white/15 bg-[#111318] px-4 py-2.5 text-white">
            <div className="flex items-center gap-3">
              <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] uppercase text-amber-300">
                Live Draft Preview
              </span>
              <span className="hidden sm:inline text-xs text-white/70">
                Previewing your latest edits before pushing live
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-lg border border-white/15 bg-white/5 p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs cursor-pointer ${
                    previewDevice === 'desktop' ? 'bg-white text-black font-medium' : 'text-white/70'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" /> Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs cursor-pointer ${
                    previewDevice === 'mobile' ? 'bg-white text-black font-medium' : 'text-white/70'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" /> Mobile
                </button>
              </div>

              {canPublish && (
                <button
                  type="button"
                  onClick={() => {
                    setPreviewOpen(false);
                    setPublishError(null);
                    setPublishDialogOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-black hover:bg-emerald-400 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" /> Publish Now
                </button>
              )}

              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-lg border border-white/20 px-3 py-1.5 text-xs font-medium hover:bg-white/10 cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto flex justify-center bg-[#090a0d] p-0 sm:p-4">
            <div
              className={`h-full overflow-y-auto bg-[var(--bg)] shadow-2xl transition-all ${
                previewDevice === 'mobile'
                  ? 'w-[390px] rounded-2xl border border-white/20'
                  : 'w-full rounded-xl border border-white/10'
              }`}
            >
              {renderDraftPreview()}
            </div>
          </div>
        </div>
      )}

      {/* Publish Confirmation Dialog with clear error reporting & diff summary */}
      {!isGateScannerOnly && publishDialogOpen && (
        <div
          className="fixed inset-0 z-[125] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-ink)] shadow-2xl overflow-hidden">
            <div className="p-5 space-y-3">
              <h3 className="text-base font-semibold tracking-tight">Publish Changes to Live Website?</h3>
              <p className="text-xs leading-relaxed text-[var(--adm-muted)]">
                All current edits across Content, Social Media, Layout, and Settings
                {pendingDraftItemsCount > 0
                  ? ` — plus ${pendingDraftItemsCount} pending draft item${pendingDraftItemsCount === 1 ? '' : 's'} —`
                  : ''}{' '}
                will be saved and published immediately to the live public website.
              </p>

              {draftVsLiveDiffs.length > 0 && (
                <div className="max-h-48 overflow-y-auto rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)]">
                  <div className="border-b border-[var(--adm-border)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
                    {draftVsLiveDiffs.length} Field Change{draftVsLiveDiffs.length === 1 ? '' : 's'} Ready to Publish
                  </div>
                  <div className="divide-y divide-[var(--adm-border)]">
                    {draftVsLiveDiffs.map((d, i) => (
                      <div key={`${d.field}-${i}`} className="px-3 py-2 text-[11px] space-y-0.5">
                        <p className="font-mono font-semibold text-[var(--adm-ink)]">{d.field}</p>
                        <p className="text-red-600 dark:text-red-400 line-through break-all">Live: {d.before}</p>
                        <p className="text-emerald-600 dark:text-emerald-400 break-all">Draft: {d.after}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <input
                type="text"
                value={publishNote}
                onChange={(e) => setPublishNote(e.target.value)}
                placeholder="Optional release note (e.g. Updated 51st Bihu schedule)"
                className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
              />
              {publishError && (
                <div className="rounded-lg border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400 break-words">
                  <strong>Publish failed:</strong> {publishError}
                </div>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 px-5 py-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => setPublishDialogOpen(false)}
                className="rounded-lg border border-[var(--adm-border)] px-3.5 py-2 text-xs font-medium cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleConfirmPublish()}
                className="rounded-lg bg-[var(--adm-accent)] px-4 py-2 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Publishing…' : 'Confirm & Publish Live'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
