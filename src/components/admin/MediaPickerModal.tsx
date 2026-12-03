import { useState } from 'react';
import { Check, Image as ImageIcon, Search, Upload, X } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { CmsMediaRecord } from '../../types/cms';
import { ImageCropperModal } from './ImageCropperModal';

interface MediaPickerModalProps {
  open: boolean;
  defaultCategory?: CmsMediaRecord['category'];
  onClose: () => void;
  onSelect: (url: string) => void;
}

export function MediaPickerModal({
  open,
  defaultCategory = 'general',
  onClose,
  onSelect,
}: MediaPickerModalProps) {
  const { mediaLibrary, addMediaAsset } = useCms();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [cropperOpen, setCropperOpen] = useState(false);

  if (!open) return null;

  const filtered = mediaLibrary.filter((m) => {
    const matchesCat = catFilter === 'all' || m.category === catFilter;
    const matchesSearch =
      !search.trim() ||
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.alt.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <>
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Choose media asset"
      >
        <div className="flex max-h-[86vh] w-full max-w-4xl flex-col rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-ink)] shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--adm-border)] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-[var(--adm-muted)]" />
              <h3 className="text-sm font-semibold">Select from Media Library</h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCropperOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3 py-1.5 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" /> Upload & Crop New
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b border-[var(--adm-border)] bg-[var(--adm-bg)] px-5 py-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--adm-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search uploaded assets..."
                className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[var(--adm-ink)]"
              />
            </div>
            <div className="flex items-center gap-1">
              {['all', 'hero', 'artists', 'moments', 'banners', 'general'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    catFilter === cat
                      ? 'bg-[var(--adm-accent)] text-[var(--adm-accent-fg)]'
                      : 'text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                <p className="text-sm font-medium">No matching assets in your library yet.</p>
                <button
                  type="button"
                  onClick={() => setCropperOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" /> Upload your first image
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                {filtered.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      onSelect(asset.url);
                      onClose();
                    }}
                    className="group relative flex flex-col overflow-hidden rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] text-left hover:border-[var(--adm-ink)] transition-colors cursor-pointer"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-black/10">
                      {asset.mediaType === 'video' ? (
                        <div className="flex h-full items-center justify-center text-xs text-[var(--adm-muted)]">
                          Video Asset
                        </div>
                      ) : (
                        <img
                          src={asset.url}
                          alt={asset.alt || asset.name}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      )}
                    </div>
                    <div className="p-2.5">
                      <p className="truncate text-xs font-medium">{asset.name}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-[var(--adm-muted)] uppercase">
                        {asset.category} · {asset.width > 0 ? `${asset.width}×${asset.height}` : asset.mediaType}
                      </p>
                    </div>
                    <div className="absolute right-2 top-2 hidden h-6 w-6 items-center justify-center rounded-md bg-[var(--adm-accent)] text-[var(--adm-accent-fg)] group-hover:flex">
                      <Check className="h-3.5 w-3.5" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ImageCropperModal
        open={cropperOpen}
        initialCategory={defaultCategory}
        onClose={() => setCropperOpen(false)}
        onSave={async (cropped) => {
          const created = await addMediaAsset({
            name: cropped.name,
            mediaType: 'image',
            category: cropped.category,
            url: cropped.dataUrl,
            alt: cropped.alt,
            width: cropped.width,
            height: cropped.height,
            sizeBytes: cropped.sizeBytes,
          });
          onSelect(created.url);
          onClose();
        }}
      />
    </>
  );
}
