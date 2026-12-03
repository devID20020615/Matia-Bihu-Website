import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Trash2 } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { NavItemConfig, makeSafeId } from '../../types/cms';

interface LayoutTabProps {
  onToast: (msg: string) => void;
}

export function LayoutTab({ onToast }: LayoutTabProps) {
  const {
    workingDraft: siteForm,
    setWorkingDraft: setSiteForm,
    saveDraftSite,
    saving,
  } = useCms();

  const sortedSections = [...siteForm.sections].sort((a, b) => a.order - b.order);

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sortedSections.length) return;
    const copy = [...sortedSections];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    setSiteForm({
      ...siteForm,
      sections: copy.map((sec, i) => ({ ...sec, order: i })),
    });
  };

  const toggleSection = (id: string) => {
    setSiteForm({
      ...siteForm,
      sections: siteForm.sections.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)),
    });
  };

  const updateNav = (idx: number, patch: Partial<NavItemConfig>) => {
    const next = [...siteForm.navigation];
    next[idx] = { ...next[idx], ...patch };
    setSiteForm({ ...siteForm, navigation: next });
  };

  const moveNav = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= siteForm.navigation.length) return;
    const copy = [...siteForm.navigation];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    setSiteForm({ ...siteForm, navigation: copy });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Pages, Sections & Navigation</h2>
          <p className="text-xs text-[var(--adm-muted)]">
            Control which homepage chapters are visible, reorder their vertical flow, and manage top navigation links.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            try {
              await saveDraftSite(siteForm, 'Updated homepage section order and navigation menu', 'layout');
              onToast('Layout & navigation saved to Draft.');
            } catch (err) {
              onToast(err instanceof Error ? `Save failed: ${err.message}` : 'Failed to save layout.');
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-4 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" /> Save Layout to Draft
        </button>
      </div>

      {/* Homepage Sections */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-3">
        <div>
          <h3 className="text-sm font-semibold">Homepage Sections Order & Visibility</h3>
          <p className="text-xs text-[var(--adm-muted)]">
            Toggle any section off to hide it from visitors without deleting its content. Visible chapters auto-number sequentially (i., ii., iii., iv...).
          </p>
        </div>

        <div className="divide-y divide-[var(--adm-border)] rounded-lg border border-[var(--adm-border)]">
          {(() => {
            const romans = ['i.', 'ii.', 'iii.', 'iv.', 'v.', 'vi.', 'vii.', 'viii.'];
            let chapterCounter = 0;
            let countedArchive = false;
            const reelsVisible = sortedSections.find((s) => s.key === 'reels')?.visible ?? true;
            const momentsVisible = sortedSections.find((s) => s.key === 'moments')?.visible ?? true;

            return sortedSections.map((sec, idx) => {
              let chapterBadge: string | null = null;
              if (sec.visible) {
                if (sec.key === 'story' || sec.key === 'artists' || sec.key === 'committee' || sec.key === 'faq') {
                  chapterCounter += 1;
                  chapterBadge = romans[chapterCounter - 1] || `${chapterCounter}.`;
                } else if ((sec.key === 'reels' || sec.key === 'moments') && (reelsVisible || momentsVisible)) {
                  if (!countedArchive) {
                    countedArchive = true;
                    chapterCounter += 1;
                  }
                  chapterBadge = romans[chapterCounter - 1] || `${chapterCounter}.`;
                }
              }

              return (
                <div key={sec.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-[var(--adm-muted)] tabular-nums w-6">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className={`text-sm font-medium ${!sec.visible ? 'line-through opacity-50' : ''}`}>
                          {sec.label}
                        </p>
                        {chapterBadge && (
                          <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-serif italic text-xs font-semibold text-amber-700 dark:text-amber-300">
                            Chapter {chapterBadge}
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-[10px] text-[var(--adm-muted)] uppercase">
                        key: {sec.key}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleSection(sec.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        sec.visible
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'border-[var(--adm-border)] text-[var(--adm-muted)]'
                      }`}
                    >
                      {sec.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {sec.visible ? 'Visible' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, -1)}
                      disabled={idx === 0}
                      className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, 1)}
                      disabled={idx === sortedSections.length - 1}
                      className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </section>

      {/* Navigation Bar Links */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Top Navigation Menu</h3>
            <p className="text-xs text-[var(--adm-muted)]">
              Edit bilingual labels, anchor targets (#about, #artists, #moments, #team, #contact), or external links.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setSiteForm({
                ...siteForm,
                navigation: [
                  ...siteForm.navigation,
                  {
                    id: makeSafeId('nav'),
                    label: { en: 'New Link', as: 'নতুন লিংক' },
                    href: '#contact',
                    visible: true,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Menu Link
          </button>
        </div>

        <div className="space-y-2.5">
          {siteForm.navigation.map((item, idx) => (
            <div
              key={item.id}
              className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-3"
            >
              <input
                type="text"
                value={item.label.en}
                onChange={(e) => updateNav(idx, { label: { ...item.label, en: e.target.value } })}
                placeholder="Label (EN)"
                className="md:col-span-3 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={item.label.as}
                onChange={(e) => updateNav(idx, { label: { ...item.label, as: e.target.value } })}
                placeholder="Label (AS)"
                className="md:col-span-3 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={item.href}
                onChange={(e) => updateNav(idx, { href: e.target.value })}
                placeholder="#about or https://..."
                className="md:col-span-3 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2.5 py-1.5 font-mono text-xs"
              />
              <div className="md:col-span-3 flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => updateNav(idx, { visible: !item.visible })}
                  className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
                >
                  {item.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => moveNav(idx, -1)}
                  disabled={idx === 0}
                  className="rounded-md p-1.5 text-[var(--adm-muted)] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveNav(idx, 1)}
                  disabled={idx === siteForm.navigation.length - 1}
                  className="rounded-md p-1.5 text-[var(--adm-muted)] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSiteForm({
                      ...siteForm,
                      navigation: siteForm.navigation.filter((_, i) => i !== idx),
                    })
                  }
                  className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-red-500/10 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
