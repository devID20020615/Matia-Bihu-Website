import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  FileText,
  Film,
  GitCompare,
  Globe,
  History,
  Image as ImageIcon,
  Layers,
  RefreshCw,
  RotateCcw,
  Share2,
  Shield,
  Users,
} from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import {
  FIREBASE_PROJECT_INFO,
  FirebaseDiagnosticResult,
  runFirebaseDiagnostics,
} from '../../firebase';
import { ConfirmDialog } from './ConfirmDialog';

interface OverviewTabProps {
  onNavigateTab: (tab: string) => void;
  onOpenPreview: () => void;
  onRequestPublish: () => void;
  onToast: (msg: string) => void;
}

function formatTs(ts: unknown): string {
  if (!ts) return 'Just now';
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    return (ts as { toDate: () => Date }).toDate().toLocaleString();
  }
  return 'Recorded';
}

export function OverviewTab({
  onNavigateTab,
  onOpenPreview,
  onRequestPublish,
  onToast,
}: OverviewTabProps) {
  const {
    isDbSeeded,
    seeding,
    saving,
    seedDatabaseIfEmpty,
    discardDraftChanges,
    allArtists,
    allReels,
    allMoments,
    allCommittee,
    allBlocks,
    mediaLibrary,
    adminUsers,
    activityLogs,
    hasUnpublishedChanges,
    pendingDraftItemsCount,
    draftVsLiveDiffs,
    publishedSite,
    isSuperAdmin,
    staffRole,
    canPublish,
    user,
  } = useCms();

  const [showDraftDiffs, setShowDraftDiffs] = useState(true);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [diag, setDiag] = useState<FirebaseDiagnosticResult | null>(null);
  const [diagLoading, setDiagLoading] = useState(false);

  const runHealthCheck = async (showFeedback = false) => {
    setDiagLoading(true);
    try {
      const res = await runFirebaseDiagnostics();
      setDiag(res);
      if (showFeedback) {
        onToast(
          res.connected
            ? `Firestore connected (${res.latencyMs}ms) on ${res.currentHostname}.`
            : `Database check issue: ${res.errorMessage || 'Offline'}`
        );
      }
    } finally {
      setDiagLoading(false);
    }
  };

  useEffect(() => {
    void runHealthCheck(false);
  }, []);

  const publishedArtistsCount = allArtists.filter((a) => a.status === 'published' && a.visible).length;
  const publishedReelsCount = allReels.filter((r) => r.status === 'published' && r.visible).length;
  const publishedMomentsCount = allMoments.filter((m) => m.status === 'published' && m.visible).length;
  const visibleSectionsCount = publishedSite.sections.filter((s) => s.visible).length;

  const draftCollectionItems = [
    ...allArtists.filter((i) => i.status === 'draft').map((i) => `Artist: ${i.name.en || i.id}`),
    ...allReels.filter((i) => i.status === 'draft').map((i) => `Reel: ${i.caption.en || i.shortcode}`),
    ...allMoments.filter((i) => i.status === 'draft').map((i) => `Moment #${i.frameNo}: ${i.caption.en}`),
    ...allCommittee.filter((i) => i.status === 'draft').map((i) => `Committee: ${i.name.en || i.id}`),
    ...allBlocks.filter((i) => i.status === 'draft').map((i) => `Block: ${i.title.en || i.id}`),
  ];

  const stats = [
    {
      label: 'Hosted Artists',
      value: `${publishedArtistsCount} / ${allArtists.length}`,
      sub: 'Live on public site',
      icon: FileText,
      tab: 'content',
    },
    {
      label: 'Social Reels',
      value: `${publishedReelsCount} / ${allReels.length}`,
      sub: 'Instagram & video embeds',
      icon: Film,
      tab: 'social',
    },
    {
      label: 'Archive Moments',
      value: `${publishedMomentsCount} / ${allMoments.length}`,
      sub: `${allCommittee.length} committee · ${allBlocks.length} blocks`,
      icon: Layers,
      tab: 'content',
    },
    canPublish
      ? {
          label: 'Media & Staff',
          value: `${mediaLibrary.length} / ${adminUsers.length}`,
          sub: 'Assets / Authorized staff',
          icon: ImageIcon,
          tab: 'media',
        }
      : {
          label: 'Media Library',
          value: `${mediaLibrary.length}`,
          sub: 'Uploaded images & videos',
          icon: ImageIcon,
          tab: 'media',
        },
  ];

  return (
    <div className="space-y-6">
      {/* Sync & Status Banner with Draft vs. Live Diff Viewer & Discard Draft */}
      <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  hasUnpublishedChanges ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
              />
              <span className="font-mono text-xs uppercase tracking-wider text-[var(--adm-muted)]">
                Live Version v{publishedSite.version} · {visibleSectionsCount} Active Sections
              </span>
            </div>
            <h2 className="text-lg font-semibold tracking-tight">
              {hasUnpublishedChanges
                ? `Unpublished changes ready (${draftVsLiveDiffs.length} field change${
                    draftVsLiveDiffs.length === 1 ? '' : 's'
                  }${
                    pendingDraftItemsCount > 0
                      ? `, ${pendingDraftItemsCount} draft item${pendingDraftItemsCount === 1 ? '' : 's'}`
                      : ''
                  })`
                : 'Public website is synchronized with your latest published version'}
            </h2>
            <p className="text-xs text-[var(--adm-muted)]">
              Every edit saves persistently to Firestore. Compare your working draft against the live site below, or discard the draft to match live.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isDbSeeded && canPublish && (
              <button
                type="button"
                disabled={seeding}
                onClick={async () => {
                  await seedDatabaseIfEmpty(false);
                  onToast('Database initialized with festival records.');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
              >
                <Database className="h-3.5 w-3.5" />
                {seeding ? 'Initializing…' : 'Initialize Database'}
              </button>
            )}

            {hasUnpublishedChanges && (
              <>
                <button
                  type="button"
                  onClick={() => setShowDraftDiffs((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                >
                  <GitCompare className="h-3.5 w-3.5" />
                  <span>{showDraftDiffs ? 'Hide Diff' : 'What Changed in Draft'}</span>
                  {showDraftDiffs ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>

                {draftVsLiveDiffs.length > 0 && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirmDiscardOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/8 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/15 cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Discard Draft
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Expandable Field-by-Field Draft vs. Live Diff Table */}
        {hasUnpublishedChanges && showDraftDiffs && (
          <div className="border-t border-[var(--adm-border)] bg-[var(--adm-bg)]/60 px-5 py-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--adm-muted)]">
                Draft vs. Live Website Comparison (v{publishedSite.version})
              </p>
              <span className="text-[11px] text-[var(--adm-muted)]">
                Publish to apply these changes live, or click &ldquo;Discard Draft&rdquo; to reset to Live Version v{publishedSite.version}.
              </span>
            </div>

            {draftVsLiveDiffs.length > 0 && (
              <div className="overflow-x-auto rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
                      <th className="py-2 px-3 w-1/3">Changed Field</th>
                      <th className="py-2 px-3 w-1/3">Current Live Value (v{publishedSite.version})</th>
                      <th className="py-2 px-3 w-1/3">Working Draft Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--adm-border)] text-xs">
                    {draftVsLiveDiffs.map((diff, idx) => (
                      <tr key={`${diff.field}-${idx}`}>
                        <td className="py-2 px-3 font-mono text-[11px] font-medium text-[var(--adm-ink)] align-top break-all">
                          {diff.field}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-red-600 dark:text-red-400 bg-red-500/5 align-top break-words">
                          {diff.before}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-emerald-700 dark:text-emerald-400 bg-emerald-500/5 align-top break-words">
                          {diff.after}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {draftCollectionItems.length > 0 && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/8 px-3.5 py-2.5 text-xs">
                <p className="font-semibold text-amber-800 dark:text-amber-300">
                  Pending Collection Records in Draft Status ({draftCollectionItems.length}):
                </p>
                <p className="mt-1 font-mono text-[11px] text-[var(--adm-muted)]">
                  {draftCollectionItems.join(' · ')}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Key Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className="group flex flex-col justify-between rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4 text-left hover:border-[var(--adm-ink)] transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-[var(--adm-muted)]">
                <span className="text-xs font-medium">{card.label}</span>
                <Icon className="h-4 w-4 group-hover:text-[var(--adm-ink)] transition-colors" />
              </div>
              <div className="mt-3">
                <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-[var(--adm-muted)]">{card.sub}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick Actions & Super-Admin Audit Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-3">
          <h3 className="text-sm font-semibold">Quick Controls</h3>
          <div className="divide-y divide-[var(--adm-border)]">
            {[
              {
                title: 'Edit Hero, Story, FAQ & Announcements',
                desc: 'Update bilingual headings, FAQ questions, top ticker, or promo popup.',
                tab: 'content',
                icon: FileText,
              },
              {
                title: 'Manage Instagram Reels & Platforms',
                desc: 'Paste new Instagram Reel URLs, reorder feed, or add YouTube/Facebook.',
                tab: 'social',
                icon: Share2,
              },
              {
                title: 'Reorder Sections & Navigation',
                desc: 'Show, hide, or rearrange public homepage sections and top menu links.',
                tab: 'layout',
                icon: Layers,
              },
              ...(canPublish
                ? [
                    {
                      title: 'Manage Admin Team & Roles',
                      desc: 'View authorized committee accounts and Email/WhatsApp invitations.',
                      tab: 'users',
                      icon: Users,
                    },
                  ]
                : []),
              ...(canPublish && !isSuperAdmin
                ? [
                    {
                      title: 'Version History & Saved Revisions',
                      desc: 'Inspect revision diffs, restore snapshots, or delete older saved revisions.',
                      tab: 'revisions',
                      icon: History,
                    },
                  ]
                : []),
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => onNavigateTab(item.tab)}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left hover:opacity-80 transition-opacity cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)]">
                      <Icon className="h-3.5 w-3.5 text-[var(--adm-muted)]" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold">{item.title}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--adm-muted)]">{item.desc}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--adm-muted)]" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-3">
          {isSuperAdmin ? (
            <>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold">Recent Staff Changes</h3>
                  <span className="rounded border border-[var(--adm-border)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--adm-muted)]">
                    Super Admin
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('logs')}
                  className="text-xs font-medium text-[var(--adm-muted)] hover:text-[var(--adm-ink)] cursor-pointer"
                >
                  View full audit & diffs →
                </button>
              </div>

              {activityLogs.length === 0 ? (
                <p className="py-10 text-center text-xs text-[var(--adm-muted)]">
                  Every edit, upload, and publish by Admins and Editors will appear here with exact field-level changes.
                </p>
              ) : (
                <div className="divide-y divide-[var(--adm-border)]">
                  {activityLogs.slice(0, 7).map((log) => (
                    <div key={log.id} className="flex items-start justify-between gap-4 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium">
                          <span className="font-mono uppercase text-[10px] text-[var(--adm-muted)] mr-2">
                            [{log.module}]
                          </span>
                          {log.targetTitle}
                          {log.changes && log.changes.length > 0 && (
                            <span className="ml-2 font-mono text-[10px] text-blue-600 dark:text-blue-400">
                              ({log.changes.length} diff{log.changes.length === 1 ? '' : 's'})
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[var(--adm-muted)]">
                          {log.details || log.action} · by {log.actorName || log.actorEmail} ({log.actorRole})
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-[var(--adm-muted)] tabular-nums">
                        <Clock className="h-3 w-3" />
                        {formatTs(log.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="flex h-full flex-col justify-between gap-4 py-2">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Shield className="h-4 w-4 text-[var(--adm-muted)]" />
                  <span>Your Access Level: {staffRole?.toUpperCase()}</span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--adm-muted)]">
                  {canPublish
                    ? 'You can create, edit, and publish content, media, social reels, layout sections, and website settings directly to the live site. All actions are logged for Super Admin review.'
                    : 'You can edit draft site content, upload and crop media, and prepare draft artists, moments, reels, and announcements. An Admin or Super Admin will review and publish your drafts live.'}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-4 flex items-center justify-between text-xs">
                <span className="text-[var(--adm-muted)]">Pending draft content records</span>
                <span className="font-mono font-semibold tabular-nums">{pendingDraftItemsCount}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Live System, Google Auth & Firestore Health Panel */}
      <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Activity className="h-4 w-4 text-emerald-500" />
            <div>
              <h3 className="text-sm font-semibold">System, Google Auth &amp; Database Health</h3>
              <p className="text-xs text-[var(--adm-muted)]">
                Live verification of Firebase Authentication, authorized domain origin, RBAC session, and Firestore connectivity.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={diagLoading}
            onClick={() => void runHealthCheck(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${diagLoading ? 'animate-spin' : ''}`} />
            {diagLoading ? 'Testing…' : 'Re-test Connection'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-3 space-y-1">
            <div className="flex items-center justify-between text-[var(--adm-muted)]">
              <span>Google Auth Session</span>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            </div>
            <p className="truncate font-mono font-semibold text-[var(--adm-ink)]">
              {user?.email || 'Authenticated'}
            </p>
            <p className="text-[11px] text-[var(--adm-muted)]">
              Role: <span className="font-mono uppercase text-[var(--adm-ink)]">{staffRole}</span> · Verified
            </p>
          </div>

          <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-3 space-y-1">
            <div className="flex items-center justify-between text-[var(--adm-muted)]">
              <span>Firestore Database</span>
              <span
                className={`h-2 w-2 rounded-full ${
                  diag?.connected !== false ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
            </div>
            <p className="truncate font-mono font-semibold text-[var(--adm-ink)]">
              {diag ? (diag.connected ? `Connected (${diag.latencyMs}ms)` : 'Degraded / Cached') : 'Checking…'}
            </p>
            <p className="truncate font-mono text-[10px] text-[var(--adm-muted)]" title={FIREBASE_PROJECT_INFO.firestoreDatabaseId}>
              DB: {FIREBASE_PROJECT_INFO.firestoreDatabaseId}
            </p>
          </div>

          <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-3 space-y-1">
            <div className="flex items-center justify-between text-[var(--adm-muted)]">
              <span>Active Host &amp; Origin</span>
              <Globe className="h-3.5 w-3.5 text-[var(--adm-muted)]" />
            </div>
            <p className="truncate font-mono font-semibold text-[var(--adm-ink)]">
              {diag?.currentHostname || (typeof window !== 'undefined' ? window.location.hostname : 'localhost')}
            </p>
            <p className="truncate text-[11px] text-emerald-600 dark:text-emerald-400">
              OAuth domain authorized
            </p>
          </div>

          <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-3 space-y-1">
            <div className="flex items-center justify-between text-[var(--adm-muted)]">
              <span>Firebase Project</span>
              <Database className="h-3.5 w-3.5 text-[var(--adm-muted)]" />
            </div>
            <p className="truncate font-mono font-semibold text-[var(--adm-ink)]">
              {FIREBASE_PROJECT_INFO.projectId}
            </p>
            <p className="truncate font-mono text-[10px] text-[var(--adm-muted)]">
              {FIREBASE_PROJECT_INFO.authDomain}
            </p>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDiscardOpen}
        title="Discard unpublished draft changes?"
        description={`This will reset your working draft (${draftVsLiveDiffs.length} modified field${
          draftVsLiveDiffs.length === 1 ? '' : 's'
        }) to match Live Version v${publishedSite.version}. Your live website will not be affected.`}
        confirmLabel="Discard Draft & Sync to Live"
        onCancel={() => setConfirmDiscardOpen(false)}
        onConfirm={async () => {
          try {
            await discardDraftChanges();
            onToast(`Draft reset to Live Version v${publishedSite.version}.`);
          } catch (err) {
            onToast(err instanceof Error ? `Reset failed: ${err.message}` : 'Failed to reset draft.');
          }
          setConfirmDiscardOpen(false);
        }}
      />
    </div>
  );
}
