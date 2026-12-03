import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GitCompare,
  History,
  Lock,
  RotateCcw,
  Shield,
  Trash2,
} from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { SiteRevisionRecord } from '../../types/cms';
import { ConfirmDialog } from './ConfirmDialog';

interface RevisionsPanelProps {
  onToast: (msg: string) => void;
  standalone?: boolean;
}

function formatDate(ts: unknown): string {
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

export function RevisionsPanel({ onToast, standalone = false }: RevisionsPanelProps) {
  const {
    revisions,
    publishedSite,
    draftVsLiveDiffs,
    pendingDraftItemsCount,
    hasUnpublishedChanges,
    discardDraftChanges,
    restoreRevision,
    deleteRevision,
    deleteAllRevisions,
    computeSnapshotDiffs,
    canPublish,
    saving,
  } = useCms();

  const [expandedRevId, setExpandedRevId] = useState<string | null>(null);
  const [showDraftVsLive, setShowDraftVsLive] = useState(false);
  const [confirmDiscardDraft, setConfirmDiscardDraft] = useState(false);

  const [restoreTarget, setRestoreTarget] = useState<{
    rev: SiteRevisionRecord;
    publishNow: boolean;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SiteRevisionRecord | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  if (!canPublish) {
    return (
      <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-10 text-center space-y-3">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--adm-border)] bg-[var(--adm-bg)] text-[var(--adm-muted)]">
          <Lock className="h-5 w-5" />
        </div>
        <h2 className="text-base font-semibold">Admin or Super Admin Access Required</h2>
        <p className="mx-auto max-w-md text-xs text-[var(--adm-muted)]">
          Published version snapshots and draft rollbacks are restricted to Admins and Super Admins.
        </p>
      </div>
    );
  }

  return (
    <div className={standalone ? 'space-y-6' : 'space-y-4'}>
      {standalone && (
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight">Version History & Saved Revisions</h2>
            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--adm-muted)]">
              <Shield className="h-3 w-3" /> Super Admin & Admin
            </span>
          </div>
          <p className="text-xs text-[var(--adm-muted)] mt-0.5">
            Compare field-by-field changes across published versions, inspect what is currently in your working draft, or restore/delete revisions.
          </p>
        </div>
      )}

      {/* Working Draft vs. Live Status Card */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                hasUnpublishedChanges ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            <div>
              <p className="text-xs font-semibold">
                {hasUnpublishedChanges
                  ? `Working Draft has ${draftVsLiveDiffs.length} field difference${
                      draftVsLiveDiffs.length === 1 ? '' : 's'
                    } vs. Live Version v${publishedSite.version}${
                      pendingDraftItemsCount > 0 ? ` (+${pendingDraftItemsCount} draft item(s))` : ''
                    }`
                  : `Working Draft matches Live Version v${publishedSite.version} (No unpublished changes)`}
              </p>
              <p className="text-[11px] text-[var(--adm-muted)]">
                Deleting saved revisions below only clears historical restore points; use &ldquo;Discard Draft&rdquo; to reset your active draft to the live site.
              </p>
            </div>
          </div>

          {hasUnpublishedChanges && (
            <div className="flex flex-wrap items-center gap-2">
              {draftVsLiveDiffs.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowDraftVsLive((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                  >
                    <GitCompare className="h-3 w-3" />
                    <span>{showDraftVsLive ? 'Hide Draft Diff' : 'What is in Draft'}</span>
                    {showDraftVsLive ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirmDiscardDraft(true)}
                    className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/8 px-2.5 py-1 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/15 cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="h-3 w-3" /> Discard Draft
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {hasUnpublishedChanges && showDraftVsLive && draftVsLiveDiffs.length > 0 && (
          <div className="border-t border-[var(--adm-border)] bg-[var(--adm-bg)]/60 px-5 py-3.5">
            <div className="overflow-x-auto rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
                    <th className="py-2 px-3 w-1/3">Field</th>
                    <th className="py-2 px-3 w-1/3">Current Live (v{publishedSite.version})</th>
                    <th className="py-2 px-3 w-1/3">Unpublished Working Draft</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--adm-border)] text-xs">
                  {draftVsLiveDiffs.map((diff, i) => (
                    <tr key={`${diff.field}-${i}`}>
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
          </div>
        )}
      </section>

      {/* Published Revisions List with Field-by-Field Diffs */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--adm-border)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[var(--adm-muted)]" />
            <h3 className="text-sm font-semibold">Published Revisions ({revisions.length})</h3>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[11px] text-[var(--adm-muted)]">
              Click &ldquo;What Changed&rdquo; on any revision to inspect its field-level changes
            </span>
            {revisions.length > 0 && (
              <button
                type="button"
                disabled={saving}
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/8 px-2.5 py-1 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/15 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="h-3 w-3" /> Delete All
              </button>
            )}
          </div>
        </div>

        {revisions.length === 0 ? (
          <p className="p-6 text-center text-xs text-[var(--adm-muted)]">
            No published snapshots recorded yet. Publish a draft to create your first restore point.
          </p>
        ) : (
          <div className="divide-y divide-[var(--adm-border)]">
            {revisions.map((rev, idx) => {
              const olderRev = revisions[idx + 1] || null;
              const diffsFromOlder = olderRev
                ? computeSnapshotDiffs(olderRev.snapshot, rev.snapshot)
                : [];
              const diffsVsLive = computeSnapshotDiffs(publishedSite, rev.snapshot);
              const isCurrentLive =
                rev.snapshot?.version === publishedSite.version || diffsVsLive.length === 0;
              const isExpanded = expandedRevId === rev.id;
              const activeDiffs = olderRev ? diffsFromOlder : diffsVsLive;

              return (
                <div key={rev.id} className="px-5 py-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded border border-[var(--adm-border)] bg-[var(--adm-bg)] px-1.5 py-0.5 font-mono text-[11px] font-semibold">
                          v{rev.snapshot?.version || 1}
                        </span>
                        <p className="text-sm font-medium">{rev.label}</p>
                        {isCurrentLive && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" /> Current Live
                          </span>
                        )}
                        {olderRev ? (
                          <span className="rounded-md border border-blue-500/25 bg-blue-500/10 px-2 py-0.5 font-mono text-[10px] text-blue-700 dark:text-blue-300">
                            {diffsFromOlder.length} change{diffsFromOlder.length === 1 ? '' : 's'} vs v
                            {olderRev.snapshot?.version || 1}
                          </span>
                        ) : (
                          <span className="rounded-md border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--adm-muted)]">
                            Initial / Base Snapshot
                          </span>
                        )}
                        {!isCurrentLive && diffsVsLive.length > 0 && (
                          <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-700 dark:text-amber-300">
                            {diffsVsLive.length} diff{diffsVsLive.length === 1 ? '' : 's'} from Live v
                            {publishedSite.version}
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-[11px] text-[var(--adm-muted)]">
                        published by {rev.publishedByEmail} · {formatDate(rev.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedRevId(isExpanded ? null : rev.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                      >
                        <GitCompare className="h-3 w-3" />
                        <span>{isExpanded ? 'Hide Changes' : 'What Changed'}</span>
                        {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => setRestoreTarget({ rev, publishNow: false })}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="h-3 w-3" /> Load into Draft
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => setRestoreTarget({ rev, publishNow: true })}
                        className="rounded-md bg-[var(--adm-accent)] px-2.5 py-1.5 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
                      >
                        Restore Live
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => setDeleteTarget(rev)}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] px-2.5 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 hover:border-red-500/30 cursor-pointer disabled:opacity-50"
                        title="Permanently delete this saved revision"
                      >
                        <Trash2 className="h-3 w-3" /> Delete
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--adm-muted)]">
                        <span className="font-mono uppercase">
                          {olderRev
                            ? `Changes introduced in v${rev.snapshot?.version || 1} (compared to v${
                                olderRev.snapshot?.version || 1
                              })`
                            : `Comparison against current Live Website (v${publishedSite.version})`}
                        </span>
                        <span>
                          Active Sections in Snapshot:{' '}
                          {(rev.snapshot?.sections || []).filter((s) => s.visible).length}
                        </span>
                      </div>

                      {activeDiffs.length === 0 ? (
                        <p className="text-xs text-[var(--adm-muted)] py-2">
                          {olderRev
                            ? 'No site_state field differences from the previous revision (likely published to promote draft collection records).'
                            : 'This revision matches the current live website state.'}
                        </p>
                      ) : (
                        <div className="overflow-x-auto rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)]">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
                                <th className="py-2 px-3 w-1/3">Field</th>
                                <th className="py-2 px-3 w-1/3">
                                  {olderRev
                                    ? `Previous (v${olderRev.snapshot?.version || 1})`
                                    : `Current Live (v${publishedSite.version})`}
                                </th>
                                <th className="py-2 px-3 w-1/3">
                                  This Revision (v{rev.snapshot?.version || 1})
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--adm-border)] text-xs">
                              {activeDiffs.map((diff, i) => (
                                <tr key={`${diff.field}-${i}`}>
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
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmDiscardDraft}
        title="Discard unpublished draft changes?"
        description={`Reset your current working draft (${draftVsLiveDiffs.length} field difference${
          draftVsLiveDiffs.length === 1 ? '' : 's'
        }) to match Live Version v${publishedSite.version}?`}
        confirmLabel="Discard Draft & Sync to Live"
        onCancel={() => setConfirmDiscardDraft(false)}
        onConfirm={async () => {
          try {
            await discardDraftChanges();
            onToast(`Draft synced to Live Version v${publishedSite.version}.`);
          } catch (err) {
            onToast(err instanceof Error ? `Reset failed: ${err.message}` : 'Failed to reset draft.');
          }
          setConfirmDiscardDraft(false);
        }}
      />

      <ConfirmDialog
        open={Boolean(restoreTarget)}
        title={restoreTarget?.publishNow ? 'Restore revision directly to live site?' : 'Load revision into Draft?'}
        description={`Snapshot "${restoreTarget?.rev.label || ''}" will replace your current ${
          restoreTarget?.publishNow ? 'published live website and draft' : 'working draft'
        }.`}
        confirmLabel={restoreTarget?.publishNow ? 'Restore Live' : 'Load into Draft'}
        tone="primary"
        onCancel={() => setRestoreTarget(null)}
        onConfirm={async () => {
          if (restoreTarget) {
            try {
              await restoreRevision(restoreTarget.rev, restoreTarget.publishNow);
              onToast(
                restoreTarget.publishNow
                  ? 'Revision restored and published live.'
                  : 'Revision loaded into Draft.'
              );
            } catch (err) {
              onToast(err instanceof Error ? `Restore failed: ${err.message}` : 'Failed to restore revision.');
            }
          }
          setRestoreTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete saved revision?"
        description={`Permanently remove "${deleteTarget?.label || ''}" (v${
          deleteTarget?.snapshot?.version || 1
        }) from revision history? This does not affect your current live website.`}
        confirmLabel="Delete Revision"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            try {
              await deleteRevision(deleteTarget);
              onToast(`Deleted revision v${deleteTarget.snapshot?.version || 1}.`);
            } catch (err) {
              onToast(err instanceof Error ? `Delete failed: ${err.message}` : 'Failed to delete revision.');
            }
          }
          setDeleteTarget(null);
        }}
      />

      <ConfirmDialog
        open={confirmClearAll}
        title={`Delete all ${revisions.length} saved revisions?`}
        description="This will permanently clear all saved rollback snapshots from Firestore. Your current live website and active draft will remain intact."
        confirmLabel="Delete All Revisions"
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={async () => {
          try {
            const count = revisions.length;
            await deleteAllRevisions(revisions);
            onToast(`Deleted ${count} saved revision${count === 1 ? '' : 's'}.`);
          } catch (err) {
            onToast(err instanceof Error ? `Clear failed: ${err.message}` : 'Failed to delete revisions.');
          }
          setConfirmClearAll(false);
        }}
      />
    </div>
  );
}
