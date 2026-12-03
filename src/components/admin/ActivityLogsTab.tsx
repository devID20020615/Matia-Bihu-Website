import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  Lock,
  Search,
  Shield,
} from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { RevisionsPanel } from './RevisionsPanel';

interface ActivityLogsTabProps {
  onToast: (msg: string) => void;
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

export function ActivityLogsTab({ onToast }: ActivityLogsTabProps) {
  const { activityLogs, isSuperAdmin } = useCms();
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [actorFilter, setActorFilter] = useState('all');
  const [expandedLogIds, setExpandedLogIds] = useState<Record<string, boolean>>({});

  const modules = useMemo(
    () => Array.from(new Set(activityLogs.map((l) => l.module))).sort(),
    [activityLogs]
  );
  const actors = useMemo(
    () => Array.from(new Set(activityLogs.map((l) => l.actorEmail))).sort(),
    [activityLogs]
  );

  const filteredLogs = useMemo(() => {
    return activityLogs.filter((l) => {
      if (moduleFilter !== 'all' && l.module !== moduleFilter) return false;
      if (roleFilter !== 'all' && l.actorRole !== roleFilter) return false;
      if (actorFilter !== 'all' && l.actorEmail !== actorFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      const changeText = (l.changes || [])
        .map((c) => `${c.field} ${c.before} ${c.after}`)
        .join(' ')
        .toLowerCase();
      return (
        l.targetTitle.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q) ||
        l.actorEmail.toLowerCase().includes(q) ||
        (l.actorName || '').toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        changeText.includes(q)
      );
    });
  }, [activityLogs, moduleFilter, roleFilter, actorFilter, search]);

  if (!isSuperAdmin) {
    return (
      <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-10 text-center space-y-3">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--adm-border)] bg-[var(--adm-bg)] text-[var(--adm-muted)]">
          <Lock className="h-5 w-5" />
        </div>
        <h2 className="text-base font-semibold">Super Admin Access Required</h2>
        <p className="mx-auto max-w-md text-xs text-[var(--adm-muted)]">
          Full administrative change logs and staff audit history are strictly restricted to Super Admins by Firestore security rules.
        </p>
      </div>
    );
  }

  const toggleExpand = (id: string) => {
    setExpandedLogIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleExportCsv = () => {
    const header = ['Timestamp', 'Staff Name', 'Staff Email', 'Role', 'Module', 'Action', 'Target', 'Summary', 'Field Changes'];
    const escape = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
    const rows = filteredLogs.map((l) => [
      formatDate(l.timestamp),
      l.actorName || '',
      l.actorEmail,
      l.actorRole,
      l.module,
      l.action,
      l.targetTitle,
      l.details,
      (l.changes || []).map((c) => `${c.field}: ${c.before} -> ${c.after}`).join(' | '),
    ]);
    const csv = [header.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `matia-bihu-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onToast(`Exported ${filteredLogs.length} audit log records to CSV.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight">Activity Logs & Version History</h2>
            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--adm-muted)]">
              <Shield className="h-3 w-3" /> Super Admin Only
            </span>
          </div>
          <p className="text-xs text-[var(--adm-muted)] mt-0.5">
            Complete immutable record of every edit, publish, upload, reorder, and deletion by Admins and Editors — including exact Before → After field changes.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredLogs.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] disabled:opacity-40 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>

      {/* Immutable Audit Trail with Expandable Before -> After Field Diffs */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--adm-border)] px-5 py-3.5">
          <h3 className="text-sm font-semibold">Full Staff Change Audit ({filteredLogs.length})</h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--adm-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search changes, fields, emails..."
                className="w-52 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[var(--adm-ink)]"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1.5 text-xs"
            >
              <option value="all">All Roles</option>
              <option value="editor">Editors</option>
              <option value="admin">Admins</option>
              <option value="super_admin">Super Admins</option>
            </select>

            <select
              value={actorFilter}
              onChange={(e) => setActorFilter(e.target.value)}
              className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1.5 text-xs max-w-[180px]"
            >
              <option value="all">All Staff</option>
              {actors.map((email) => (
                <option key={email} value={email}>
                  {email}
                </option>
              ))}
            </select>

            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1.5 text-xs"
            >
              <option value="all">All Modules</option>
              {modules.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--adm-border)] bg-[var(--adm-bg)] font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
                <th className="w-8 px-3 py-2.5" />
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Staff Member</th>
                <th className="px-4 py-2.5">Module</th>
                <th className="px-4 py-2.5">Action & What Changed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--adm-border)] text-xs">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-[var(--adm-muted)]">
                    No matching activity records found.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const changes = log.changes || [];
                  const hasDiffs = changes.length > 0;
                  const isOpen = Boolean(expandedLogIds[log.id]);

                  return (
                    <React.Fragment key={log.id}>
                      <tr
                        onClick={() => hasDiffs && toggleExpand(log.id)}
                        className={`hover:bg-[var(--adm-surface-2)]/50 ${
                          hasDiffs ? 'cursor-pointer' : ''
                        }`}
                      >
                        <td className="px-3 py-3 text-[var(--adm-muted)]">
                          {hasDiffs ? (
                            isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5" />
                            )
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[var(--adm-muted)] tabular-nums">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3 w-3" />
                            {formatDate(log.timestamp)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium leading-tight">
                            {log.actorName || log.actorEmail.split('@')[0]}
                          </p>
                          <p className="font-mono text-[10px] text-[var(--adm-muted)]">
                            {log.actorEmail} ·{' '}
                            <span className="uppercase">{log.actorRole.replace('_', ' ')}</span>
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="rounded border border-[var(--adm-border)] bg-[var(--adm-bg)] px-1.5 py-0.5 font-mono text-[10px] uppercase">
                            {log.module}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold">{log.targetTitle}</span>
                            <span className="rounded bg-[var(--adm-surface-2)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--adm-muted)]">
                              {log.action}
                            </span>
                            {hasDiffs && (
                              <span className="rounded border border-blue-500/25 bg-blue-500/10 px-1.5 py-0.5 font-mono text-[10px] text-blue-700 dark:text-blue-300">
                                {changes.length} field diff{changes.length === 1 ? '' : 's'}
                              </span>
                            )}
                          </div>
                          {log.details && (
                            <p className="mt-0.5 text-[11px] text-[var(--adm-muted)]">
                              {log.details}
                            </p>
                          )}
                        </td>
                      </tr>

                      {/* Expandable Before -> After Diff Drawer */}
                      {isOpen && hasDiffs && (
                        <tr className="bg-[var(--adm-bg)]/80">
                          <td colSpan={5} className="px-6 py-3.5">
                            <div className="overflow-hidden rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)]">
                              <table className="w-full text-left border-collapse text-[11px]">
                                <thead>
                                  <tr className="border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/70 font-mono text-[10px] uppercase text-[var(--adm-muted)]">
                                    <th className="px-3 py-2 w-1/4">Changed Field</th>
                                    <th className="px-3 py-2 w-[37.5%]">Previous Value</th>
                                    <th className="px-3 py-2 w-[37.5%]">New Value</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--adm-border)]">
                                  {changes.map((diff, idx) => (
                                    <tr key={`${log.id}-diff-${idx}`}>
                                      <td className="px-3 py-2 font-mono font-medium text-[var(--adm-ink)] break-all">
                                        {diff.field}
                                      </td>
                                      <td className="px-3 py-2 text-red-700 dark:text-red-400 bg-red-500/5 break-words">
                                        {diff.before}
                                      </td>
                                      <td className="px-3 py-2 text-emerald-700 dark:text-emerald-400 bg-emerald-500/5 break-words">
                                        {diff.after}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Published Version Snapshots (with Delete controls) */}
      <RevisionsPanel onToast={onToast} />
    </div>
  );
}
