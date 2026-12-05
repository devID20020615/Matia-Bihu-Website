import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Rocket,
  Save,
  Trash2,
} from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import {
  CmsReelRecord,
  ContentStatus,
  SocialIconKey,
  SocialPlatformConfig,
  extractInstagramShortcode,
  makeSafeId,
} from '../../types/cms';
import { ConfirmDialog } from './ConfirmDialog';
import { MediaPickerModal } from './MediaPickerModal';

interface SocialTabProps {
  onToast: (msg: string) => void;
}

export function SocialTab({ onToast }: SocialTabProps) {
  const {
    workingDraft: siteForm,
    setWorkingDraft: setSiteForm,
    saveDraftSite,
    publishDraftSite,
    allReels,
    saveReel,
    deleteReel,
    reorderReels,
    canPublish,
    saving,
  } = useCms();

  const [editingReel, setEditingReel] = useState<CmsReelRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CmsReelRecord | null>(null);
  const [pickerForReel, setPickerForReel] = useState(false);
  const [draggedPlatformIdx, setDraggedPlatformIdx] = useState<number | null>(null);
  const [dragOverPlatformIdx, setDragOverPlatformIdx] = useState<number | null>(null);

  const updatePlatform = (idx: number, patch: Partial<SocialPlatformConfig>) => {
    const next = [...siteForm.socialPlatforms];
    next[idx] = { ...next[idx], ...patch };
    setSiteForm({ ...siteForm, socialPlatforms: next });
  };

  const addPlatform = () => {
    const next: SocialPlatformConfig = {
      id: makeSafeId('soc'),
      name: 'YouTube',
      icon: 'youtube',
      handle: '@matiaanchalikrongalibihu',
      url: 'https://youtube.com/',
      visible: true,
      showInFooter: true,
    };
    setSiteForm({ ...siteForm, socialPlatforms: [...siteForm.socialPlatforms, next] });
  };

  const removePlatform = (idx: number) => {
    setSiteForm({
      ...siteForm,
      socialPlatforms: siteForm.socialPlatforms.filter((_, i) => i !== idx),
    });
  };

  const movePlatform = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= siteForm.socialPlatforms.length) return;
    const copy = [...siteForm.socialPlatforms];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    setSiteForm({ ...siteForm, socialPlatforms: copy });
  };

  const handlePlatformDrop = (targetIdx: number) => {
    if (draggedPlatformIdx === null || draggedPlatformIdx === targetIdx) {
      setDraggedPlatformIdx(null);
      setDragOverPlatformIdx(null);
      return;
    }
    const copy = [...siteForm.socialPlatforms];
    const [removed] = copy.splice(draggedPlatformIdx, 1);
    copy.splice(targetIdx, 0, removed);
    setSiteForm({ ...siteForm, socialPlatforms: copy });
    setDraggedPlatformIdx(null);
    setDragOverPlatformIdx(null);
  };

  const moveReel = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= allReels.length) return;
    const copy = [...allReels];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    await reorderReels(copy);
    onToast('Reels order saved to Draft. Click "Publish Changes" to push live.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">Social Media & Instagram Reels</h2>
        <p className="text-xs text-[var(--adm-muted)]">
          Manage Instagram Reels carousel embeds, profile handle, WhatsApp messaging, and all social media platforms.
        </p>
      </div>

      {/* Social Platforms Manager */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold">Connected Social Platforms</h3>
            <p className="text-xs text-[var(--adm-muted)]">
              Add, remove, reorder (drag or use arrows), toggle, or update Instagram, WhatsApp, YouTube, Facebook, X, or custom links.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={addPlatform}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Platform
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                try {
                  await saveDraftSite(siteForm, 'Updated social platforms order and handles', 'social');
                  onToast('Social platforms saved to Draft.');
                } catch (err) {
                  onToast(err instanceof Error ? `Save failed: ${err.message}` : 'Failed to save social settings.');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--adm-bg)] cursor-pointer disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" /> Save to Draft
            </button>
            {canPublish && (
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  try {
                    await publishDraftSite('Published social platforms order and links', siteForm);
                    onToast('Social platforms saved and published live!');
                  } catch (err) {
                    onToast(err instanceof Error ? `Publish failed: ${err.message}` : 'Failed to publish social settings.');
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer disabled:opacity-50"
              >
                <Rocket className="h-3.5 w-3.5" /> Save & Publish Live
              </button>
            )}
          </div>
        </div>

        {/* Reels Section Header Handle */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-3.5">
          <label className="space-y-1 text-xs">
            <span className="text-[var(--adm-muted)]">Instagram Handle Displayed</span>
            <input
              type="text"
              value={siteForm.momentsSection.reelsHandle}
              onChange={(e) =>
                setSiteForm({
                  ...siteForm,
                  momentsSection: { ...siteForm.momentsSection, reelsHandle: e.target.value },
                })
              }
              className="w-full rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2.5 py-1.5 text-xs"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-[var(--adm-muted)]">Reels Strip Heading (EN)</span>
            <input
              type="text"
              value={siteForm.momentsSection.reelsTitle.en}
              onChange={(e) =>
                setSiteForm({
                  ...siteForm,
                  momentsSection: {
                    ...siteForm.momentsSection,
                    reelsTitle: { ...siteForm.momentsSection.reelsTitle, en: e.target.value },
                  },
                })
              }
              className="w-full rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2.5 py-1.5 text-xs"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-[var(--adm-muted)]">Reels Strip Heading (AS)</span>
            <input
              type="text"
              value={siteForm.momentsSection.reelsTitle.as}
              onChange={(e) =>
                setSiteForm({
                  ...siteForm,
                  momentsSection: {
                    ...siteForm.momentsSection,
                    reelsTitle: { ...siteForm.momentsSection.reelsTitle, as: e.target.value },
                  },
                })
              }
              className="w-full rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2.5 py-1.5 text-xs"
            />
          </label>
        </div>

        <div className="space-y-3">
          {siteForm.socialPlatforms.map((plat, idx) => (
            <div
              key={plat.id}
              draggable
              onDragStart={() => setDraggedPlatformIdx(idx)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverPlatformIdx !== idx) {
                  setDragOverPlatformIdx(idx);
                }
              }}
              onDragLeave={() => {
                if (dragOverPlatformIdx === idx) {
                  setDragOverPlatformIdx(null);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                handlePlatformDrop(idx);
              }}
              onDragEnd={() => {
                setDraggedPlatformIdx(null);
                setDragOverPlatformIdx(null);
              }}
              className={`grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center rounded-lg border bg-[var(--adm-bg)] p-3 transition-colors ${
                dragOverPlatformIdx === idx && draggedPlatformIdx !== idx
                  ? 'border-[var(--adm-accent)] ring-1 ring-[var(--adm-accent)]/40'
                  : 'border-[var(--adm-border)]'
              } ${draggedPlatformIdx === idx ? 'opacity-60' : ''}`}
            >
              <div className="md:col-span-2 flex items-center gap-2">
                <div
                  title="Drag to reorder"
                  className="inline-flex items-center gap-1 text-[var(--adm-muted)] cursor-grab active:cursor-grabbing select-none shrink-0"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                  <span className="font-mono text-[10px] font-semibold">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <input
                  type="text"
                  value={plat.name}
                  onChange={(e) => updatePlatform(idx, { name: e.target.value })}
                  placeholder="Platform Name"
                  className="w-full min-w-0 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2.5 py-1.5 text-xs"
                />
              </div>
              <select
                value={plat.icon}
                onChange={(e) => updatePlatform(idx, { icon: e.target.value as SocialIconKey })}
                className="md:col-span-2 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2 py-1.5 text-xs"
              >
                <option value="instagram">Instagram</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="youtube">YouTube</option>
                <option value="facebook">Facebook</option>
                <option value="twitter">X / Twitter</option>
                <option value="globe">Website</option>
                <option value="mail">Email</option>
              </select>
              <input
                type="text"
                value={plat.handle}
                onChange={(e) => updatePlatform(idx, { handle: e.target.value })}
                placeholder="@handle or phone"
                className="md:col-span-2 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={plat.url}
                onChange={(e) => updatePlatform(idx, { url: e.target.value })}
                placeholder="https://..."
                className="md:col-span-3 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2.5 py-1.5 text-xs"
              />
              <div className="md:col-span-3 flex items-center justify-end gap-1.5">
                <div className="inline-flex items-center rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] p-0.5 mr-1">
                  <button
                    type="button"
                    title="Move Up"
                    aria-label={`Move ${plat.name} up`}
                    disabled={idx === 0}
                    onClick={() => movePlatform(idx, -1)}
                    className="rounded p-1 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] hover:text-[var(--adm-ink)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Move Down"
                    aria-label={`Move ${plat.name} down`}
                    disabled={idx === siteForm.socialPlatforms.length - 1}
                    onClick={() => movePlatform(idx, 1)}
                    className="rounded p-1 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] hover:text-[var(--adm-ink)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
                <label className="inline-flex items-center gap-1 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={plat.visible}
                    onChange={(e) => updatePlatform(idx, { visible: e.target.checked })}
                  />
                  Visible
                </label>
                <label className="inline-flex items-center gap-1 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={plat.showInFooter}
                    onChange={(e) => updatePlatform(idx, { showInFooter: e.target.checked })}
                  />
                  Footer
                </label>
                <button
                  type="button"
                  title="Remove Platform"
                  onClick={() => removePlatform(idx)}
                  className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-red-500/10 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Instagram Reels / Video Embeds CRUD */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Instagram Reels & Embedded Posts ({allReels.length})</h3>
            <p className="text-xs text-[var(--adm-muted)]">
              Paste any Instagram Reel or post URL — the embed shortcode is parsed automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditingReel({
                id: makeSafeId('reel'),
                shortcode: '',
                url: '',
                platform: 'instagram',
                caption: { en: '', as: '' },
                fallbackImage: '',
                status: 'draft',
                visible: true,
                order: allReels.length,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-2 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Reel / Post
          </button>
        </div>

        {editingReel && (
          <div className="rounded-xl border border-[var(--adm-ink)]/30 bg-[var(--adm-bg)] p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2 space-y-1">
                <span className="text-[11px] text-[var(--adm-muted)]">Reel / Post URL</span>
                <input
                  type="text"
                  placeholder="https://www.instagram.com/reel/DTx3rLykj9G/"
                  value={editingReel.url}
                  onChange={(e) => {
                    const url = e.target.value;
                    const parsed = extractInstagramShortcode(url);
                    setEditingReel({
                      ...editingReel,
                      url,
                      shortcode: parsed || editingReel.shortcode,
                    });
                  }}
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] text-[var(--adm-muted)]">Shortcode (Auto-parsed)</span>
                <input
                  type="text"
                  placeholder="DTx3rLykj9G"
                  value={editingReel.shortcode}
                  onChange={(e) => setEditingReel({ ...editingReel, shortcode: e.target.value })}
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 font-mono text-xs"
                />
              </div>
              <input
                type="text"
                placeholder="Caption (EN)"
                value={editingReel.caption.en}
                onChange={(e) =>
                  setEditingReel({ ...editingReel, caption: { ...editingReel.caption, en: e.target.value } })
                }
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Caption (AS)"
                value={editingReel.caption.as}
                onChange={(e) =>
                  setEditingReel({ ...editingReel, caption: { ...editingReel.caption, as: e.target.value } })
                }
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Optional Direct Video URL (.mp4) for instant hover play"
                  value={editingReel.videoUrl || ''}
                  onChange={(e) => setEditingReel({ ...editingReel, videoUrl: e.target.value })}
                  className="flex-1 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setPickerForReel(true)}
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2.5 py-2 text-xs cursor-pointer"
                >
                  Pick
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-3">
                <select
                  value={editingReel.status}
                  disabled={!canPublish}
                  onChange={(e) => setEditingReel({ ...editingReel, status: e.target.value as ContentStatus })}
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
                <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingReel.visible}
                    onChange={(e) => setEditingReel({ ...editingReel, visible: e.target.checked })}
                  />
                  Visible
                </label>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingReel(null)}
                  className="rounded-lg border border-[var(--adm-border)] px-3 py-1.5 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!editingReel.url.trim()) return;
                    await saveReel(editingReel);
                    setEditingReel(null);
                    onToast('Reel saved to Draft. Click "Publish Changes" to push live.');
                  }}
                  className="rounded-lg bg-[var(--adm-accent)] px-4 py-1.5 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer"
                >
                  Save Reel to Draft
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="divide-y divide-[var(--adm-border)] rounded-lg border border-[var(--adm-border)]">
          {allReels.map((reel, idx) => (
            <div key={reel.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{reel.caption.en || reel.shortcode}</p>
                <p className="truncate font-mono text-[11px] text-[var(--adm-muted)]">
                  {reel.shortcode ? `shortcode: ${reel.shortcode} · ` : ''}
                  {reel.url}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void saveReel({ ...reel, visible: !reel.visible })}
                  className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
                >
                  {reel.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => void moveReel(idx, -1)}
                  disabled={idx === 0}
                  className="rounded-md p-1.5 text-[var(--adm-muted)] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void moveReel(idx, 1)}
                  disabled={idx === allReels.length - 1}
                  className="rounded-md p-1.5 text-[var(--adm-muted)] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingReel(reel)}
                  className="rounded-md border border-[var(--adm-border)] px-2.5 py-1 text-xs font-medium cursor-pointer"
                >
                  Edit
                </button>
                {canPublish && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(reel)}
                    className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-red-500/10 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <MediaPickerModal
        open={pickerForReel}
        defaultCategory="moments"
        onClose={() => setPickerForReel(false)}
        onSelect={(url) => setEditingReel((prev) => (prev ? { ...prev, videoUrl: url } : null))}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Reel permanently?"
        description={`"${deleteTarget?.caption.en || deleteTarget?.shortcode || ''}" will be removed from the Instagram Reels carousel.`}
        confirmLabel="Delete Reel"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteReel(deleteTarget);
            onToast('Reel deleted.');
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
