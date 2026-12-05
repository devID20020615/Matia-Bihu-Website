import React, { useEffect, useRef, useState } from 'react';
import { Crop, Move, RotateCcw, Upload, X, ZoomIn, ZoomOut } from 'lucide-react';
import { CmsMediaRecord } from '../../types/cms';

export interface CroppedMediaResult {
  name: string;
  alt: string;
  category: CmsMediaRecord['category'];
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
}

interface ImageCropperModalProps {
  open: boolean;
  initialImageUrl?: string;
  initialName?: string;
  initialAlt?: string;
  initialCategory?: CmsMediaRecord['category'];
  onClose: () => void;
  onSave: (result: CroppedMediaResult) => Promise<void> | void;
}

type AspectPreset = {
  id: string;
  label: string;
  ratio: number | null; // width / height
};

const ASPECT_PRESETS: AspectPreset[] = [
  { id: 'free', label: 'Free', ratio: null },
  { id: '16:9', label: '16:9 Banner', ratio: 16 / 9 },
  { id: '4:3', label: '4:3 Editorial', ratio: 4 / 3 },
  { id: '3:4', label: '3:4 Portrait', ratio: 3 / 4 },
  { id: '1:1', label: '1:1 Square', ratio: 1 },
];

const ALLOWED_RASTER_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);
const MAX_RAW_FILE_BYTES = 20 * 1024 * 1024; // 20 MB

export function ImageCropperModal({
  open,
  initialImageUrl = '',
  initialName = '',
  initialAlt = '',
  initialCategory = 'general',
  onClose,
  onSave,
}: ImageCropperModalProps) {
  const [srcUrl, setSrcUrl] = useState(initialImageUrl);
  const [name, setName] = useState(initialName || 'festival-image');
  const [alt, setAlt] = useState(initialAlt);
  const [category, setCategory] = useState<CmsMediaRecord['category']>(initialCategory);
  const [aspectId, setAspectId] = useState<string>('4:3');
  const [zoom, setZoom] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number; ox: number; oy: number }>({
    x: 0,
    y: 0,
    ox: 0,
    oy: 0,
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setSrcUrl(initialImageUrl);
      setName(initialName || 'festival-image');
      setAlt(initialAlt);
      setCategory(initialCategory);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setError(null);
    }
  }, [open, initialImageUrl, initialName, initialAlt, initialCategory]);

  if (!open) return null;

  const activePreset = ASPECT_PRESETS.find((p) => p.id === aspectId) || ASPECT_PRESETS[2];
  const frameRatio =
    activePreset.ratio ??
    (naturalSize.w > 0 && naturalSize.h > 0 ? naturalSize.w / naturalSize.h : 4 / 3);
  const imgRatio =
    naturalSize.w > 0 && naturalSize.h > 0 ? naturalSize.w / naturalSize.h : frameRatio;
  const fitByHeight = imgRatio > frameRatio;

  const loadValidatedFile = (file: File) => {
    if (!ALLOWED_RASTER_MIMES.has(file.type.toLowerCase())) {
      setError('Unsupported file format. Please choose a valid PNG, JPG, WebP, GIF, or AVIF image.');
      return;
    }
    if (file.size > MAX_RAW_FILE_BYTES) {
      setError(`Image file is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum file size is 20 MB.`);
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSrcUrl(reader.result);
        setName(file.name.replace(/\.[^.]+$/, ''));
        setZoom(1);
        setOffset({ x: 0, y: 0 });
      }
    };
    reader.onerror = () => {
      setError('Failed to read image file from your device.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    loadValidatedFile(file);
  };

  const handleDropFile = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    loadValidatedFile(file);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!srcUrl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setOffset({
      x: dragStart.ox + (e.clientX - dragStart.x),
      y: dragStart.oy + (e.clientY - dragStart.y),
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleExportAndSave = async () => {
    const img = imgRef.current;
    const frame = frameRef.current;
    if (!img || !frame || !srcUrl) {
      setError('Select or upload an image before saving.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const frameRect = frame.getBoundingClientRect();
      const imgRect = img.getBoundingClientRect();

      if (imgRect.width <= 0 || imgRect.height <= 0 || img.naturalWidth <= 0) {
        throw new Error('Image has not finished loading yet.');
      }

      // Map visible crop frame coordinates back to natural image pixels
      const scaleX = img.naturalWidth / imgRect.width;
      const scaleY = img.naturalHeight / imgRect.height;

      const sx = (frameRect.left - imgRect.left) * scaleX;
      const sy = (frameRect.top - imgRect.top) * scaleY;
      const sWidth = frameRect.width * scaleX;
      const sHeight = frameRect.height * scaleY;

      // Cap output dimensions cleanly while preserving aspect ratio
      const maxDim = 1200;
      let targetW = Math.round(Math.min(maxDim, Math.max(320, sWidth)));
      let targetH = Math.round(targetW / frameRatio);
      if (targetH > maxDim) {
        targetH = maxDim;
        targetW = Math.round(targetH * frameRatio);
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable.');

      const renderAt = (w: number, h: number, mime: string, quality: number) => {
        canvas.width = w;
        canvas.height = h;
        ctx.fillStyle = '#140d0b';
        ctx.fillRect(0, 0, w, h);

        // Safely clamp source & destination rectangles so zoomed-out or panned images render cleanly
        const clampSx = Math.max(0, sx);
        const clampSy = Math.max(0, sy);
        const clampEx = Math.min(img.naturalWidth, sx + sWidth);
        const clampEy = Math.min(img.naturalHeight, sy + sHeight);
        const validSw = clampEx - clampSx;
        const validSh = clampEy - clampSy;

        if (validSw > 0 && validSh > 0) {
          const dx = ((clampSx - sx) / sWidth) * w;
          const dy = ((clampSy - sy) / sHeight) * h;
          const dw = (validSw / sWidth) * w;
          const dh = (validSh / sHeight) * h;
          ctx.drawImage(img, clampSx, clampSy, validSw, validSh, dx, dy, dw, dh);
        }
        return canvas.toDataURL(mime, quality);
      };

      // Iteratively compress under 220KB so multiple images stay well under Firestore's 1MB doc limit
      let quality = 0.82;
      let scaleFactor = 1;
      let dataUrl = renderAt(targetW, targetH, 'image/webp', quality);
      if (!dataUrl.startsWith('data:image/webp')) {
        dataUrl = renderAt(targetW, targetH, 'image/jpeg', quality);
      }
      const preferredMime = dataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';

      let attempts = 0;
      while (dataUrl.length > 220_000 && attempts < 9) {
        attempts += 1;
        if (quality > 0.45) {
          quality = Math.max(0.42, quality - 0.12);
        } else {
          scaleFactor *= 0.8;
        }
        const nextW = Math.max(240, Math.round(targetW * scaleFactor));
        const nextH = Math.max(180, Math.round(targetH * scaleFactor));
        dataUrl = renderAt(nextW, nextH, preferredMime, quality);
      }

      if (dataUrl.length > 580_000) {
        throw new Error('Compressed image is still too large for Firestore. Try a tighter crop.');
      }

      const approxBytes = Math.round((dataUrl.length * 3) / 4);

      await onSave({
        name: name.trim() || 'festival-image',
        alt: alt.trim(),
        category,
        dataUrl,
        width: canvas.width,
        height: canvas.height,
        sizeBytes: approxBytes,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not crop this image (if it is from a remote domain without CORS, upload the file from your device).'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Upload and crop image"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-ink)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--adm-border)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Crop className="h-4 w-4 text-[var(--adm-muted)]" />
            <h2 className="text-sm font-semibold tracking-tight">Upload & Crop Media</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] hover:text-[var(--adm-ink)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 overflow-y-auto">
          {/* Interactive Crop Canvas */}
          <div className="lg:col-span-8 flex flex-col gap-4 border-b lg:border-b-0 lg:border-r border-[var(--adm-border)] bg-[var(--adm-bg)] p-5">
            {!srcUrl ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onDrop={handleDropFile}
                className="flex min-h-[340px] cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--adm-border)] bg-[var(--adm-surface)] p-8 text-center hover:border-[var(--adm-ink)] transition-colors"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--adm-surface-2)] text-[var(--adm-ink)]">
                  <Upload className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Click or drag &amp; drop an image from your device</p>
                  <p className="mt-1 text-xs text-[var(--adm-muted)]">
                    PNG, JPG, WebP, GIF, or AVIF (up to 20MB) · Automatically cropped &amp; optimized under 220KB
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="flex w-full items-center justify-between text-xs text-[var(--adm-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Move className="h-3.5 w-3.5" /> Drag image to reposition inside crop frame
                  </span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="font-medium text-[var(--adm-ink)] underline underline-offset-2 cursor-pointer"
                  >
                    Choose different file
                  </button>
                </div>

                {/* Viewport */}
                <div className="flex w-full items-center justify-center rounded-xl bg-[#0e0e11] p-4 min-h-[320px] max-h-[420px] overflow-hidden">
                  <div
                    ref={frameRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    style={{
                      aspectRatio: String(frameRatio),
                      width: frameRatio >= 1 ? 'min(100%, 480px)' : 'min(100%, 310px)',
                    }}
                    className="relative overflow-hidden border-2 border-white/85 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] cursor-grab active:cursor-grabbing select-none"
                  >
                    <img
                      ref={imgRef}
                      src={srcUrl}
                      alt="Crop preview"
                      crossOrigin="anonymous"
                      draggable={false}
                      onLoad={(e) => {
                        const target = e.currentTarget;
                        setNaturalSize({ w: target.naturalWidth, h: target.naturalHeight });
                      }}
                      style={{
                        width: fitByHeight ? 'auto' : '100%',
                        height: fitByHeight ? '100%' : 'auto',
                        transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                      }}
                      className="pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none"
                    />
                    {/* Rule of thirds guide */}
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                      {Array.from({ length: 9 }).map((_, idx) => (
                        <div key={idx} className="border border-white/15" />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Zoom & Reset Controls */}
                <div className="flex flex-wrap items-center justify-between gap-4 w-full pt-1">
                  <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
                    <ZoomOut className="h-4 w-4 text-[var(--adm-muted)]" />
                    <input
                      type="range"
                      min={0.5}
                      max={3}
                      step={0.05}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="w-full accent-[var(--adm-accent)] cursor-pointer"
                    />
                    <ZoomIn className="h-4 w-4 text-[var(--adm-muted)]" />
                    <span className="font-mono text-xs tabular-nums w-12 text-right text-[var(--adm-muted)]">
                      {zoom.toFixed(2)}×
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setZoom(1);
                      setOffset({ x: 0, y: 0 });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Right Settings Column */}
          <div className="lg:col-span-4 flex flex-col gap-4 p-5">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--adm-muted)]">Aspect Ratio</label>
              <div className="grid grid-cols-2 gap-1.5">
                {ASPECT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setAspectId(preset.id);
                      setOffset({ x: 0, y: 0 });
                    }}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium text-left transition-colors cursor-pointer ${
                      aspectId === preset.id
                        ? 'border-[var(--adm-ink)] bg-[var(--adm-accent)] text-[var(--adm-accent-fg)]'
                        : 'border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-ink)] hover:bg-[var(--adm-surface-2)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--adm-muted)]">Asset Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Cultural Night Stage"
                className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-sm text-[var(--adm-ink)] outline-none focus:border-[var(--adm-ink)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--adm-muted)]">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CmsMediaRecord['category'])}
                className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-sm text-[var(--adm-ink)] outline-none focus:border-[var(--adm-ink)]"
              >
                <option value="hero">Hero & Banners</option>
                <option value="artists">Artists Portraits</option>
                <option value="moments">Moments Archive</option>
                <option value="banners">Popups & Notices</option>
                <option value="general">General</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--adm-muted)]">Alt Text (Accessibility)</label>
              <input
                type="text"
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                placeholder="Describe the image for screen readers"
                className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-sm text-[var(--adm-ink)] outline-none focus:border-[var(--adm-ink)]"
              />
            </div>

            {naturalSize.w > 0 && (
              <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] px-3 py-2 font-mono text-xs text-[var(--adm-muted)] tabular-nums">
                Source: {naturalSize.w} × {naturalSize.h}px
              </div>
            )}

            {error && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
                {error}
              </p>
            )}

            <div className="mt-auto flex items-center justify-end gap-2 pt-4 border-t border-[var(--adm-border)]">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[var(--adm-border)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleExportAndSave()}
                disabled={!srcUrl || saving}
                className="rounded-lg bg-[var(--adm-accent)] px-4 py-2 text-sm font-medium text-[var(--adm-accent-fg)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Compressing & Saving…' : 'Save Cropped Image'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
