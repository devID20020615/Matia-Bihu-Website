import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import {
  CmsArtistRecord,
  CmsCommitteeRecord,
  CmsCustomBlockRecord,
  CmsMomentRecord,
  ContentStatus,
  DEFAULT_STORY_YOUTUBE_EMBED,
  MotifType,
  ToneType,
  extractYouTubeEmbedUrl,
  makeSafeId,
  normalizeStoryMediaInput,
} from '../../types/cms';
import { ConfirmDialog } from './ConfirmDialog';
import { MediaPickerModal } from './MediaPickerModal';

interface ContentTabProps {
  onToast: (msg: string) => void;
}

type SubTab = 'core' | 'artists' | 'moments' | 'committee' | 'blocks' | 'faq' | 'announcements';

const STATUS_BADGE: Record<ContentStatus, string> = {
  published: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
  draft: 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25',
  archived: 'bg-zinc-500/12 text-zinc-600 dark:text-zinc-400 border-zinc-500/25',
};

export function ContentTab({ onToast }: ContentTabProps) {
  const {
    workingDraft: siteForm,
    setWorkingDraft: setSiteForm,
    saveDraftSite,
    allArtists,
    saveArtist,
    deleteArtist,
    reorderArtists,
    allMoments,
    saveMoment,
    deleteMoment,
    reorderMoments,
    allCommittee,
    saveCommitteeMember,
    deleteCommitteeMember,
    reorderCommittee,
    allBlocks,
    saveCustomBlock,
    deleteCustomBlock,
    reorderCustomBlocks,
    canPublish,
    saving,
  } = useCms();

  const [subTab, setSubTab] = useState<SubTab>('core');
  const [pickerTarget, setPickerTarget] = useState<{
    category: 'hero' | 'artists' | 'moments' | 'banners' | 'general';
    onPick: (url: string) => void;
  } | null>(null);

  // Selected item editors
  const [editingArtist, setEditingArtist] = useState<CmsArtistRecord | null>(null);
  const [editingMoment, setEditingMoment] = useState<CmsMomentRecord | null>(null);
  const [editingCommittee, setEditingCommittee] = useState<CmsCommitteeRecord | null>(null);
  const [editingBlock, setEditingBlock] = useState<CmsCustomBlockRecord | null>(null);

  // Delete confirmation target
  const [confirmDelete, setConfirmDelete] = useState<{
    label: string;
    run: () => Promise<void>;
  } | null>(null);

  const handleSaveSiteDraft = async (summary: string) => {
    try {
      await saveDraftSite(siteForm, summary, 'content');
      onToast('Saved to Draft. Click "Publish Changes" when ready to push live.');
    } catch (err) {
      onToast(err instanceof Error ? `Save failed: ${err.message}` : 'Failed to save draft.');
    }
  };

  const moveItem = async <T extends { id: string }>(
    list: T[],
    index: number,
    dir: -1 | 1,
    commit: (next: T[]) => Promise<void>
  ) => {
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const copy = [...list];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    await commit(copy);
    onToast('Order saved to Draft. Click "Publish Changes" to push live.');
  };

  const faqItemsCount = siteForm.footer.faq?.items?.length || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Content Management</h2>
          <p className="text-xs text-[var(--adm-muted)]">
            Manage bilingual (English & Assamese) headings, artists, photographic archive, committee, custom blocks, FAQ, and announcements.
          </p>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--adm-border)] pb-3">
        {(
          [
            ['core', 'Hero, Story & Chapters'],
            ['artists', `Artists (${allArtists.length})`],
            ['moments', `Moments (${allMoments.length})`],
            ['committee', `Committee (${allCommittee.length})`],
            ['blocks', `Custom Blocks (${allBlocks.length})`],
            ['faq', `FAQ (${faqItemsCount})`],
            ['announcements', 'Announcements & Popup'],
          ] as [SubTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              subTab === key
                ? 'bg-[var(--adm-accent)] text-[var(--adm-accent-fg)]'
                : 'text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] hover:text-[var(--adm-ink)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ===== SUBTAB: CORE TEXTS (HERO, STORY, STATS, SECTION HEADINGS, FOOTER) ===== */}
      {subTab === 'core' && (
        <div className="space-y-5">
          {/* Hero Stage */}
          <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Hero Stage & Countdown</h3>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveSiteDraft('Updated Hero & Story content')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" /> Save Draft
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Hero Title Line 1 (Assamese SVG)</span>
                <input
                  type="text"
                  value={siteForm.hero.line1}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, hero: { ...siteForm.hero, line1: e.target.value } })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--adm-ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Hero Title Line 2 (Assamese SVG)</span>
                <input
                  type="text"
                  value={siteForm.hero.line2}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, hero: { ...siteForm.hero, line2: e.target.value } })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--adm-ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Location Badge (English)</span>
                <input
                  type="text"
                  value={siteForm.hero.location.en}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      hero: { ...siteForm.hero, location: { ...siteForm.hero.location, en: e.target.value } },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--adm-ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Location Badge (Assamese)</span>
                <input
                  type="text"
                  value={siteForm.hero.location.as}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      hero: { ...siteForm.hero, location: { ...siteForm.hero.location, as: e.target.value } },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--adm-ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Countdown Label (English)</span>
                <input
                  type="text"
                  value={siteForm.hero.countdownLabel.en}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      hero: {
                        ...siteForm.hero,
                        countdownLabel: { ...siteForm.hero.countdownLabel, en: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--adm-ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Countdown Label (Assamese)</span>
                <input
                  type="text"
                  value={siteForm.hero.countdownLabel.as}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      hero: {
                        ...siteForm.hero,
                        countdownLabel: { ...siteForm.hero.countdownLabel, as: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--adm-ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Countdown Target Date &amp; Time Picker (IST +05:30)</span>
                <input
                  type="datetime-local"
                  value={(siteForm.hero.countdownIso || '').slice(0, 16)}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setSiteForm({
                      ...siteForm,
                      hero: { ...siteForm.hero, countdownIso: `${e.target.value}:00+05:30` },
                    });
                  }}
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--adm-ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Countdown Target ISO Date String</span>
                <input
                  type="text"
                  value={siteForm.hero.countdownIso}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, hero: { ...siteForm.hero, countdownIso: e.target.value } })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--adm-ink)]"
                />
              </label>
              <div className="md:col-span-2 space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Hero Background Image</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={siteForm.hero.backgroundImage}
                    onChange={(e) =>
                      setSiteForm({ ...siteForm, hero: { ...siteForm.hero, backgroundImage: e.target.value } })
                    }
                    className="flex-1 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPickerTarget({
                        category: 'hero',
                        onPick: (url) =>
                          setSiteForm((prev) => ({
                            ...prev,
                            hero: { ...prev.hero, backgroundImage: url },
                          })),
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--adm-border)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                  >
                    <ImageIcon className="h-3.5 w-3.5" /> Pick
                  </button>
                </div>
              </div>
            </div>

            {/* Dual Hero Darkness & Gradient Vignette Controls */}
            <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-bg)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-semibold">Hero Darkness & Stage Vignette Controls</h4>
                  <p className="text-[11px] text-[var(--adm-muted)]">
                    Adjust overall background image dimness and the lower gradient fade behind the title, countdown, and marquee.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSiteForm({
                      ...siteForm,
                      hero: {
                        ...siteForm.hero,
                        overlayOpacity: 50,
                        bottomFadeOpacity: 85,
                      },
                    })
                  }
                  className="rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2.5 py-1 text-[11px] font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                >
                  Reset Default (50% / 85%)
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--adm-muted)]">1. Overall Image Darkness</span>
                    <span className="font-mono text-xs font-semibold text-[var(--adm-ink)]">
                      {siteForm.hero.overlayOpacity ?? 50}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    step={1}
                    value={siteForm.hero.overlayOpacity ?? 50}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        hero: {
                          ...siteForm.hero,
                          overlayOpacity: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-[var(--adm-ink)] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-[var(--adm-muted)]">
                    <span>0% (Brightest Photo)</span>
                    <span>50% (Balanced)</span>
                    <span>90% (Deep Stage)</span>
                  </div>
                </label>

                <label className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--adm-muted)]">2. Bottom Gradient & Vignette Fade</span>
                    <span className="font-mono text-xs font-semibold text-[var(--adm-ink)]">
                      {siteForm.hero.bottomFadeOpacity ?? 85}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={95}
                    step={1}
                    value={siteForm.hero.bottomFadeOpacity ?? 85}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        hero: {
                          ...siteForm.hero,
                          bottomFadeOpacity: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-[var(--adm-ink)] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-[var(--adm-muted)]">
                    <span>0% (No Bottom Fade)</span>
                    <span>50% (Soft Fade)</span>
                    <span>95% (Deep Vignette)</span>
                  </div>
                </label>
              </div>
            </div>
          </section>

          {/* Story Section & Stats */}
          <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
            <h3 className="text-sm font-semibold">Story &amp; Heritage Editorial</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Chapter Label (EN)</span>
                <input
                  type="text"
                  value={siteForm.story.chapterLabel.en}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      story: {
                        ...siteForm.story,
                        chapterLabel: { ...siteForm.story.chapterLabel, en: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Chapter Label (AS)</span>
                <input
                  type="text"
                  value={siteForm.story.chapterLabel.as}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      story: {
                        ...siteForm.story,
                        chapterLabel: { ...siteForm.story.chapterLabel, as: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Lead Headline (EN)</span>
                <textarea
                  rows={2}
                  value={siteForm.story.leadStart.en}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      story: { ...siteForm.story, leadStart: { ...siteForm.story.leadStart, en: e.target.value } },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Lead Headline (AS)</span>
                <textarea
                  rows={2}
                  value={siteForm.story.leadStart.as}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      story: { ...siteForm.story, leadStart: { ...siteForm.story.leadStart, as: e.target.value } },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Italic Accent Phrase (EN)</span>
                <input
                  type="text"
                  value={siteForm.story.leadItalic.en}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      story: { ...siteForm.story, leadItalic: { ...siteForm.story.leadItalic, en: e.target.value } },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Italic Accent Phrase (AS)</span>
                <input
                  type="text"
                  value={siteForm.story.leadItalic.as}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      story: { ...siteForm.story, leadItalic: { ...siteForm.story.leadItalic, as: e.target.value } },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Secondary Paragraph (EN)</span>
                <textarea
                  rows={3}
                  value={siteForm.story.secondaryNote.en}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      story: {
                        ...siteForm.story,
                        secondaryNote: { ...siteForm.story.secondaryNote, en: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Secondary Paragraph (AS)</span>
                <textarea
                  rows={3}
                  value={siteForm.story.secondaryNote.as}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      story: {
                        ...siteForm.story,
                        secondaryNote: { ...siteForm.story.secondaryNote, as: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
            </div>

            <div className="space-y-3 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[var(--adm-ink)]">
                    Story Featured Media (Fig. 01 — YouTube URL, &lt;iframe&gt; Code, or Image)
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                      extractYouTubeEmbedUrl(siteForm.story.featuredImage)
                        ? 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400'
                        : 'border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-muted)]'
                    }`}
                  >
                    {extractYouTubeEmbedUrl(siteForm.story.featuredImage)
                      ? 'YouTube Video (Muted Scroll Autoplay)'
                      : 'Photograph'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSiteForm({
                      ...siteForm,
                      story: {
                        ...siteForm.story,
                        featuredImage: DEFAULT_STORY_YOUTUBE_EMBED,
                        figCaption: {
                          en: 'Fig. 01 — “Tomar Kotha (তোমাৰ কথা)” · Angarag Papon Mohanta Live Concert at Matia Anchalik Rongali Bihu, Goalpara',
                          as: 'চিত্ৰ ০১ — “তোমাৰ কথা” · মাটিয়া আঞ্চলিক ৰঙালী বিহুৰ মঞ্চত অংগৰাগ পাপন মহন্তৰ লাইভ কনচাৰ্ট',
                        },
                      },
                    })
                  }
                  className="font-mono text-[11px] text-[var(--adm-muted)] hover:text-[var(--adm-ink)] underline cursor-pointer"
                >
                  Use Official YouTube Video
                </button>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <input
                  type="text"
                  value={siteForm.story.featuredImage}
                  placeholder="Paste YouTube URL, <iframe ...> embed code, or image URL"
                  onChange={(e) => {
                    const normalized = normalizeStoryMediaInput(e.target.value);
                    setSiteForm({
                      ...siteForm,
                      story: { ...siteForm.story, featuredImage: normalized },
                    });
                  }}
                  className="flex-1 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setPickerTarget({
                      category: 'moments',
                      onPick: (url) =>
                        setSiteForm((prev) => ({
                          ...prev,
                          story: { ...prev.story, featuredImage: url },
                        })),
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                >
                  <ImageIcon className="h-3.5 w-3.5" /> Pick Image
                </button>
              </div>
              <p className="text-[11px] text-[var(--adm-muted)]">
                Tip: Paste any YouTube link (<code className="font-mono">youtube.com/watch?v=...</code>, <code className="font-mono">youtu.be/...</code>), a full <code className="font-mono">&lt;iframe&gt;</code> embed snippet, or pick a photograph from the Media Library. YouTube videos automatically play muted when scrolled into view with full player controls.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Fig. 01 Caption (EN)</span>
                  <input
                    type="text"
                    value={siteForm.story.figCaption.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        story: {
                          ...siteForm.story,
                          figCaption: { ...siteForm.story.figCaption, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Fig. 01 Caption (AS)</span>
                  <input
                    type="text"
                    value={siteForm.story.figCaption.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        story: {
                          ...siteForm.story,
                          figCaption: { ...siteForm.story.figCaption, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
              </div>
            </div>

            {/* Stats editor */}
            <div className="space-y-2.5 pt-2 border-t border-[var(--adm-border)]">
              <p className="text-xs font-semibold">Heritage Counters</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {siteForm.story.stats.map((st, idx) => (
                  <div
                    key={st.id}
                    className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-3 space-y-2"
                  >
                    <div className="grid grid-cols-3 gap-1.5">
                      <input
                        type="number"
                        value={st.value}
                        title="Numeric counter value"
                        onChange={(e) => {
                          const next = [...siteForm.story.stats];
                          next[idx] = { ...st, value: Number(e.target.value) || 0 };
                          setSiteForm({ ...siteForm, story: { ...siteForm.story, stats: next } });
                        }}
                        className="rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2 py-1 font-mono text-xs"
                      />
                      <input
                        type="text"
                        value={st.suffix.en}
                        placeholder="Suffix EN"
                        onChange={(e) => {
                          const next = [...siteForm.story.stats];
                          next[idx] = { ...st, suffix: { ...st.suffix, en: e.target.value } };
                          setSiteForm({ ...siteForm, story: { ...siteForm.story, stats: next } });
                        }}
                        className="rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2 py-1 text-xs"
                      />
                      <input
                        type="text"
                        value={st.suffix.as}
                        placeholder="Suffix AS"
                        onChange={(e) => {
                          const next = [...siteForm.story.stats];
                          next[idx] = { ...st, suffix: { ...st.suffix, as: e.target.value } };
                          setSiteForm({ ...siteForm, story: { ...siteForm.story, stats: next } });
                        }}
                        className="rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2 py-1 text-xs"
                      />
                    </div>
                    <input
                      type="text"
                      value={st.label.en}
                      placeholder="Label (EN)"
                      onChange={(e) => {
                        const next = [...siteForm.story.stats];
                        next[idx] = { ...st, label: { ...st.label, en: e.target.value } };
                        setSiteForm({ ...siteForm, story: { ...siteForm.story, stats: next } });
                      }}
                      className="w-full rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2 py-1 text-xs"
                    />
                    <input
                      type="text"
                      value={st.label.as}
                      placeholder="Label (AS)"
                      onChange={(e) => {
                        const next = [...siteForm.story.stats];
                        next[idx] = { ...st, label: { ...st.label, as: e.target.value } };
                        setSiteForm({ ...siteForm, story: { ...siteForm.story, stats: next } });
                      }}
                      className="w-full rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2 py-1 text-xs"
                    />
                    <input
                      type="text"
                      value={st.detail?.en || ''}
                      placeholder="Sub-detail (EN)"
                      onChange={(e) => {
                        const next = [...siteForm.story.stats];
                        next[idx] = {
                          ...st,
                          detail: { ...(st.detail || { en: '', as: '' }), en: e.target.value },
                        };
                        setSiteForm({ ...siteForm, story: { ...siteForm.story, stats: next } });
                      }}
                      className="w-full rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2 py-1 text-[11px] text-[var(--adm-muted)]"
                    />
                    <input
                      type="text"
                      value={st.detail?.as || ''}
                      placeholder="Sub-detail (AS)"
                      onChange={(e) => {
                        const next = [...siteForm.story.stats];
                        next[idx] = {
                          ...st,
                          detail: { ...(st.detail || { en: '', as: '' }), as: e.target.value },
                        };
                        setSiteForm({ ...siteForm, story: { ...siteForm.story, stats: next } });
                      }}
                      className="w-full rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2 py-1 text-[11px] text-[var(--adm-muted)]"
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Chapter Headings: Artists, Moments & Committee */}
          <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">Chapter Headings (Artists, Moments &amp; Committee)</h3>
                <p className="text-xs text-[var(--adm-muted)]">
                  Control the bilingual kickers, section titles, italic accents, and subtitles for Chapters ii, iii, and iv.
                </p>
              </div>
            </div>

            {/* Chapter ii: Artists Section */}
            <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-4 space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--adm-muted)]">
                Chapter ii · Hosted Artists Section
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Chapter Label (EN)</span>
                  <input
                    type="text"
                    value={siteForm.artistsSection.chapterLabel.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        artistsSection: {
                          ...siteForm.artistsSection,
                          chapterLabel: { ...siteForm.artistsSection.chapterLabel, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Chapter Label (AS)</span>
                  <input
                    type="text"
                    value={siteForm.artistsSection.chapterLabel.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        artistsSection: {
                          ...siteForm.artistsSection,
                          chapterLabel: { ...siteForm.artistsSection.chapterLabel, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Heading Prefix (EN)</span>
                  <input
                    type="text"
                    value={siteForm.artistsSection.headingPrefix.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        artistsSection: {
                          ...siteForm.artistsSection,
                          headingPrefix: { ...siteForm.artistsSection.headingPrefix, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Heading Prefix (AS)</span>
                  <input
                    type="text"
                    value={siteForm.artistsSection.headingPrefix.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        artistsSection: {
                          ...siteForm.artistsSection,
                          headingPrefix: { ...siteForm.artistsSection.headingPrefix, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Heading Italic Accent (EN)</span>
                  <input
                    type="text"
                    value={siteForm.artistsSection.headingItalic.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        artistsSection: {
                          ...siteForm.artistsSection,
                          headingItalic: { ...siteForm.artistsSection.headingItalic, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Heading Italic Accent (AS)</span>
                  <input
                    type="text"
                    value={siteForm.artistsSection.headingItalic.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        artistsSection: {
                          ...siteForm.artistsSection,
                          headingItalic: { ...siteForm.artistsSection.headingItalic, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Interaction Hint (EN)</span>
                  <input
                    type="text"
                    value={siteForm.artistsSection.hint.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        artistsSection: {
                          ...siteForm.artistsSection,
                          hint: { ...siteForm.artistsSection.hint, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Interaction Hint (AS)</span>
                  <input
                    type="text"
                    value={siteForm.artistsSection.hint.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        artistsSection: {
                          ...siteForm.artistsSection,
                          hint: { ...siteForm.artistsSection.hint, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Footer Row Title (EN)</span>
                  <input
                    type="text"
                    value={siteForm.artistsSection.andManyMore.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        artistsSection: {
                          ...siteForm.artistsSection,
                          andManyMore: { ...siteForm.artistsSection.andManyMore, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Footer Row Title (AS)</span>
                  <input
                    type="text"
                    value={siteForm.artistsSection.andManyMore.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        artistsSection: {
                          ...siteForm.artistsSection,
                          andManyMore: { ...siteForm.artistsSection.andManyMore, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Footer Row Note (EN)</span>
                  <input
                    type="text"
                    value={siteForm.artistsSection.andManyMoreNote.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        artistsSection: {
                          ...siteForm.artistsSection,
                          andManyMoreNote: { ...siteForm.artistsSection.andManyMoreNote, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Footer Row Note (AS)</span>
                  <input
                    type="text"
                    value={siteForm.artistsSection.andManyMoreNote.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        artistsSection: {
                          ...siteForm.artistsSection,
                          andManyMoreNote: { ...siteForm.artistsSection.andManyMoreNote, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
              </div>
            </div>

            {/* Chapter iii: Moments Section */}
            <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-4 space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--adm-muted)]">
                Chapter iii · Moments Archive &amp; Reels Section
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Chapter Label (EN)</span>
                  <input
                    type="text"
                    value={siteForm.momentsSection.chapterLabel.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        momentsSection: {
                          ...siteForm.momentsSection,
                          chapterLabel: { ...siteForm.momentsSection.chapterLabel, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Chapter Label (AS)</span>
                  <input
                    type="text"
                    value={siteForm.momentsSection.chapterLabel.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        momentsSection: {
                          ...siteForm.momentsSection,
                          chapterLabel: { ...siteForm.momentsSection.chapterLabel, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Heading Prefix (EN)</span>
                  <input
                    type="text"
                    value={siteForm.momentsSection.headingPrefix.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        momentsSection: {
                          ...siteForm.momentsSection,
                          headingPrefix: { ...siteForm.momentsSection.headingPrefix, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Heading Prefix (AS)</span>
                  <input
                    type="text"
                    value={siteForm.momentsSection.headingPrefix.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        momentsSection: {
                          ...siteForm.momentsSection,
                          headingPrefix: { ...siteForm.momentsSection.headingPrefix, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Heading Italic Accent (EN)</span>
                  <input
                    type="text"
                    value={siteForm.momentsSection.headingItalic.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        momentsSection: {
                          ...siteForm.momentsSection,
                          headingItalic: { ...siteForm.momentsSection.headingItalic, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Heading Italic Accent (AS)</span>
                  <input
                    type="text"
                    value={siteForm.momentsSection.headingItalic.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        momentsSection: {
                          ...siteForm.momentsSection,
                          headingItalic: { ...siteForm.momentsSection.headingItalic, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Stills Grid Subheading (EN)</span>
                  <input
                    type="text"
                    value={siteForm.momentsSection.stillsHeading.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        momentsSection: {
                          ...siteForm.momentsSection,
                          stillsHeading: { ...siteForm.momentsSection.stillsHeading, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Stills Grid Subheading (AS)</span>
                  <input
                    type="text"
                    value={siteForm.momentsSection.stillsHeading.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        momentsSection: {
                          ...siteForm.momentsSection,
                          stillsHeading: { ...siteForm.momentsSection.stillsHeading, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
              </div>
            </div>

            {/* Chapter iv: Committee Section */}
            <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-4 space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--adm-muted)]">
                Chapter iv · Organizing Committee Section
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Chapter Label (EN)</span>
                  <input
                    type="text"
                    value={siteForm.committeeSection.chapterLabel.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        committeeSection: {
                          ...siteForm.committeeSection,
                          chapterLabel: { ...siteForm.committeeSection.chapterLabel, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Chapter Label (AS)</span>
                  <input
                    type="text"
                    value={siteForm.committeeSection.chapterLabel.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        committeeSection: {
                          ...siteForm.committeeSection,
                          chapterLabel: { ...siteForm.committeeSection.chapterLabel, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Heading Prefix (EN)</span>
                  <input
                    type="text"
                    value={siteForm.committeeSection.headingPrefix.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        committeeSection: {
                          ...siteForm.committeeSection,
                          headingPrefix: { ...siteForm.committeeSection.headingPrefix, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Heading Prefix (AS)</span>
                  <input
                    type="text"
                    value={siteForm.committeeSection.headingPrefix.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        committeeSection: {
                          ...siteForm.committeeSection,
                          headingPrefix: { ...siteForm.committeeSection.headingPrefix, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Heading Italic Accent (EN)</span>
                  <input
                    type="text"
                    value={siteForm.committeeSection.headingItalic.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        committeeSection: {
                          ...siteForm.committeeSection,
                          headingItalic: { ...siteForm.committeeSection.headingItalic, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Heading Italic Accent (AS)</span>
                  <input
                    type="text"
                    value={siteForm.committeeSection.headingItalic.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        committeeSection: {
                          ...siteForm.committeeSection,
                          headingItalic: { ...siteForm.committeeSection.headingItalic, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Committee Subtitle (EN)</span>
                  <textarea
                    rows={2}
                    value={siteForm.committeeSection.subtitle.en}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        committeeSection: {
                          ...siteForm.committeeSection,
                          subtitle: { ...siteForm.committeeSection.subtitle, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-[var(--adm-muted)]">Committee Subtitle (AS)</span>
                  <textarea
                    rows={2}
                    value={siteForm.committeeSection.subtitle.as}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        committeeSection: {
                          ...siteForm.committeeSection,
                          subtitle: { ...siteForm.committeeSection.subtitle, as: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-1.5 text-xs outline-none"
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Footer Copy */}
          <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
            <h3 className="text-sm font-semibold">Footer &amp; Brand Colophon</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Site Brand Name (EN)</span>
                <input
                  type="text"
                  value={siteForm.brand.en}
                  onChange={(e) => setSiteForm({ ...siteForm, brand: { ...siteForm.brand, en: e.target.value } })}
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Site Brand Name (AS)</span>
                <input
                  type="text"
                  value={siteForm.brand.as}
                  onChange={(e) => setSiteForm({ ...siteForm, brand: { ...siteForm.brand, as: e.target.value } })}
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Footer Kicker (EN)</span>
                <input
                  type="text"
                  value={siteForm.footer.kicker.en}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: { ...siteForm.footer, kicker: { ...siteForm.footer.kicker, en: e.target.value } },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Footer Kicker (AS)</span>
                <input
                  type="text"
                  value={siteForm.footer.kicker.as}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: { ...siteForm.footer, kicker: { ...siteForm.footer.kicker, as: e.target.value } },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Footer Heading Prefix (EN)</span>
                <input
                  type="text"
                  value={siteForm.footer.headingPrefix.en}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: {
                        ...siteForm.footer,
                        headingPrefix: { ...siteForm.footer.headingPrefix, en: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Footer Heading Prefix (AS)</span>
                <input
                  type="text"
                  value={siteForm.footer.headingPrefix.as}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: {
                        ...siteForm.footer,
                        headingPrefix: { ...siteForm.footer.headingPrefix, as: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Footer Heading Italic (EN)</span>
                <input
                  type="text"
                  value={siteForm.footer.headingItalic.en}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: {
                        ...siteForm.footer,
                        headingItalic: { ...siteForm.footer.headingItalic, en: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Footer Heading Italic (AS)</span>
                <input
                  type="text"
                  value={siteForm.footer.headingItalic.as}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: {
                        ...siteForm.footer,
                        headingItalic: { ...siteForm.footer.headingItalic, as: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Footer Heading Suffix (EN)</span>
                <input
                  type="text"
                  value={siteForm.footer.headingSuffix.en}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: {
                        ...siteForm.footer,
                        headingSuffix: { ...siteForm.footer.headingSuffix, en: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Footer Heading Suffix (AS)</span>
                <input
                  type="text"
                  value={siteForm.footer.headingSuffix.as}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: {
                        ...siteForm.footer,
                        headingSuffix: { ...siteForm.footer.headingSuffix, as: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Footer Place Label (EN)</span>
                <input
                  type="text"
                  value={siteForm.footer.place.en}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: { ...siteForm.footer, place: { ...siteForm.footer.place, en: e.target.value } },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Footer Place Label (AS)</span>
                <input
                  type="text"
                  value={siteForm.footer.place.as}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: { ...siteForm.footer, place: { ...siteForm.footer.place, as: e.target.value } },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Footer Established Label (EN)</span>
                <input
                  type="text"
                  value={siteForm.footer.established.en}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: {
                        ...siteForm.footer,
                        established: { ...siteForm.footer.established, en: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Footer Established Label (AS)</span>
                <input
                  type="text"
                  value={siteForm.footer.established.as}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: {
                        ...siteForm.footer,
                        established: { ...siteForm.footer.established, as: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Footer Copyright (EN)</span>
                <input
                  type="text"
                  value={siteForm.footer.copyright.en}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: { ...siteForm.footer, copyright: { ...siteForm.footer.copyright, en: e.target.value } },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--adm-muted)]">Footer Copyright (AS)</span>
                <input
                  type="text"
                  value={siteForm.footer.copyright.as}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: { ...siteForm.footer, copyright: { ...siteForm.footer.copyright, as: e.target.value } },
                    })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </label>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveSiteDraft('Updated Core, Chapters & Footer copy')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-4 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" /> Save Core Copy to Draft
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ===== SUBTAB: ARTISTS CRUD ===== */}
      {subTab === 'artists' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--adm-muted)]">
              Manage hosted singers, portraits, hover notes, publication status, and stage roster order.
            </p>
            <button
              type="button"
              onClick={() =>
                setEditingArtist({
                  id: makeSafeId('artist'),
                  name: { en: '', as: '' },
                  role: { en: 'Assamese Playback & Bihu Singer', as: 'অসমীয়া সংগীত শিল্পী' },
                  highlight: { en: '', as: '' },
                  image: '',
                  motif: 'dhol',
                  tone: 'stage',
                  status: 'draft',
                  visible: true,
                  order: allArtists.length,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-2 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Artist
            </button>
          </div>

          {editingArtist && (
            <div className="rounded-xl border border-[var(--adm-ink)]/30 bg-[var(--adm-surface)] p-5 space-y-4">
              <h3 className="text-sm font-semibold">Edit Artist Record</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <input
                  type="text"
                  placeholder="Artist Name (EN)"
                  value={editingArtist.name.en}
                  onChange={(e) =>
                    setEditingArtist({ ...editingArtist, name: { ...editingArtist.name, en: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Artist Name (AS)"
                  value={editingArtist.name.as}
                  onChange={(e) =>
                    setEditingArtist({ ...editingArtist, name: { ...editingArtist.name, as: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Role / Genre (EN)"
                  value={editingArtist.role.en}
                  onChange={(e) =>
                    setEditingArtist({ ...editingArtist, role: { ...editingArtist.role, en: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Role / Genre (AS)"
                  value={editingArtist.role.as}
                  onChange={(e) =>
                    setEditingArtist({ ...editingArtist, role: { ...editingArtist.role, as: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  placeholder="Editorial Highlight (EN)"
                  value={editingArtist.highlight.en}
                  onChange={(e) =>
                    setEditingArtist({ ...editingArtist, highlight: { ...editingArtist.highlight, en: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  placeholder="Editorial Highlight (AS)"
                  value={editingArtist.highlight.as}
                  onChange={(e) =>
                    setEditingArtist({ ...editingArtist, highlight: { ...editingArtist.highlight, as: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
                <div className="md:col-span-2 flex gap-2">
                  <input
                    type="text"
                    placeholder="Portrait Image URL"
                    value={editingArtist.image}
                    onChange={(e) => setEditingArtist({ ...editingArtist, image: e.target.value })}
                    className="flex-1 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPickerTarget({
                        category: 'artists',
                        onPick: (url) => setEditingArtist((prev) => (prev ? { ...prev, image: url } : null)),
                      })
                    }
                    className="rounded-lg border border-[var(--adm-border)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                  >
                    Pick Image
                  </button>
                </div>
                <select
                  value={editingArtist.status}
                  disabled={!canPublish}
                  onChange={(e) => setEditingArtist({ ...editingArtist, status: e.target.value as ContentStatus })}
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingArtist.visible}
                    onChange={(e) => setEditingArtist({ ...editingArtist, visible: e.target.checked })}
                  />
                  Visible on site
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingArtist(null)}
                  className="rounded-lg border border-[var(--adm-border)] px-3.5 py-1.5 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await saveArtist(editingArtist);
                    setEditingArtist(null);
                    onToast('Artist saved to Draft. Click "Publish Changes" to push live.');
                  }}
                  className="rounded-lg bg-[var(--adm-accent)] px-4 py-1.5 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer"
                >
                  Save Artist to Draft
                </button>
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)]">
            <div className="divide-y divide-[var(--adm-border)]">
              {allArtists.map((artist, idx) => (
                <div key={artist.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)]">
                      {artist.image ? (
                        <img src={artist.image} alt={artist.name.en} className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {artist.name.en} <span className="text-xs text-[var(--adm-muted)]">· {artist.name.as}</span>
                      </p>
                      <p className="truncate text-xs text-[var(--adm-muted)]">{artist.role.en}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${STATUS_BADGE[artist.status]}`}>
                      {artist.status}
                    </span>
                    <button
                      type="button"
                      title={artist.visible ? 'Hide' : 'Show'}
                      onClick={() => void saveArtist({ ...artist, visible: !artist.visible })}
                      className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
                    >
                      {artist.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => void moveItem(allArtists, idx, -1, reorderArtists)}
                      disabled={idx === 0}
                      className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void moveItem(allArtists, idx, 1, reorderArtists)}
                      disabled={idx === allArtists.length - 1}
                      className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingArtist(artist)}
                      className="rounded-md border border-[var(--adm-border)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                    >
                      Edit
                    </button>
                    {canPublish && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            label: artist.name.en,
                            run: async () => {
                              await deleteArtist(artist);
                              onToast('Artist permanently deleted.');
                            },
                          })
                        }
                        className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-red-500/10 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===== SUBTAB: MOMENTS CRUD ===== */}
      {subTab === 'moments' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--adm-muted)]">
              Curate photographic stills in the Moments Archive with frame numbers, captions, years, and layout spans.
            </p>
            <button
              type="button"
              onClick={() =>
                setEditingMoment({
                  id: makeSafeId('moment'),
                  frameNo: String(allMoments.length + 1).padStart(2, '0'),
                  caption: { en: '', as: '' },
                  location: { en: 'Matia Bihu Ground', as: 'মাটিয়া বিহুতলী' },
                  year: new Date().getFullYear(),
                  aspectRatio: '4 / 3',
                  layoutSpan: 'md:col-span-6',
                  image: '',
                  motif: 'xorai',
                  tone: 'muga',
                  status: 'draft',
                  visible: true,
                  order: allMoments.length,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-2 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Moment
            </button>
          </div>

          {editingMoment && (
            <div className="rounded-xl border border-[var(--adm-ink)]/30 bg-[var(--adm-surface)] p-5 space-y-4">
              <h3 className="text-sm font-semibold">Edit Archival Moment</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Frame No (e.g. 09)"
                  value={editingMoment.frameNo}
                  onChange={(e) => setEditingMoment({ ...editingMoment, frameNo: e.target.value })}
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 font-mono text-xs"
                />
                <input
                  type="number"
                  placeholder="Year"
                  value={editingMoment.year}
                  onChange={(e) => setEditingMoment({ ...editingMoment, year: Number(e.target.value) || 2025 })}
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 font-mono text-xs"
                />
                <select
                  value={editingMoment.layoutSpan}
                  onChange={(e) => setEditingMoment({ ...editingMoment, layoutSpan: e.target.value })}
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                >
                  <option value="md:col-span-6">Half Width (6 cols)</option>
                  <option value="md:col-span-7">Wide (7 cols)</option>
                  <option value="md:col-span-5">Compact (5 cols)</option>
                  <option value="md:col-span-12">Full Spread (12 cols)</option>
                </select>
                <input
                  type="text"
                  placeholder="Caption (EN)"
                  value={editingMoment.caption.en}
                  onChange={(e) =>
                    setEditingMoment({ ...editingMoment, caption: { ...editingMoment.caption, en: e.target.value } })
                  }
                  className="md:col-span-2 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Caption (AS)"
                  value={editingMoment.caption.as}
                  onChange={(e) =>
                    setEditingMoment({ ...editingMoment, caption: { ...editingMoment.caption, as: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Location (EN)"
                  value={editingMoment.location.en}
                  onChange={(e) =>
                    setEditingMoment({ ...editingMoment, location: { ...editingMoment.location, en: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Location (AS)"
                  value={editingMoment.location.as}
                  onChange={(e) =>
                    setEditingMoment({ ...editingMoment, location: { ...editingMoment.location, as: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <div className="flex gap-2">
                  <select
                    value={editingMoment.motif}
                    onChange={(e) => setEditingMoment({ ...editingMoment, motif: e.target.value as MotifType })}
                    className="flex-1 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2 py-2 text-xs"
                  >
                    <option value="dhol">Dhol</option>
                    <option value="jaapi">Jaapi</option>
                    <option value="kopou">Kopou</option>
                    <option value="xorai">Xorai</option>
                  </select>
                  <select
                    value={editingMoment.tone}
                    onChange={(e) => setEditingMoment({ ...editingMoment, tone: e.target.value as ToneType })}
                    className="flex-1 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2 py-2 text-xs"
                  >
                    <option value="muga">Muga</option>
                    <option value="crimson">Crimson</option>
                    <option value="stage">Stage</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
                <div className="md:col-span-2 flex gap-2">
                  <input
                    type="text"
                    placeholder="Photo URL"
                    value={editingMoment.image}
                    onChange={(e) => setEditingMoment({ ...editingMoment, image: e.target.value })}
                    className="flex-1 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPickerTarget({
                        category: 'moments',
                        onPick: (url) => setEditingMoment((prev) => (prev ? { ...prev, image: url } : null)),
                      })
                    }
                    className="rounded-lg border border-[var(--adm-border)] px-3 py-2 text-xs font-medium cursor-pointer"
                  >
                    Pick Photo
                  </button>
                </div>
                <select
                  value={editingMoment.status}
                  disabled={!canPublish}
                  onChange={(e) => setEditingMoment({ ...editingMoment, status: e.target.value as ContentStatus })}
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingMoment.visible}
                    onChange={(e) => setEditingMoment({ ...editingMoment, visible: e.target.checked })}
                  />
                  Visible
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingMoment(null)}
                  className="rounded-lg border border-[var(--adm-border)] px-3.5 py-1.5 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await saveMoment(editingMoment);
                    setEditingMoment(null);
                    onToast('Moment saved to Draft. Click "Publish Changes" to push live.');
                  }}
                  className="rounded-lg bg-[var(--adm-accent)] px-4 py-1.5 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer"
                >
                  Save Moment to Draft
                </button>
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] divide-y divide-[var(--adm-border)]">
            {allMoments.map((m, idx) => (
              <div key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-14 shrink-0 overflow-hidden rounded-md border border-[var(--adm-border)] bg-[var(--adm-bg)]">
                    {m.image ? <img src={m.image} alt={m.caption.en} className="h-full w-full object-cover" /> : null}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      <span className="font-mono text-xs text-[var(--adm-muted)] mr-2">#{m.frameNo}</span>
                      {m.caption.en}
                    </p>
                    <p className="truncate text-xs text-[var(--adm-muted)]">
                      {m.location.en} · {m.year}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${STATUS_BADGE[m.status]}`}>
                    {m.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => void saveMoment({ ...m, visible: !m.visible })}
                    className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
                  >
                    {m.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void moveItem(allMoments, idx, -1, reorderMoments)}
                    disabled={idx === 0}
                    className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void moveItem(allMoments, idx, 1, reorderMoments)}
                    disabled={idx === allMoments.length - 1}
                    className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingMoment(m)}
                    className="rounded-md border border-[var(--adm-border)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                  >
                    Edit
                  </button>
                  {canPublish && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          label: m.caption.en || m.frameNo,
                          run: async () => {
                            await deleteMoment(m);
                            onToast('Moment deleted.');
                          },
                        })
                      }
                      className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-red-500/10 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===== SUBTAB: COMMITTEE CRUD ===== */}
      {subTab === 'committee' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--adm-muted)]">
              Manage the Organizing Committee office bearers and sub-committee wings.
            </p>
            <button
              type="button"
              onClick={() =>
                setEditingCommittee({
                  id: makeSafeId('member'),
                  name: { en: '', as: '' },
                  role: { en: '', as: '' },
                  wing: { en: '', as: '' },
                  status: 'draft',
                  visible: true,
                  order: allCommittee.length,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-2 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Member
            </button>
          </div>

          {editingCommittee && (
            <div className="rounded-xl border border-[var(--adm-ink)]/30 bg-[var(--adm-surface)] p-5 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Full Name (EN)"
                  value={editingCommittee.name.en}
                  onChange={(e) =>
                    setEditingCommittee({ ...editingCommittee, name: { ...editingCommittee.name, en: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Full Name (AS)"
                  value={editingCommittee.name.as}
                  onChange={(e) =>
                    setEditingCommittee({ ...editingCommittee, name: { ...editingCommittee.name, as: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Role (EN)"
                  value={editingCommittee.role.en}
                  onChange={(e) =>
                    setEditingCommittee({ ...editingCommittee, role: { ...editingCommittee.role, en: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Role (AS)"
                  value={editingCommittee.role.as}
                  onChange={(e) =>
                    setEditingCommittee({ ...editingCommittee, role: { ...editingCommittee.role, as: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Wing / Sub-committee (EN)"
                  value={editingCommittee.wing.en}
                  onChange={(e) =>
                    setEditingCommittee({ ...editingCommittee, wing: { ...editingCommittee.wing, en: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Wing / Sub-committee (AS)"
                  value={editingCommittee.wing.as}
                  onChange={(e) =>
                    setEditingCommittee({ ...editingCommittee, wing: { ...editingCommittee.wing, as: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-3">
                  <select
                    value={editingCommittee.status}
                    disabled={!canPublish}
                    onChange={(e) =>
                      setEditingCommittee({ ...editingCommittee, status: e.target.value as ContentStatus })
                    }
                    className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-1.5 text-xs"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingCommittee.visible}
                      onChange={(e) => setEditingCommittee({ ...editingCommittee, visible: e.target.checked })}
                    />
                    Visible
                  </label>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingCommittee(null)}
                    className="rounded-lg border border-[var(--adm-border)] px-3 py-1.5 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await saveCommitteeMember(editingCommittee);
                      setEditingCommittee(null);
                      onToast('Committee member saved to Draft. Click "Publish Changes" to push live.');
                    }}
                    className="rounded-lg bg-[var(--adm-accent)] px-4 py-1.5 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer"
                  >
                    Save Member to Draft
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] divide-y divide-[var(--adm-border)]">
            {allCommittee.map((c, idx) => (
              <div key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{c.name.en}</p>
                  <p className="truncate text-xs text-[var(--adm-muted)]">
                    {c.role.en} · {c.wing.en}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${STATUS_BADGE[c.status]}`}>
                    {c.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => void saveCommitteeMember({ ...c, visible: !c.visible })}
                    className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
                  >
                    {c.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void moveItem(allCommittee, idx, -1, reorderCommittee)}
                    disabled={idx === 0}
                    className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void moveItem(allCommittee, idx, 1, reorderCommittee)}
                    disabled={idx === allCommittee.length - 1}
                    className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCommittee(c)}
                    className="rounded-md border border-[var(--adm-border)] px-2.5 py-1 text-xs font-medium cursor-pointer"
                  >
                    Edit
                  </button>
                  {canPublish && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          label: c.name.en,
                          run: async () => {
                            await deleteCommitteeMember(c);
                            onToast('Committee member deleted.');
                          },
                        })
                      }
                      className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-red-500/10 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===== SUBTAB: CUSTOM CONTENT BLOCKS ===== */}
      {subTab === 'blocks' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--adm-muted)]">
              Create custom editorial announcements, event schedules, sponsorship calls, or special notices shown on the public homepage.
            </p>
            <button
              type="button"
              onClick={() =>
                setEditingBlock({
                  id: makeSafeId('block'),
                  kicker: { en: 'Special Notice', as: 'বিশেষ জাননী' },
                  title: { en: '', as: '' },
                  body: { en: '', as: '' },
                  ctaLabel: { en: 'Learn More', as: 'অধিক জানক' },
                  ctaUrl: '#contact',
                  image: '',
                  status: 'draft',
                  visible: true,
                  order: allBlocks.length,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-2 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> New Content Block
            </button>
          </div>

          {editingBlock && (
            <div className="rounded-xl border border-[var(--adm-ink)]/30 bg-[var(--adm-surface)] p-5 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Kicker (EN)"
                  value={editingBlock.kicker.en}
                  onChange={(e) =>
                    setEditingBlock({ ...editingBlock, kicker: { ...editingBlock.kicker, en: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Kicker (AS)"
                  value={editingBlock.kicker.as}
                  onChange={(e) =>
                    setEditingBlock({ ...editingBlock, kicker: { ...editingBlock.kicker, as: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Headline (EN)"
                  value={editingBlock.title.en}
                  onChange={(e) =>
                    setEditingBlock({ ...editingBlock, title: { ...editingBlock.title, en: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Headline (AS)"
                  value={editingBlock.title.as}
                  onChange={(e) =>
                    setEditingBlock({ ...editingBlock, title: { ...editingBlock.title, as: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <textarea
                  rows={3}
                  placeholder="Body content (EN)"
                  value={editingBlock.body.en}
                  onChange={(e) =>
                    setEditingBlock({ ...editingBlock, body: { ...editingBlock.body, en: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <textarea
                  rows={3}
                  placeholder="Body content (AS)"
                  value={editingBlock.body.as}
                  onChange={(e) =>
                    setEditingBlock({ ...editingBlock, body: { ...editingBlock.body, as: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Button CTA Label (EN)"
                  value={editingBlock.ctaLabel.en}
                  onChange={(e) =>
                    setEditingBlock({ ...editingBlock, ctaLabel: { ...editingBlock.ctaLabel, en: e.target.value } })
                  }
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Button CTA Link URL (e.g. #contact or https://...)"
                  value={editingBlock.ctaUrl}
                  onChange={(e) => setEditingBlock({ ...editingBlock, ctaUrl: e.target.value })}
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                  <input
                    type="text"
                    placeholder="Optional Feature Image URL"
                    value={editingBlock.image}
                    onChange={(e) => setEditingBlock({ ...editingBlock, image: e.target.value })}
                    className="flex-1 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPickerTarget({
                        category: 'banners',
                        onPick: (url) => setEditingBlock((prev) => (prev ? { ...prev, image: url } : null)),
                      })
                    }
                    className="rounded-lg border border-[var(--adm-border)] px-3 py-1.5 text-xs cursor-pointer"
                  >
                    Pick Image
                  </button>
                </div>
                <select
                  value={editingBlock.status}
                  disabled={!canPublish}
                  onChange={(e) => setEditingBlock({ ...editingBlock, status: e.target.value as ContentStatus })}
                  className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-1.5 text-xs"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingBlock(null)}
                    className="rounded-lg border border-[var(--adm-border)] px-3 py-1.5 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await saveCustomBlock(editingBlock);
                      setEditingBlock(null);
                      onToast('Custom block saved to Draft. Click "Publish Changes" to push live.');
                    }}
                    className="rounded-lg bg-[var(--adm-accent)] px-4 py-1.5 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer"
                  >
                    Save Block to Draft
                  </button>
                </div>
              </div>
            </div>
          )}

          {allBlocks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--adm-border)] bg-[var(--adm-surface)] p-10 text-center text-xs text-[var(--adm-muted)]">
              No custom blocks created yet. Add one for Bihu schedules, competitions, or donor calls.
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] divide-y divide-[var(--adm-border)]">
              {allBlocks.map((b, idx) => (
                <div key={b.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{b.title.en || 'Untitled Block'}</p>
                    <p className="truncate text-xs text-[var(--adm-muted)]">{b.body.en}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${STATUS_BADGE[b.status]}`}>
                      {b.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => void saveCustomBlock({ ...b, visible: !b.visible })}
                      className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
                    >
                      {b.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => void moveItem(allBlocks, idx, -1, reorderCustomBlocks)}
                      disabled={idx === 0}
                      className="rounded-md p-1.5 text-[var(--adm-muted)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void moveItem(allBlocks, idx, 1, reorderCustomBlocks)}
                      disabled={idx === allBlocks.length - 1}
                      className="rounded-md p-1.5 text-[var(--adm-muted)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingBlock(b)}
                      className="rounded-md border border-[var(--adm-border)] px-2.5 py-1 text-xs font-medium cursor-pointer"
                    >
                      Edit
                    </button>
                    {canPublish && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            label: b.title.en || 'Custom block',
                            run: async () => {
                              await deleteCustomBlock(b);
                              onToast('Custom block deleted.');
                            },
                          })
                        }
                        className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-red-500/10 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===== SUBTAB: FREQUENTLY ASKED QUESTIONS (FAQ) ===== */}
      {subTab === 'faq' && (
        <div className="space-y-5">
          <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">FAQ Chapter & Heading</h3>
                <p className="text-xs text-[var(--adm-muted)]">
                  Customize the FAQ chapter kicker and bilingual section heading. Visitors click any question to expand the answer below.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveSiteDraft('Updated FAQ section & questions')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-4 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" /> Save FAQ to Draft
              </button>
            </div>

            {(() => {
              const currentFaq = siteForm.footer.faq || {
                chapterLabel: { en: 'FAQ', as: 'সঘনাই সোধা প্ৰশ্ন' },
                headingPrefix: { en: 'Frequently Asked ', as: 'সঘনাই সোধা ' },
                headingItalic: { en: 'Questions.', as: 'প্ৰশ্নসমূহ।' },
                items: [],
              };

              const updateFaqConfig = (patch: Partial<typeof currentFaq>) => {
                setSiteForm({
                  ...siteForm,
                  footer: {
                    ...siteForm.footer,
                    faq: {
                      ...currentFaq,
                      ...patch,
                    },
                  },
                });
              };

              return (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--adm-muted)]">FAQ Chapter Label (EN)</span>
                      <input
                        type="text"
                        value={currentFaq.chapterLabel.en}
                        onChange={(e) =>
                          updateFaqConfig({ chapterLabel: { ...currentFaq.chapterLabel, en: e.target.value } })
                        }
                        className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--adm-muted)]">FAQ Chapter Label (AS)</span>
                      <input
                        type="text"
                        value={currentFaq.chapterLabel.as}
                        onChange={(e) =>
                          updateFaqConfig({ chapterLabel: { ...currentFaq.chapterLabel, as: e.target.value } })
                        }
                        className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--adm-muted)]">Heading Prefix (EN)</span>
                      <input
                        type="text"
                        value={currentFaq.headingPrefix.en}
                        onChange={(e) =>
                          updateFaqConfig({
                            headingPrefix: { ...currentFaq.headingPrefix, en: e.target.value },
                          })
                        }
                        className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--adm-muted)]">Heading Prefix (AS)</span>
                      <input
                        type="text"
                        value={currentFaq.headingPrefix.as}
                        onChange={(e) =>
                          updateFaqConfig({
                            headingPrefix: { ...currentFaq.headingPrefix, as: e.target.value },
                          })
                        }
                        className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--adm-muted)]">Heading Italic Accent (EN)</span>
                      <input
                        type="text"
                        value={currentFaq.headingItalic.en}
                        onChange={(e) =>
                          updateFaqConfig({
                            headingItalic: { ...currentFaq.headingItalic, en: e.target.value },
                          })
                        }
                        className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--adm-muted)]">Heading Italic Accent (AS)</span>
                      <input
                        type="text"
                        value={currentFaq.headingItalic.as}
                        onChange={(e) =>
                          updateFaqConfig({
                            headingItalic: { ...currentFaq.headingItalic, as: e.target.value },
                          })
                        }
                        className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                      />
                    </label>
                  </div>

                  <div className="pt-4 border-t border-[var(--adm-border)] space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-semibold">FAQ Questions & Answers ({currentFaq.items.length})</h4>
                        <p className="text-[11px] text-[var(--adm-muted)]">
                          Add, edit, reorder, hide, or delete bilingual FAQ items.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateFaqConfig({
                            items: [
                              ...currentFaq.items,
                              {
                                id: makeSafeId('faq'),
                                question: { en: 'New FAQ Question?', as: 'নতুন প্ৰশ্ন?' },
                                answer: { en: 'Enter the answer here.', as: 'ইয়াত উত্তৰ লিখক।' },
                                visible: true,
                              },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add FAQ Question
                      </button>
                    </div>

                    <div className="space-y-3">
                      {currentFaq.items.map((item, idx) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-bg)] p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-[var(--adm-muted)]">
                              Q{String(idx + 1).padStart(2, '0')}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...currentFaq.items];
                                  next[idx] = { ...item, visible: !item.visible };
                                  updateFaqConfig({ items: next });
                                }}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                                  item.visible
                                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                    : 'border-[var(--adm-border)] text-[var(--adm-muted)]'
                                }`}
                              >
                                {item.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                                {item.visible ? 'Visible' : 'Hidden'}
                              </button>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  const next = [...currentFaq.items];
                                  const [removed] = next.splice(idx, 1);
                                  next.splice(idx - 1, 0, removed);
                                  updateFaqConfig({ items: next });
                                }}
                                className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === currentFaq.items.length - 1}
                                onClick={() => {
                                  const next = [...currentFaq.items];
                                  const [removed] = next.splice(idx, 1);
                                  next.splice(idx + 1, 0, removed);
                                  updateFaqConfig({ items: next });
                                }}
                                className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  updateFaqConfig({
                                    items: currentFaq.items.filter((_, i) => i !== idx),
                                  });
                                }}
                                className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-red-500/10 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <label className="space-y-1 text-xs">
                              <span className="text-[var(--adm-muted)]">Question (English)</span>
                              <input
                                type="text"
                                value={item.question.en}
                                onChange={(e) => {
                                  const next = [...currentFaq.items];
                                  next[idx] = {
                                    ...item,
                                    question: { ...item.question, en: e.target.value },
                                  };
                                  updateFaqConfig({ items: next });
                                }}
                                className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs outline-none"
                              />
                            </label>
                            <label className="space-y-1 text-xs">
                              <span className="text-[var(--adm-muted)]">Question (Assamese)</span>
                              <input
                                type="text"
                                value={item.question.as}
                                onChange={(e) => {
                                  const next = [...currentFaq.items];
                                  next[idx] = {
                                    ...item,
                                    question: { ...item.question, as: e.target.value },
                                  };
                                  updateFaqConfig({ items: next });
                                }}
                                className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs outline-none"
                              />
                            </label>
                            <label className="space-y-1 text-xs">
                              <span className="text-[var(--adm-muted)]">Answer (English)</span>
                              <textarea
                                rows={2}
                                value={item.answer.en}
                                onChange={(e) => {
                                  const next = [...currentFaq.items];
                                  next[idx] = {
                                    ...item,
                                    answer: { ...item.answer, en: e.target.value },
                                  };
                                  updateFaqConfig({ items: next });
                                }}
                                className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs outline-none"
                              />
                            </label>
                            <label className="space-y-1 text-xs">
                              <span className="text-[var(--adm-muted)]">Answer (Assamese)</span>
                              <textarea
                                rows={2}
                                value={item.answer.as}
                                onChange={(e) => {
                                  const next = [...currentFaq.items];
                                  next[idx] = {
                                    ...item,
                                    answer: { ...item.answer, as: e.target.value },
                                  };
                                  updateFaqConfig({ items: next });
                                }}
                                className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs outline-none"
                              />
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              );
            })()}
          </section>
        </div>
      )}

      {/* ===== SUBTAB: ANNOUNCEMENT BAR & PROMOTIONAL POPUP ===== */}
      {subTab === 'announcements' && (
        <div className="space-y-5">
          <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">Top Announcement Banner</h3>
                <p className="text-xs text-[var(--adm-muted)]">
                  Slim dismissible ribbon pinned at the top of the public website.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={siteForm.announcementBar.enabled}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      announcementBar: { ...siteForm.announcementBar, enabled: e.target.checked },
                    })
                  }
                />
                Enable Banner
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Announcement Text (EN)"
                value={siteForm.announcementBar.text.en}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    announcementBar: {
                      ...siteForm.announcementBar,
                      text: { ...siteForm.announcementBar.text, en: e.target.value },
                    },
                  })
                }
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Announcement Text (AS)"
                value={siteForm.announcementBar.text.as}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    announcementBar: {
                      ...siteForm.announcementBar,
                      text: { ...siteForm.announcementBar.text, as: e.target.value },
                    },
                  })
                }
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Action Link Label (EN)"
                value={siteForm.announcementBar.linkLabel.en}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    announcementBar: {
                      ...siteForm.announcementBar,
                      linkLabel: { ...siteForm.announcementBar.linkLabel, en: e.target.value },
                    },
                  })
                }
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Action Link Label (AS)"
                value={siteForm.announcementBar.linkLabel.as}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    announcementBar: {
                      ...siteForm.announcementBar,
                      linkLabel: { ...siteForm.announcementBar.linkLabel, as: e.target.value },
                    },
                  })
                }
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Action Link URL (#contact or https://...)"
                value={siteForm.announcementBar.linkUrl}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    announcementBar: { ...siteForm.announcementBar, linkUrl: e.target.value },
                  })
                }
                className="md:col-span-2 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
            </div>
          </section>

          <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">Promotional Popup Modal</h3>
                <p className="text-xs text-[var(--adm-muted)]">
                  Shown once per browser session for event invitations, tickets, or urgent notices.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={siteForm.promoPopup.enabled}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      promoPopup: { ...siteForm.promoPopup, enabled: e.target.checked },
                    })
                  }
                />
                Enable Popup
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Popup Kicker (EN)"
                value={siteForm.promoPopup.kicker.en}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    promoPopup: {
                      ...siteForm.promoPopup,
                      kicker: { ...siteForm.promoPopup.kicker, en: e.target.value },
                    },
                  })
                }
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Popup Kicker (AS)"
                value={siteForm.promoPopup.kicker.as}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    promoPopup: {
                      ...siteForm.promoPopup,
                      kicker: { ...siteForm.promoPopup.kicker, as: e.target.value },
                    },
                  })
                }
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Popup Title (EN)"
                value={siteForm.promoPopup.title.en}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    promoPopup: {
                      ...siteForm.promoPopup,
                      title: { ...siteForm.promoPopup.title, en: e.target.value },
                    },
                  })
                }
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Popup Title (AS)"
                value={siteForm.promoPopup.title.as}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    promoPopup: {
                      ...siteForm.promoPopup,
                      title: { ...siteForm.promoPopup.title, as: e.target.value },
                    },
                  })
                }
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                placeholder="Popup Description (EN)"
                value={siteForm.promoPopup.body.en}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    promoPopup: {
                      ...siteForm.promoPopup,
                      body: { ...siteForm.promoPopup.body, en: e.target.value },
                    },
                  })
                }
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                placeholder="Popup Description (AS)"
                value={siteForm.promoPopup.body.as}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    promoPopup: {
                      ...siteForm.promoPopup,
                      body: { ...siteForm.promoPopup.body, as: e.target.value },
                    },
                  })
                }
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="CTA Button Label (EN)"
                value={siteForm.promoPopup.ctaLabel.en}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    promoPopup: {
                      ...siteForm.promoPopup,
                      ctaLabel: { ...siteForm.promoPopup.ctaLabel, en: e.target.value },
                    },
                  })
                }
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="CTA Button Label (AS)"
                value={siteForm.promoPopup.ctaLabel.as}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    promoPopup: {
                      ...siteForm.promoPopup,
                      ctaLabel: { ...siteForm.promoPopup.ctaLabel, as: e.target.value },
                    },
                  })
                }
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="CTA URL"
                value={siteForm.promoPopup.ctaUrl}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    promoPopup: { ...siteForm.promoPopup, ctaUrl: e.target.value },
                  })
                }
                className="md:col-span-2 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex gap-2 flex-1">
                <input
                  type="text"
                  placeholder="Popup Banner Image URL"
                  value={siteForm.promoPopup.imageUrl}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      promoPopup: { ...siteForm.promoPopup, imageUrl: e.target.value },
                    })
                  }
                  className="flex-1 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setPickerTarget({
                      category: 'banners',
                      onPick: (url) =>
                        setSiteForm((prev) => ({
                          ...prev,
                          promoPopup: { ...prev.promoPopup, imageUrl: url },
                        })),
                    })
                  }
                  className="rounded-lg border border-[var(--adm-border)] px-3 py-2 text-xs font-medium cursor-pointer"
                >
                  Pick Banner
                </button>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveSiteDraft('Updated Announcements & Promo Popup')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-4 py-2 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" /> Save Announcements
              </button>
            </div>
          </section>
        </div>
      )}

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        defaultCategory={pickerTarget?.category || 'general'}
        onClose={() => setPickerTarget(null)}
        onSelect={(url) => pickerTarget?.onPick(url)}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Permanently delete item?"
        description={`"${confirmDelete?.label || ''}" will be permanently removed from Firestore.`}
        confirmLabel="Delete Permanently"
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) await confirmDelete.run();
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}
