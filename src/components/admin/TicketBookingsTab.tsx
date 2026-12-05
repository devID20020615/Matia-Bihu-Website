import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  Eye,
  Link2,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Trash2,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import {
  TicketBookingRecord,
  TicketBookingStatus,
  getDefaultTicketingConfig,
} from '../../types/cms';
import { DigitalTicketPass } from '../DigitalTicketPass';
import {
  buildWhatsappSendUrl,
  copyTicketPngToClipboard,
  downloadTicketPng,
  formatIndianPhone,
  formatTimestampReadable,
  getPublicTicketUrl,
  isValidIndianMobile,
  normalizeIndianPhone,
  printTicketAsPdf,
} from '../../utils/ticketUtils';
import { ConfirmDialog } from './ConfirmDialog';

interface TicketBookingsTabProps {
  onToast: (msg: string) => void;
}

const STATUS_BADGE: Record<
  TicketBookingStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'Pending Approval',
    className: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
  approved: {
    label: 'Approved / Active',
    className: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
  },
  sent: {
    label: 'WA Link Sent',
    className: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  checked_in: {
    label: 'Checked-In',
    className: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
  },
};

export function TicketBookingsTab({ onToast }: TicketBookingsTabProps) {
  const {
    ticketBookings,
    workingDraft,
    publishedSite,
    allTicketTiers,
    publishedTicketTiers,
    adminUsers,
    activityLogs,
    canPublish,
    issueWalkInTicket,
    approveTicketBooking,
    markBookingWhatsappSent,
    updateTicketBookingStatus,
    checkInTicketBooking,
    deleteTicketBooking,
  } = useCms();

  const staffNameByUid = useMemo(() => {
    const map = new Map<string, string>();
    adminUsers.forEach((u) => {
      const label = (u.displayName || u.email || '').trim();
      if (u.uid && label) map.set(u.uid, label);
    });
    return map;
  }, [adminUsers]);

  const logActorByTicket = useMemo(() => {
    const approved = new Map<string, string>();
    const checkedIn = new Map<string, string>();
    const sent = new Map<string, string>();
    activityLogs.forEach((log) => {
      const ticketPrefix = (log.targetTitle || '').split('·')[0].trim().toUpperCase();
      const actor = (log.actorName || log.actorEmail || '').trim();
      if (!ticketPrefix || !actor) return;
      if ((log.action === 'approve_ticket' || log.action === 'issue_walkin_ticket') && !approved.has(ticketPrefix)) {
        approved.set(ticketPrefix, actor);
      }
      if (log.action === 'gate_checkin' && !checkedIn.has(ticketPrefix)) {
        checkedIn.set(ticketPrefix, actor);
      }
      if (log.action === 'send_whatsapp_ticket' && !sent.has(ticketPrefix)) {
        sent.set(ticketPrefix, actor);
      }
    });
    return { approved, checkedIn, sent };
  }, [activityLogs]);

  const resolveStaffName = (explicitName?: string, uid?: string, fallbackMap?: Map<string, string>, ticketId?: string): string => {
    if (explicitName && explicitName.trim()) return explicitName.trim();
    if (uid && staffNameByUid.has(uid)) return staffNameByUid.get(uid) || '';
    if (fallbackMap && ticketId) {
      const key = ticketId.trim().toUpperCase();
      if (fallbackMap.has(key)) return fallbackMap.get(key) || '';
    }
    return '';
  };

  const design =
    workingDraft.ticketing?.design ||
    publishedSite.ticketing?.design ||
    getDefaultTicketingConfig().design;

  const availableTiers = allTicketTiers.length > 0 ? allTicketTiers : publishedTicketTiers;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TicketBookingStatus>('all');
  const [previewBooking, setPreviewBooking] = useState<TicketBookingRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TicketBookingRecord | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Walk-In / VIP Manual Issuance Modal
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInVillage, setWalkInVillage] = useState('');
  const [walkInEmail, setWalkInEmail] = useState('');
  const [walkInTierId, setWalkInTierId] = useState(availableTiers[0]?.id || '');
  const [walkInQty, setWalkInQty] = useState(1);
  const [walkInNotes, setWalkInNotes] = useState('');
  const [walkInCheckInNow, setWalkInCheckInNow] = useState(false);
  const [issuingWalkIn, setIssuingWalkIn] = useState(false);

  const stats = useMemo(() => {
    const active = ticketBookings.filter((b) => b.status !== 'cancelled');
    return {
      totalBookings: ticketBookings.length,
      totalPasses: active.reduce((sum, b) => sum + (b.quantity || 1), 0),
      pending: ticketBookings.filter((b) => b.status === 'pending').length,
      approved: ticketBookings.filter((b) => b.status === 'approved' || b.status === 'sent').length,
      checkedIn: ticketBookings.filter((b) => b.status === 'checked_in').length,
      revenue: active.reduce((sum, b) => sum + (b.totalAmount || 0), 0),
    };
  }, [ticketBookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ticketBookings.filter((b) => {
      const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        b.ticketId.toLowerCase().includes(q) ||
        b.fullName.toLowerCase().includes(q) ||
        b.phone.includes(q) ||
        (b.village || '').toLowerCase().includes(q) ||
        (b.utrReference || '').toLowerCase().includes(q) ||
        b.tierName.toLowerCase().includes(q)
      );
    });
  }, [ticketBookings, search, statusFilter]);

  const handleDownloadPng = async (booking: TicketBookingRecord) => {
    setBusyId(booking.id);
    try {
      await downloadTicketPng(booking, design);
      onToast(`Downloaded PNG pass for ${booking.ticketId}.`);
    } catch {
      onToast('Failed to generate PNG pass.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportPdf = async (booking: TicketBookingRecord) => {
    setBusyId(booking.id);
    try {
      await printTicketAsPdf(booking, design);
    } catch {
      onToast('Failed to export PDF.');
    } finally {
      setBusyId(null);
    }
  };

  const openWhatsappAnchor = (booking: TicketBookingRecord) => {
    const waUrl = buildWhatsappSendUrl(booking, design);
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyPassLink = async (booking: TicketBookingRecord) => {
    const passUrl = getPublicTicketUrl(booking.ticketId);
    try {
      await navigator.clipboard.writeText(passUrl);
    } catch {
      const temp = document.createElement('input');
      temp.value = passUrl;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
    }
    onToast(`Copied pass link for ${booking.ticketId}!`);
  };

  const handleApproveAndSendWhatsApp = async (booking: TicketBookingRecord) => {
    setBusyId(booking.id);
    try {
      const autoRes = await approveTicketBooking(booking);
      openWhatsappAnchor({ ...booking, status: 'approved' });
      await markBookingWhatsappSent({ ...booking, status: 'approved' });
      const emailSent = autoRes.email?.status === 'sent';
      onToast(
        emailSent
          ? `Approved ${booking.ticketId}, emailed pass link, and opened WhatsApp for ${booking.fullName}!`
          : `Approved ${booking.ticketId} & opened WhatsApp with direct pass link for ${booking.fullName}!`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not approve ticket.');
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveOnly = async (booking: TicketBookingRecord) => {
    setBusyId(booking.id);
    try {
      await approveTicketBooking(booking);
      onToast(`Approved ${booking.ticketId} — public pass link is now live!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not approve ticket.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSendWhatsApp = async (booking: TicketBookingRecord) => {
    setBusyId(booking.id);
    try {
      openWhatsappAnchor(booking);
      await markBookingWhatsappSent(booking);
      onToast(`Opened WhatsApp with direct /ticket/${booking.ticketId} pass link for ${booking.fullName}.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not open WhatsApp pass link.');
    } finally {
      setBusyId(null);
    }
  };

  const handleIssueWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const tier = availableTiers.find((t) => t.id === walkInTierId) || availableTiers[0];
    if (!tier) {
      onToast('No ticket tier available.');
      return;
    }
    if (walkInName.trim().length < 2) {
      onToast('Please enter guest full name.');
      return;
    }
    if (!isValidIndianMobile(walkInPhone)) {
      onToast('Please enter a valid 10-digit Indian WhatsApp number.');
      return;
    }
    setIssuingWalkIn(true);
    try {
      const created = await issueWalkInTicket({
        fullName: walkInName.trim(),
        phone: normalizeIndianPhone(walkInPhone),
        village: walkInVillage.trim(),
        email: walkInEmail.trim(),
        tier,
        quantity: walkInQty,
        notes: walkInNotes.trim(),
        markCheckedIn: walkInCheckInNow,
      });
      setWalkInOpen(false);
      setWalkInName('');
      setWalkInPhone('');
      setWalkInVillage('');
      setWalkInEmail('');
      setWalkInNotes('');
      setWalkInQty(1);
      setWalkInCheckInNow(false);
      setPreviewBooking(created);
      onToast(`Issued pass ${created.ticketId} for ${created.fullName}!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to issue walk-in ticket.');
    } finally {
      setIssuingWalkIn(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Ticket Bookings & WhatsApp Dispatch</h1>
          <p className="text-xs text-[var(--adm-muted)] mt-0.5">
            Verify attendee requests, download personalized QR passes, and send directly on WhatsApp in one click.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!walkInTierId && availableTiers[0]) setWalkInTierId(availableTiers[0].id);
            setWalkInOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" /> Issue Walk-In / VIP Guest Pass
        </button>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total Passes', value: stats.totalPasses.toLocaleString('en-IN'), sub: `${stats.totalBookings} requests` },
          { label: 'Pending Approval', value: String(stats.pending), sub: 'Awaiting review', accent: 'text-amber-600 dark:text-amber-400' },
          { label: 'Approved / Active', value: String(stats.approved), sub: 'Live QR pass links', accent: 'text-sky-600 dark:text-sky-400' },
          { label: 'Checked-In', value: String(stats.checkedIn), sub: 'Verified at entry', accent: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Pass Value', value: `₹${stats.revenue.toLocaleString('en-IN')}`, sub: 'Active bookings' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4"
          >
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
              {kpi.label}
            </p>
            <p className={`mt-1 text-2xl font-bold tabular-nums ${kpi.accent || ''}`}>
              {kpi.value}
            </p>
            <p className="text-[11px] text-[var(--adm-muted)] mt-0.5">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Search & Status Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--adm-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Name, Ticket ID (MARBS-2027-...), Phone, Village, or UTR…"
            className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] pl-8 pr-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Pending' },
              { id: 'approved', label: 'Approved' },
              { id: 'sent', label: 'WA Sent' },
              { id: 'checked_in', label: 'Checked-In' },
              { id: 'cancelled', label: 'Cancelled' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                statusFilter === f.id
                  ? 'bg-[var(--adm-accent)] text-[var(--adm-accent-fg)]'
                  : 'text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--adm-border)] bg-[var(--adm-surface)] p-12 text-center space-y-2">
          <p className="text-sm font-medium">
            {ticketBookings.length === 0 ? 'No ticket bookings received yet.' : 'No bookings match your current filter.'}
          </p>
          <p className="text-xs text-[var(--adm-muted)]">
            Public ticket requests from the homepage and walk-in passes issued here appear in real time.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--adm-border)] bg-[var(--adm-bg)] font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
                  <th className="py-3 px-4">Ticket ID & Attendee</th>
                  <th className="py-3 px-4">WhatsApp & Town</th>
                  <th className="py-3 px-4">Tier & Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Pass & WhatsApp Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--adm-border)] text-xs">
                {filtered.map((b) => {
                  const badge = STATUS_BADGE[b.status] || STATUS_BADGE.pending;
                  const isBusy = busyId === b.id;

                  return (
                    <tr key={b.id} className="hover:bg-[var(--adm-surface-2)]/40 transition-colors">
                      <td className="py-3.5 px-4 align-top">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[var(--adm-ink)] tabular-nums">
                            {b.ticketId}
                          </span>
                          {b.source === 'walk_in' && (
                            <span className="rounded bg-purple-500/15 px-1.5 py-0.5 font-mono text-[9px] uppercase text-purple-600 dark:text-purple-300">
                              Walk-In
                            </span>
                          )}
                        </div>
                        <p className="font-semibold mt-0.5">{b.fullName}</p>
                        <p className="text-[11px] text-[var(--adm-muted)] mt-0.5">
                          {formatTimestampReadable(b.createdAt)}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 align-top">
                        <p className="font-mono tabular-nums font-medium">{formatIndianPhone(b.phone)}</p>
                        {b.village && <p className="text-[11px] text-[var(--adm-muted)] mt-0.5">{b.village}</p>}
                        {b.email && <p className="text-[11px] text-[var(--adm-muted)] truncate max-w-[180px]">{b.email}</p>}
                      </td>

                      <td className="py-3.5 px-4 align-top">
                        <p className="font-medium">
                          {b.tierName} × <span className="font-mono font-bold tabular-nums">{b.quantity}</span>
                        </p>
                        <p className="text-[11px] text-[var(--adm-muted)]">{b.entryZone}</p>
                        <p className="font-mono text-[11px] font-semibold mt-0.5 tabular-nums">
                          {b.totalAmount > 0 ? `₹${b.totalAmount.toLocaleString('en-IN')}` : 'Free Entry'}
                          {b.utrReference && (
                            <span className="ml-1.5 font-normal text-[var(--adm-muted)]">
                              · UTR: {b.utrReference}
                            </span>
                          )}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 align-top">
                        {(() => {
                          const checkedInActor = resolveStaffName(
                            b.checkedInByName,
                            b.checkedInBy,
                            logActorByTicket.checkedIn,
                            b.ticketId
                          );
                          const approvedActor = resolveStaffName(
                            b.approvedByName,
                            b.approvedBy,
                            logActorByTicket.approved,
                            b.ticketId
                          );
                          const sentActor = resolveStaffName(
                            b.whatsappSentByName,
                            b.whatsappSentBy,
                            logActorByTicket.sent,
                            b.ticketId
                          );

                          return (
                            <>
                              <span
                                className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${badge.className}`}
                              >
                                {badge.label}
                              </span>

                              {b.status === 'checked_in' && (
                                <div className="mt-1 space-y-0.5">
                                  {Boolean(b.checkedInAt) && (
                                    <p className="text-[10px] text-emerald-600 dark:text-emerald-400">
                                      In: {formatTimestampReadable(b.checkedInAt)}
                                    </p>
                                  )}
                                  {checkedInActor && (
                                    <p className="text-[10px] text-[var(--adm-muted)]">
                                      Checked in by:{' '}
                                      <span className="font-medium text-[var(--adm-ink)]">
                                        {checkedInActor}
                                      </span>
                                    </p>
                                  )}
                                  {approvedActor && (
                                    <p className="text-[10px] text-[var(--adm-muted)]">
                                      Approved by:{' '}
                                      <span className="font-medium text-[var(--adm-ink)]">
                                        {approvedActor}
                                      </span>
                                    </p>
                                  )}
                                </div>
                              )}

                              {b.status === 'approved' && (
                                <div className="mt-1 space-y-0.5">
                                  {Boolean(b.approvedAt) && (
                                    <p className="text-[10px] text-[var(--adm-muted)]">
                                      {formatTimestampReadable(b.approvedAt)}
                                    </p>
                                  )}
                                  <p className="text-[10px] text-[var(--adm-muted)]">
                                    {approvedActor ? (
                                      <>
                                        Approved by:{' '}
                                        <span className="font-medium text-[var(--adm-ink)]">
                                          {approvedActor}
                                        </span>
                                      </>
                                    ) : (
                                      'Auto-issued'
                                    )}
                                  </p>
                                </div>
                              )}

                              {b.status === 'sent' && (
                                <div className="mt-1 space-y-0.5">
                                  {Boolean(b.whatsappSentAt) && (
                                    <p className="text-[10px] text-[var(--adm-muted)]">
                                      Sent: {formatTimestampReadable(b.whatsappSentAt)}
                                    </p>
                                  )}
                                  {sentActor && (
                                    <p className="text-[10px] text-[var(--adm-muted)]">
                                      Sent by:{' '}
                                      <span className="font-medium text-[var(--adm-ink)]">
                                        {sentActor}
                                      </span>
                                    </p>
                                  )}
                                  {approvedActor && approvedActor !== sentActor && (
                                    <p className="text-[10px] text-[var(--adm-muted)]">
                                      Approved by:{' '}
                                      <span className="font-medium text-[var(--adm-ink)]">
                                        {approvedActor}
                                      </span>
                                    </p>
                                  )}
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </td>

                      <td className="py-3.5 px-4 align-top">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {/* Pending: 1-Click Approve & Send Direct Pass Link on WhatsApp */}
                          {b.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleApproveAndSendWhatsApp(b)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500 cursor-pointer disabled:opacity-50"
                                title="Approve pass, trigger optional email/webhook, and open WhatsApp with direct /ticket/:id link"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>Approve &amp; Send Link</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleApproveOnly(b)}
                                className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/35 bg-indigo-500/10 px-2 py-1.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20 cursor-pointer disabled:opacity-50"
                                title="Approve pass without opening WhatsApp"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                            </>
                          )}

                          {/* Approved / Sent / Checked-in: 1-Click Share Direct Pass Link on WhatsApp */}
                          {b.status !== 'pending' && b.status !== 'cancelled' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSendWhatsApp(b)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500 cursor-pointer disabled:opacity-50"
                              title="Open WhatsApp with direct /ticket/:id pass link (no image attachment needed)"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>{b.status === 'sent' ? 'Resend Link' : 'Send Pass Link'}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => void handleCopyPassLink(b)}
                            className="rounded-lg border border-[var(--adm-border)] p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] hover:text-[var(--adm-ink)] cursor-pointer"
                            title="Copy public /ticket/:id shareable link"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                          </button>

                          <a
                            href={getPublicTicketUrl(b.ticketId)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-[var(--adm-border)] p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] hover:text-[var(--adm-ink)]"
                            title="Open public digital pass page"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>

                          <button
                            type="button"
                            onClick={() => setPreviewBooking(b)}
                            className="rounded-lg border border-[var(--adm-border)] p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] hover:text-[var(--adm-ink)] cursor-pointer"
                            title="Preview digital e-ticket"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDownloadPng(b)}
                            className="rounded-lg border border-[var(--adm-border)] p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] hover:text-[var(--adm-ink)] cursor-pointer disabled:opacity-50"
                            title="Download 2x PNG pass"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleExportPdf(b)}
                            className="rounded-lg border border-[var(--adm-border)] p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] hover:text-[var(--adm-ink)] cursor-pointer disabled:opacity-50"
                            title="Print / Export PDF"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>

                          {b.status !== 'checked_in' && b.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await checkInTicketBooking(b);
                                onToast(`Checked in ${b.fullName} (${b.ticketId}).`);
                              }}
                              className="rounded-lg border border-emerald-500/30 p-1.5 text-emerald-600 hover:bg-emerald-500/10 cursor-pointer"
                              title="Mark Checked-In"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {b.status !== 'cancelled' ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await updateTicketBookingStatus(b, 'cancelled');
                                onToast(`Cancelled pass ${b.ticketId}.`);
                              }}
                              className="rounded-lg border border-amber-500/30 p-1.5 text-amber-600 hover:bg-amber-500/10 cursor-pointer"
                              title="Cancel pass"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                await updateTicketBookingStatus(b, 'pending');
                                onToast(`Restored pass ${b.ticketId} to Pending.`);
                              }}
                              className="rounded-lg border border-[var(--adm-border)] px-2 py-1 text-[10px] font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                            >
                              Restore
                            </button>
                          )}

                          {canPublish && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(b)}
                              className="rounded-lg border border-red-500/25 p-1.5 text-red-600 hover:bg-red-500/10 cursor-pointer"
                              title="Delete booking record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Personalized Digital Pass Preview Modal */}
      {previewBooking && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewBooking(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4 sm:p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs font-bold">{previewBooking.ticketId}</p>
                <p className="text-[11px] text-[var(--adm-muted)]">{previewBooking.fullName}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBooking(null)}
                className="rounded-lg p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#0c0706] p-3 flex justify-center">
              <DigitalTicketPass ticket={previewBooking} design={design} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {previewBooking.status === 'pending' ? (
                <button
                  type="button"
                  onClick={() => void handleApproveAndSendWhatsApp(previewBooking)}
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" /> Approve &amp; Send Pass Link on WhatsApp
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSendWhatsApp(previewBooking)}
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" /> Send Pass Link on WhatsApp (No Attachment Needed)
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleCopyPassLink(previewBooking)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--adm-border)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" /> Copy Pass Link
              </button>

              <a
                href={getPublicTicketUrl(previewBooking.ticketId)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--adm-border)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)]"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open Pass Page
              </a>

              <button
                type="button"
                onClick={() => void handleDownloadPng(previewBooking)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--adm-border)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Download PNG
              </button>
              <button
                type="button"
                onClick={() => void handleExportPdf(previewBooking)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--adm-border)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Export PDF
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyTicketPngToClipboard(previewBooking, design);
                  onToast(ok ? 'Copied ticket image to clipboard!' : 'Clipboard image copy unavailable on this browser.');
                }}
                className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--adm-border)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
              >
                <ClipboardCopy className="w-3.5 h-3.5" /> Copy Pass Image to Clipboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Issue Walk-In / VIP Guest Pass Modal */}
      {walkInOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleIssueWalkIn}
            className="w-full max-w-lg rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-ink)] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[var(--adm-border)] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                <h3 className="text-sm font-semibold">Issue Walk-In / VIP Guest Ticket</h3>
              </div>
              <button
                type="button"
                onClick={() => setWalkInOpen(false)}
                className="rounded-lg p-1 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Guest Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={walkInName}
                    onChange={(e) => setWalkInName(e.target.value)}
                    placeholder="e.g. Dignitary / Invited Guest Name"
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    WhatsApp Number (+91) *
                  </label>
                  <input
                    type="tel"
                    required
                    inputMode="numeric"
                    maxLength={12}
                    value={walkInPhone}
                    onChange={(e) => setWalkInPhone(e.target.value.replace(/[^\d\s]/g, ''))}
                    placeholder="9876543210"
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs tabular-nums outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Village / Town
                  </label>
                  <input
                    type="text"
                    value={walkInVillage}
                    onChange={(e) => setWalkInVillage(e.target.value)}
                    placeholder="Matia, Goalpara"
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Ticket Tier
                  </label>
                  <select
                    value={walkInTierId}
                    onChange={(e) => setWalkInTierId(e.target.value)}
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                  >
                    {availableTiers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name.en} ({t.price > 0 ? `₹${t.price}` : 'Free'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Quantity (Passes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={walkInQty}
                    onChange={(e) => setWalkInQty(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs tabular-nums outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={walkInEmail}
                    onChange={(e) => setWalkInEmail(e.target.value)}
                    placeholder="guest@example.com"
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Committee Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={walkInNotes}
                    onChange={(e) => setWalkInNotes(e.target.value)}
                    placeholder="e.g. Invited elder / Cash received at counter"
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                  />
                </div>

                <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={walkInCheckInNow}
                    onChange={(e) => setWalkInCheckInNow(e.target.checked)}
                  />
                  <span>Immediately mark as Checked-In at gate</span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 px-5 py-3">
              <button
                type="button"
                onClick={() => setWalkInOpen(false)}
                className="rounded-lg border border-[var(--adm-border)] px-3.5 py-2 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={issuingWalkIn}
                className="rounded-lg bg-[var(--adm-accent)] px-4 py-2 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer disabled:opacity-50"
              >
                {issuingWalkIn ? 'Issuing…' : 'Generate & Issue Pass'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Booking Confirm */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Booking Record?"
        description={`Permanently delete ticket booking ${deleteTarget?.ticketId} (${deleteTarget?.fullName})?`}
        confirmLabel="Delete Record"
        tone="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteTicketBooking(deleteTarget);
          setDeleteTarget(null);
          onToast('Booking record deleted.');
        }}
      />
    </div>
  );
}
