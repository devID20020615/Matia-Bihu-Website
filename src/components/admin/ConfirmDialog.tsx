import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-ink)] shadow-xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                tone === 'danger'
                  ? 'border-red-500/25 bg-red-500/10 text-red-600 dark:text-red-400'
                  : 'border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-ink)]'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div className="space-y-1">
              <h3 id="confirm-dialog-title" className="text-base font-semibold tracking-tight">
                {title}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--adm-muted)]">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] hover:text-[var(--adm-ink)] transition-colors cursor-pointer"
            aria-label="Close confirmation dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 px-5 py-3.5 mt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3.5 py-2 text-sm font-medium text-[var(--adm-ink)] hover:bg-[var(--adm-surface-2)] transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={busy}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer disabled:opacity-50 ${
              tone === 'danger'
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-[var(--adm-accent)] text-[var(--adm-accent-fg)] hover:opacity-90'
            }`}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
