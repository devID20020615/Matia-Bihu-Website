import { useState } from 'react';
import {
  Check,
  Copy,
  Link2,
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
  if (role === 'gate_scanner') return 'Gate Scanner';
  return 'Editor';
}

function formatWhatsappDigits(phone?: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

function buildInviteLinks(invite: {
  email: string;
  displayName?: string;
  phone?: string;
  role: AdminRole;
}) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const cleanEmail = invite.email.trim().toLowerCase();
  const isGateScanner = invite.role === 'gate_scanner';
  const entryPath = isGateScanner ? '/admin/gate-scanner' : '/admin';
  const directLoginUrl = `${origin}${entryPath}?invite=1&email=${encodeURIComponent(
    cleanEmail
  )}&role=${encodeURIComponent(invite.role)}`;
  const roleLabel = formatRoleLabel(invite.role);
  const greetingName = invite.displayName?.trim() || cleanEmail.split('@')[0];

  // Clean, plain-language subject and body designed to stay out of spam filters
  const subject = isGateScanner
    ? `Matia Anchalik Rongali Bihu Sanmilani — QR Gate Scanner Access`
    : `Matia Anchalik Rongali Bihu Sanmilani CMS — ${roleLabel} Access`;

  const emailBody = [
    `Namaskar ${greetingName},`,
    '',
    isGateScanner
      ? `Your Google account (${cleanEmail}) now has QR Gate Scanner access to verify and check in attendee e-tickets at the Matia Anchalik Rongali Bihu Sanmilani entry gate.`
      : `Your Google account (${cleanEmail}) now has ${roleLabel} access to the Matia Anchalik Rongali Bihu Sanmilani website dashboard.`,
    '',
    `Login Link:`,
    directLoginUrl,
    '',
    `Sign-in details:`,
    `- Role: ${roleLabel}`,
    `- Authorized Google Account: ${cleanEmail}`,
    `- Sign-in method: Open the link above and select "Continue with Google" with this email address.`,
    '',
    `Note: If you ever miss a committee email in your main inbox, please check your Spam or Promotions folder and mark it as Not Spam.`,
    '',
    `Regards,`,
    `Matia Anchalik Rongali Bihu Sanmilani Committee`,
  ].join('\n');

  const whatsappText = [
    `Namaskar ${greetingName},`,
    '',
    isGateScanner
      ? `You have been granted *${roleLabel}* access for verifying attendee QR e-tickets at the Matia Anchalik Rongali Bihu Sanmilani entry gate.`
      : `You have been granted *${roleLabel}* access to the Matia Anchalik Rongali Bihu Sanmilani website CMS.`,
    '',
    `Direct Login Link:`,
    directLoginUrl,
    '',
    `Authorized Email: ${cleanEmail}`,
    `Sign-in: Open the link above and click "Continue with Google" using ${cleanEmail}.`,
    '',
    `(If you also received an email invite and do not see it in your inbox, please check your Spam folder.)`,
  ].join('\n');

  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    cleanEmail
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(emailBody)}`;

  const mailtoUrl = `mailto:${encodeURIComponent(cleanEmail)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(emailBody)}`;

  const waDigits = formatWhatsappDigits(invite.phone);
  const whatsappUrl = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(whatsappText)}`
    : `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  return {
    directLoginUrl,
    subject,
    emailBody,
    whatsappText,
    gmailUrl,
    mailtoUrl,
    whatsappUrl,
  };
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
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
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
      onToast('Account authorized! Share the invite link via WhatsApp or Email below.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to authorize staff.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyToClipboard = async (text: string, key: string, toastMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
      onToast(toastMsg);
    } catch {
      onToast('Could not copy automatically. Please copy the link manually.');
    }
  };

  const handleCopyInviteLink = (target: {
    email: string;
    displayName?: string;
    phone?: string;
    role: AdminRole;
  }) => {
    const { directLoginUrl } = buildInviteLinks(target);
    void copyToClipboard(
      directLoginUrl,
      `link:${target.email.toLowerCase()}`,
      'Direct Login / Invite Link copied to clipboard.'
    );
  };

  const handleCopyFullMessage = (target: {
    email: string;
    displayName?: string;
    phone?: string;
    role: AdminRole;
  }) => {
    const { emailBody } = buildInviteLinks(target);
    void copyToClipboard(
      emailBody,
      `msg:${target.email.toLowerCase()}`,
      'Full invitation message & login instructions copied.'
    );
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
          Authorize committee Google accounts with role-based permissions and share their direct login link immediately via WhatsApp or Email.
        </p>
      </div>

      {/* Role Reference Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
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
          {
            role: 'Gate Scanner',
            desc: 'Locked strictly to the QR Gate Scanner screen only for verifying & checking in passes at the entry gate. Zero access or visibility to any other CMS sections.',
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
                Authorizes their Google email immediately in Firestore. Share the direct login link via WhatsApp for instant delivery, or send a clean plain-text email invite.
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
                  <option value="gate_scanner">Gate Scanner</option>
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
            const emailKey = recentInvite.email.toLowerCase();
            return (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      Access Authorized for {recentInvite.email} ({formatRoleLabel(recentInvite.role)})
                    </p>
                    <p className="text-[11px] text-[var(--adm-muted)] mt-0.5">
                      Recommended: Share via WhatsApp or copy the direct login link below for guaranteed delivery. If emailing, ask them to check Spam/Promotions if it does not arrive in Primary.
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

                <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 font-mono text-[11px] text-[var(--adm-muted)] break-all">
                  {links.directLoginUrl}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={links.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/35 bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Send Invite on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopyInviteLink(recentInvite)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer"
                  >
                    {copiedKey === `link:${emailKey}` ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                    Copy Login / Invite Link
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyFullMessage(recentInvite)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                  >
                    {copiedKey === `msg:${emailKey}` ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copy Full Message
                  </button>
                  <a
                    href={links.gmailUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)]"
                  >
                    <Mail className="h-3.5 w-3.5" /> Send via Gmail
                  </a>
                  <a
                    href={links.mailtoUrl}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)]"
                  >
                    <Send className="h-3.5 w-3.5" /> Open Mail App
                  </a>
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
            const matchingInvite = adminInvites.find(
              (inv) => inv.email.toLowerCase() === staff.email.toLowerCase()
            );
            const staffShareTarget = {
              email: staff.email,
              displayName: staff.displayName,
              phone: matchingInvite?.phone,
              role: staff.role,
            };
            const staffLinks = buildInviteLinks(staffShareTarget);
            const staffEmailKey = staff.email.toLowerCase();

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

                <div className="flex flex-wrap items-center gap-2">
                  {!isSelf && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCopyInviteLink(staffShareTarget)}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                      >
                        {copiedKey === `link:${staffEmailKey}` ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Link2 className="h-3 w-3" />
                        )}
                        Copy Login Link
                      </button>
                      <a
                        href={staffLinks.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20"
                      >
                        <MessageCircle className="h-3 w-3" /> WhatsApp
                      </a>
                    </>
                  )}

                  <select
                    value={staff.role}
                    disabled={!canManageUsers || isOwner || isSelf}
                    onChange={async (e) => {
                      const nextRole = e.target.value as AdminRole;
                      try {
                        await updateAdminUserRecord(staff.uid, {
                          displayName: staff.displayName || staff.email,
                          photoUrl: staff.photoUrl || '',
                          role: nextRole,
                          active: staff.active,
                        });
                        onToast(`Updated role for ${staff.email} to ${formatRoleLabel(nextRole)}.`);
                      } catch (err) {
                        onToast(err instanceof Error ? err.message : 'Failed to update role.');
                      }
                    }}
                    className="rounded-md border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1 text-xs disabled:opacity-60"
                  >
                    <option value="editor">Editor</option>
                    <option value="gate_scanner">Gate Scanner</option>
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

      {/* Pending Invites with 1-click Copy Login/Invite Link, WhatsApp Invite, and Spam-Safe Email */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] overflow-hidden">
        <div className="border-b border-[var(--adm-border)] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Authorized Email Invitations ({adminInvites.length})</h3>
          <span className="text-[11px] text-[var(--adm-muted)]">
            Tip: Send via WhatsApp to bypass email spam filters instantly.
          </span>
        </div>
        {adminInvites.length === 0 ? (
          <p className="p-6 text-center text-xs text-[var(--adm-muted)]">
            No pending email invitations. Authorize a committee Gmail address above and share via WhatsApp or Email.
          </p>
        ) : (
          <div className="divide-y divide-[var(--adm-border)]">
            {adminInvites.map((inv) => {
              const links = buildInviteLinks(inv);
              const invKey = inv.email.toLowerCase();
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
                    <button
                      type="button"
                      onClick={() => handleCopyInviteLink(inv)}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                    >
                      {copiedKey === `link:${invKey}` ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Link2 className="h-3 w-3" />
                      )}
                      Copy Login / Invite Link
                    </button>
                    <a
                      href={links.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-600/35 bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3 w-3" /> Send Invite on WhatsApp
                    </a>
                    <a
                      href={links.gmailUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--adm-surface-2)]"
                    >
                      <Mail className="h-3 w-3" /> Email
                    </a>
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
