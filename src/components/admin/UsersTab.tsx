import { useState } from 'react';
import {
  Check,
  Copy,
  Lock,
  Mail,
  MessageCircle,
  Send,
  Shield,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { BOOTSTRAPPED_OWNER_EMAIL } from '../../firebase';
import { AdminInviteRecord, AdminRole, AdminUserRecord } from '../../types/cms';
import { ConfirmDialog } from './ConfirmDialog';

interface UsersTabProps {
  onToast: (msg: string) => void;
}

function formatRoleLabel(role: AdminRole): string {
  if (role === 'super_admin') return 'Super Admin';
  if (role === 'admin') return 'Admin';
  return 'Editor';
}

function buildInviteLinks(invite: {
  email: string;
  displayName?: string;
  phone?: string;
  role: AdminRole;
}) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const adminUrl = `${origin}/admin`;
  const roleLabel = formatRoleLabel(invite.role);
  const greetingName = invite.displayName?.trim() || invite.email.split('@')[0];

  const subject = `Admin Dashboard Invitation (${roleLabel}) — Matia Anchalik Rongali Bihu Sanmilani`;
  const body = [
    `Namaskar ${greetingName},`,
    '',
    `You have been authorized as an ${roleLabel} for the Matia Anchalik Rongali Bihu Sanmilani website CMS.`,
    '',
    `How to sign in:`,
    `1. Open: ${adminUrl}`,
    `2. Click "Continue with Google" using this exact email: ${invite.email}`,
    '',
    `Your ${roleLabel} permissions will activate automatically upon sign-in.`,
  ].join('\n');

  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    invite.email
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const mailtoUrl = `mailto:${encodeURIComponent(invite.email)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  const digits = (invite.phone || '').replace(/\D/g, '');
  const whatsappUrl = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(body)}`
    : `https://wa.me/?text=${encodeURIComponent(body)}`;

  return { adminUrl, subject, body, gmailUrl, mailtoUrl, whatsappUrl };
}

export function UsersTab({ onToast }: UsersTabProps) {
  const {
    user,
    canPublish,
    canManageUsers,
    adminUsers,
    adminInvites,
    inviteAdminUser,
    updateAdminUserRecord,
    removeAdminUserRecord,
    removeAdminInviteRecord,
  } = useCms();

  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<AdminRole>('editor');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recentInvite, setRecentInvite] = useState<AdminInviteRecord | null>(null);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [deleteStaff, setDeleteStaff] = useState<AdminUserRecord | null>(null);
  const [deleteInvite, setDeleteInvite] = useState<AdminInviteRecord | null>(null);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const created = await inviteAdminUser(email, displayName, role, phone);
      setRecentInvite(created);
      setEmail('');
      setDisplayName('');
      setPhone('');
      setRole('editor');
      onToast('Account authorized! Send the invitation via Email or WhatsApp below.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to authorize staff.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMessage = async (invite: AdminInviteRecord) => {
    const { body } = buildInviteLinks(invite);
    try {
      await navigator.clipboard.writeText(body);
      setCopiedEmail(invite.email);
      setTimeout(() => setCopiedEmail(null), 1800);
      onToast('Invitation message & /admin sign-in link copied.');
    } catch {
      onToast('Could not copy automatically.');
    }
  };

  if (!canPublish) {
    return (
      <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-10 text-center space-y-3">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--adm-border)] bg-[var(--adm-bg)] text-[var(--adm-muted)]">
          <Lock className="h-5 w-5" />
        </div>
        <h2 className="text-base font-semibold">Admin or Super Admin Access Required</h2>
        <p className="mx-auto max-w-md text-xs text-[var(--adm-muted)]">
          Staff accounts and authorized email invitations are restricted to Admins and Super Admins.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold tracking-tight">User & Role Management</h2>
          <span className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--adm-muted)]">
            <Shield className="h-3 w-3" /> Super Admin & Admin
          </span>
        </div>
        <p className="text-xs text-[var(--adm-muted)] mt-0.5">
          Authorize committee Google accounts with role-based permissions and send them a direct Email or WhatsApp invite.
        </p>
      </div>

      {/* Role Reference Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          {
            role: 'Super Admin',
            desc: 'Full control over content, settings, publishing, revision rollbacks, staff invitations, and exclusive access to full Activity Logs.',
          },
          {
            role: 'Admin',
            desc: 'Can create, edit, publish, archive, delete content, manage/delete saved revisions, and view staff invitations (cannot view full Activity Logs or alter staff roles).',
          },
          {
            role: 'Editor',
            desc: 'Can edit drafts, upload media, and prepare new draft content for an Admin or Super Admin to publish.',
          },
        ].map((r) => (
          <div
            key={r.role}
            className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4"
          >
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Shield className="h-3.5 w-3.5 text-[var(--adm-muted)]" />
              {r.role}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--adm-muted)]">{r.desc}</p>
          </div>
        ))}
      </div>

      {/* Invite Form (Super Admin only) */}
      {canManageUsers ? (
        <div className="space-y-4">
          <form
            onSubmit={(e) => void handleInvite(e)}
            className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-3.5"
          >
            <div>
              <h3 className="text-sm font-semibold">Authorize & Invite Committee Member</h3>
              <p className="text-[11px] text-[var(--adm-muted)] mt-0.5">
                Authorizes their Google email immediately in Firestore so you can send them a pre-filled Email or WhatsApp invite link.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="committee.member@gmail.com"
                className="md:col-span-4 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
              />
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Full Name (optional)"
                className="md:col-span-3 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="WhatsApp No. (e.g. +9198...)"
                className="md:col-span-2 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
              />
              <div className="md:col-span-3 flex gap-2">
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as AdminRole)}
                  className="flex-1 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-2 text-xs"
                >
                  <option value="editor">Editor</option>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Authorize
                </button>
              </div>
            </div>
            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          </form>

          {/* Instant Delivery Card right after creating an invitation */}
          {recentInvite && (() => {
            const links = buildInviteLinks(recentInvite);
            return (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      Access Authorized for {recentInvite.email} ({formatRoleLabel(recentInvite.role)})
                    </p>
                    <p className="text-[11px] text-[var(--adm-muted)] mt-0.5">
                      Firebase does not send automatic emails on free client apps — click a button below to send the pre-filled invitation link right now.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRecentInvite(null)}
                    className="text-[11px] text-[var(--adm-muted)] hover:text-[var(--adm-ink)] cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={links.gmailUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90"
                  >
                    <Mail className="h-3.5 w-3.5" /> Send via Gmail
                  </a>
                  <a
                    href={links.mailtoUrl}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)]"
                  >
                    <Send className="h-3.5 w-3.5" /> Open Mail App
                  </a>
                  <a
                    href={links.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/35 bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Send via WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyMessage(recentInvite)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                  >
                    {copiedEmail === recentInvite.email ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copy Message & Link
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4 text-xs text-[var(--adm-muted)]">
          Viewing authorized staff roster in read-only mode. Only Super Admins can invite or modify roles.
        </div>
      )}

      {/* Active Staff Table */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] overflow-hidden">
        <div className="border-b border-[var(--adm-border)] px-5 py-3.5">
          <h3 className="text-sm font-semibold">Active Staff Accounts ({adminUsers.length})</h3>
        </div>
        <div className="divide-y divide-[var(--adm-border)]">
          {adminUsers.map((staff) => {
            const isOwner = staff.email.toLowerCase() === BOOTSTRAPPED_OWNER_EMAIL.toLowerCase();
            const isSelf = staff.uid === user?.uid;
            return (
              <div key={staff.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  {staff.photoUrl ? (
                    <img
                      src={staff.photoUrl}
                      alt={staff.displayName}
                      className="h-8 w-8 rounded-full object-cover border border-[var(--adm-border)]"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--adm-surface-2)] text-xs font-semibold">
                      {(staff.displayName || staff.email).slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {staff.displayName || staff.email}
                      {isOwner && (
                        <span className="ml-2 font-mono text-[10px] uppercase text-[var(--adm-muted)]">
                          (Primary Owner)
                        </span>
                      )}
                    </p>
                    <p className="truncate font-mono text-[11px] text-[var(--adm-muted)]">{staff.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={staff.role}
                    disabled={!canManageUsers || isOwner || isSelf}
                    onChange={async (e) => {
                      await updateAdminUserRecord(staff.uid, {
                        displayName: staff.displayName,
                        photoUrl: staff.photoUrl,
                        role: e.target.value as AdminRole,
                        active: staff.active,
                      });
                      onToast(`Updated role for ${staff.email}.`);
                    }}
                    className="rounded-md border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1 text-xs disabled:opacity-60"
                  >
                    <option value="editor">Editor</option>
                    <option value="admin">Admin</option>
                    <option value="super_admin">Super Admin</option>
                  </select>

                  <button
                    type="button"
                    disabled={!canManageUsers || isOwner || isSelf}
                    onClick={async () => {
                      await updateAdminUserRecord(staff.uid, {
                        displayName: staff.displayName,
                        photoUrl: staff.photoUrl,
                        role: staff.role,
                        active: !staff.active,
                      });
                      onToast(staff.active ? 'Account suspended.' : 'Account reactivated.');
                    }}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium disabled:opacity-50 cursor-pointer ${
                      staff.active
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400'
                    }`}
                  >
                    {staff.active ? 'Active' : 'Suspended'}
                  </button>

                  {canManageUsers && !isOwner && !isSelf && (
                    <button
                      type="button"
                      onClick={() => setDeleteStaff(staff)}
                      className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-red-500/10 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pending Invites with 1-click Gmail / WhatsApp / Copy delivery */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] overflow-hidden">
        <div className="border-b border-[var(--adm-border)] px-5 py-3.5">
          <h3 className="text-sm font-semibold">Authorized Email Invitations ({adminInvites.length})</h3>
        </div>
        {adminInvites.length === 0 ? (
          <p className="p-6 text-center text-xs text-[var(--adm-muted)]">
            No pending email invitations. Authorize a committee Gmail address above and share via Gmail or WhatsApp.
          </p>
        ) : (
          <div className="divide-y divide-[var(--adm-border)]">
            {adminInvites.map((inv) => {
              const links = buildInviteLinks(inv);
              return (
                <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{inv.displayName || inv.email}</p>
                    <p className="font-mono text-[11px] text-[var(--adm-muted)]">
                      {inv.email} · role: {formatRoleLabel(inv.role)}
                      {inv.phone ? ` · ${inv.phone}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={links.gmailUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--adm-surface-2)]"
                    >
                      <Mail className="h-3 w-3" /> Email
                    </a>
                    <a
                      href={links.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20"
                    >
                      <MessageCircle className="h-3 w-3" /> WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopyMessage(inv)}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                    >
                      {copiedEmail === inv.email ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                      Copy
                    </button>
                    {canManageUsers && (
                      <button
                        type="button"
                        onClick={() => setDeleteInvite(inv)}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] px-2.5 py-1 text-xs text-red-600 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" /> Revoke
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteStaff)}
        title="Remove staff access?"
        description={`"${deleteStaff?.email || ''}" will lose immediate access to the Admin Dashboard.`}
        confirmLabel="Remove Account"
        onCancel={() => setDeleteStaff(null)}
        onConfirm={async () => {
          if (deleteStaff) {
            await removeAdminUserRecord(deleteStaff);
            onToast('Staff account removed.');
          }
          setDeleteStaff(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteInvite)}
        title="Revoke email invitation?"
        description={`"${deleteInvite?.email || ''}" will no longer be able to activate an admin account.`}
        confirmLabel="Revoke Invite"
        onCancel={() => setDeleteInvite(null)}
        onConfirm={async () => {
          if (deleteInvite) {
            await removeAdminInviteRecord(deleteInvite);
            onToast('Invitation revoked.');
          }
          setDeleteInvite(null);
        }}
      />
    </div>
  );
}
