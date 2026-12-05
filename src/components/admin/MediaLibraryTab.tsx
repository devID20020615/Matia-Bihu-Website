import { useState } from 'react';
import {
  Check,
  Copy,
  Crop,
  Film,
  Image as ImageIcon,
  Link2,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { CmsMediaRecord } from '../../types/cms';
import { sanitizeSafeHref, sanitizeSafeMediaUrl } from '../../utils/locationSanitizer';
import { ConfirmDialog } from './ConfirmDialog';
import { ImageCropperModal } from './ImageCropperModal';

interface MediaLibraryTabProps {
  onToast: (message: string) => void;
}

export function MediaLibraryTab({ onToast }: MediaLibraryTabProps) {
  const { mediaLibrary, addMediaAsset, updateMediaAsset, deleteMediaAsset, canPublish } = useCms();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [cropperOpen, setCropperOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<CmsMediaRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CmsMediaRecord | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});

  // External image / video URL form
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [extName, setExtName] = useState('');
  const [extUrl, setExtUrl] = useState('');
  const [extType, setExtType] = useState<'image' | 'video'>('image');
  const [extCategory, setExtCategory] = useState<CmsMediaRecord['category']>('general');
  const [extAlt, setExtAlt] = useState('');

  const filtered = mediaLibrary.filter((item) => {
    const matchCat = category === 'all' || item.category === category;
    const matchQuery =
      !search.trim() ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.alt.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchQuery;
  });

  const handleAddExternal = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawUrl = extUrl.trim();
    const rawName = extName.trim();
    if (!rawUrl || !rawName) return;

    const validUrl =
      extType === 'video' ? sanitizeSafeHref(rawUrl, '') : sanitizeSafeMediaUrl(rawUrl);
    if (!validUrl || (!/^https?:\/\//i.test(validUrl) && !validUrl.startsWith('/') && !validUrl.startsWith('data:image/'))) {
      onToast('Please enter a valid https:// URL or /assets/... path.');
      return;
    }

    try {
      await addMediaAsset({
        name: rawName,
        mediaType: extType,
        category: extCategory,
        url: validUrl,
        alt: extAlt.trim(),
        width: 0,
        height: 0,
        sizeBytes: 0,
      });
      setExtName('');
      setExtUrl('');
      setExtAlt('');
      setShowUrlForm(false);
      onToast('External media URL added to library.');
    } catch (err) {
      onToast(err instanceof Error ? `Upload failed: ${err.message}` : 'Failed to save media asset.');
    }
  };

  const handleCopy = async (asset: CmsMediaRecord) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      setTimeout(() => setCopiedId(null), 1600);
      onToast('Asset URL copied to clipboard.');
    } catch {
      onToast('Could not copy automatically.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Media Library</h2>
          <p className="text-xs text-[var(--adm-muted)]">
            Upload, crop, replace, and organize images, banners, and video links stored in Firestore.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowUrlForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5" /> Add Image / Video URL
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingAsset(null);
              setCropperOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" /> Upload & Crop Image
          </button>
        </div>
      </div>

      {/* Add external URL inline form */}
      {showUrlForm && (
        <form
          onSubmit={(e) => void handleAddExternal(e)}
          className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={extName}
              onChange={(e) => setExtName(e.target.value)}
              placeholder="Asset title (e.g. Cultural Night Reel)"
              className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
            />
            <input
              type="text"
              required
              value={extUrl}
              onChange={(e) => setExtUrl(e.target.value)}
              placeholder="https://... or /assets/..."
              className="md:col-span-2 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={extType}
                onChange={(e) => setExtType(e.target.value as 'image' | 'video')}
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-2 text-xs outline-none"
              >
                <option value="image">Image</option>
                <option value="video">Video</option>
              </select>
              <select
                value={extCategory}
                onChange={(e) => setExtCategory(e.target.value as CmsMediaRecord['category'])}
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-2 text-xs outline-none"
              >
                <option value="hero">Hero</option>
                <option value="artists">Artists</option>
                <option value="moments">Moments</option>
                <option value="banners">Banners</option>
                <option value="general">General</option>
              </select>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <input
              type="text"
              value={extAlt}
              onChange={(e) => setExtAlt(e.target.value)}
              placeholder="Optional alt description"
              className="flex-1 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-1.5 text-xs outline-none focus:border-[var(--adm-ink)]"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowUrlForm(false)}
                className="rounded-lg border border-[var(--adm-border)] px-3 py-1.5 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[var(--adm-accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer"
              >
                Save Asset
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] px-4 py-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--adm-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter media by name or alt text..."
            className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[var(--adm-ink)]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {['all', 'hero', 'artists', 'moments', 'banners', 'general'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[var(--adm-accent)] text-[var(--adm-accent-fg)]'
                  : 'text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Assets Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--adm-border)] bg-[var(--adm-surface)] py-16 text-center">
          <ImageIcon className="h-8 w-8 text-[var(--adm-muted)]" />
          <div>
            <p className="text-sm font-medium">Your media library is empty</p>
            <p className="mt-1 text-xs text-[var(--adm-muted)]">
              Upload and crop photographs or add external banner & video URLs.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((asset) => (
            <div
              key={asset.id}
              className="flex flex-col overflow-hidden rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-black/10">
                {asset.mediaType === 'video' ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-[var(--adm-muted)]">
                    <Film className="h-7 w-7" />
                    <span className="text-xs font-medium">Video Link</span>
                  </div>
                ) : brokenIds[asset.id] ? (
                  <div className="flex h-full flex-col items-center justify-center gap-1.5 px-3 text-center text-[var(--adm-muted)]">
                    <ImageIcon className="h-6 w-6 opacity-60" />
                    <span className="text-[11px] font-medium">Preview unavailable</span>
                    <span className="font-mono text-[10px] opacity-75 truncate max-w-full">{asset.url}</span>
                  </div>
                ) : (
                  <img
                    src={asset.url}
                    alt={asset.alt || asset.name}
                    onError={() => setBrokenIds((prev) => ({ ...prev, [asset.id]: true }))}
                    className="h-full w-full object-cover"
                  />
                )}
                <span className="absolute left-2.5 top-2.5 rounded-md bg-black/70 px-2 py-0.5 font-mono text-[10px] uppercase text-white">
                  {asset.category}
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-2 p-3.5">
                <div>
                  <p className="truncate text-sm font-medium">{asset.name}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-[var(--adm-muted)] tabular-nums">
                    {asset.width > 0 ? `${asset.width}×${asset.height}px` : asset.mediaType.toUpperCase()}
                    {asset.sizeBytes > 0 ? ` · ${Math.round(asset.sizeBytes / 1024)} KB` : ''}
                  </p>
                </div>

                <div className="mt-auto flex items-center justify-between gap-1.5 border-t border-[var(--adm-border)] pt-2.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleCopy(asset)}
                      title="Copy URL"
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] px-2 py-1 text-[11px] font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                    >
                      {copiedId === asset.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      Copy
                    </button>
                    {asset.mediaType === 'image' && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAsset(asset);
                          setCropperOpen(true);
                        }}
                        title="Replace or re-crop"
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] px-2 py-1 text-[11px] font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                      >
                        <Crop className="h-3 w-3" /> Crop
                      </button>
                    )}
                  </div>

                  {canPublish && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(asset)}
                      title="Delete media"
                      className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-red-500/10 hover:text-red-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ImageCropperModal
        open={cropperOpen}
        initialImageUrl={editingAsset?.url || ''}
        initialName={editingAsset?.name || ''}
        initialAlt={editingAsset?.alt || ''}
        initialCategory={editingAsset?.category || 'general'}
        onClose={() => {
          setCropperOpen(false);
          setEditingAsset(null);
        }}
        onSave={async (res) => {
          if (editingAsset) {
            await updateMediaAsset(editingAsset.id, {
              name: res.name,
              alt: res.alt,
              category: res.category,
              url: res.dataUrl,
              width: res.width,
              height: res.height,
              sizeBytes: res.sizeBytes,
            });
            onToast('Media asset replaced and saved.');
          } else {
            await addMediaAsset({
              name: res.name,
              mediaType: 'image',
              category: res.category,
              url: res.dataUrl,
              alt: res.alt,
              width: res.width,
              height: res.height,
              sizeBytes: res.sizeBytes,
            });
            onToast('Cropped image uploaded to Media Library.');
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete media asset?"
        description={`"${deleteTarget?.name || ''}" will be permanently removed from Firestore. Any section still referencing it should be updated.`}
        confirmLabel="Delete Permanently"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteMediaAsset(deleteTarget);
            onToast('Media asset deleted.');
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
