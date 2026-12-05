import { ArrowDown, ArrowUp, Eye, EyeOff, Globe, Link2, Plus, Save, Trash2 } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import {
  NavItemConfig,
  getLinkedNavItemsForSection,
  getTargetSectionKeysForNavItem,
  isNavItemEffectivelyVisible,
  makeSafeId,
} from '../../types/cms';

interface LayoutTabProps {
  onToast: (msg: string) => void;
}

export function LayoutTab({ onToast }: LayoutTabProps) {
  const {
    publishedSite,
    workingDraft: siteForm,
    setWorkingDraft: setSiteForm,
    saveDraftSite,
    publishDraftSite,
    canPublish,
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
    const targetSec = siteForm.sections.find((s) => s.id === id);
    if (!targetSec) return;
    const nextVisible = !targetSec.visible;

    const nextSections = siteForm.sections.map((s) =>
      s.id === id ? { ...s, visible: nextVisible } : s
    );

    // When re-enabling a section, ensure its linked navigation item is also enabled
    // so both the section and its header/mobile link are restored together.
    let nextNavigation = siteForm.navigation;
    if (nextVisible) {
      const linkedIds = new Set(
        getLinkedNavItemsForSection(siteForm, targetSec.key).map((n) => n.id)
      );
      if (linkedIds.size > 0) {
        nextNavigation = siteForm.navigation.map((n) =>
          linkedIds.has(n.id) ? { ...n, visible: true } : n
        );
      }
    }

    setSiteForm({
      ...siteForm,
      sections: nextSections,
      navigation: nextNavigation,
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
            Control which homepage chapters are visible, reorder their vertical flow, and manage top navigation links. Hiding a section automatically hides its link from desktop and mobile menus.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3.5 py-2 text-xs font-medium text-[var(--adm-text)] hover:bg-[var(--adm-surface-2)] cursor-pointer disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" /> Save Layout to Draft
          </button>

          {canPublish && (
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                try {
                  await publishDraftSite(
                    'Published homepage section visibility & navigation layout',
                    siteForm
                  );
                  onToast('Section visibility & navigation published live to the website.');
                } catch (err) {
                  onToast(
                    err instanceof Error ? `Publish failed: ${err.message}` : 'Failed to publish layout.'
                  );
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-4 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
            >
              <Globe className="h-3.5 w-3.5" /> Save & Publish Live
            </button>
          )}
        </div>
      </div>

      {/* Homepage Sections */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4 sm:p-5 space-y-3">
        <div>
          <h3 className="text-sm font-semibold">Homepage Sections Order & Visibility</h3>
          <p className="text-xs text-[var(--adm-muted)]">
            Toggle any section off to hide both the section and its desktop/mobile navigation link without deleting content. Visible chapters auto-number sequentially (i., ii., iii., iv...).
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

              const linkedNavItems = getLinkedNavItemsForSection(siteForm, sec.key);
              const liveSection = publishedSite.sections.find((s) => s.key === sec.key);
              const liveVisible = liveSection ? Boolean(liveSection.visible) : true;
              const isPendingPublish = liveVisible !== sec.visible;

              return (
                <div
                  key={sec.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3.5 sm:px-4 py-3"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-[var(--adm-muted)] tabular-nums w-6 pt-0.5 sm:pt-0 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={`text-sm font-medium ${!sec.visible ? 'line-through opacity-50' : ''}`}>
                          {sec.label}
                        </p>
                        {chapterBadge && (
                          <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-serif italic text-xs font-semibold text-amber-700 dark:text-amber-300">
                            Chapter {chapterBadge}
                          </span>
                        )}
                        {isPendingPublish && (
                          <span className="rounded-md border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                            Draft differs from Live ({liveVisible ? 'Live: On' : 'Live: Off'})
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <p className="font-mono text-[10px] text-[var(--adm-muted)] uppercase">
                          key: {sec.key}
                        </p>
                        {linkedNavItems.map((navItem) => {
                          const effectiveNavVis = isNavItemEffectivelyVisible(siteForm, navItem);
                          return (
                            <span
                              key={navItem.id}
                              className={`inline-flex items-center gap-1 text-[10px] ${
                                effectiveNavVis
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-[var(--adm-muted)]'
                              }`}
                            >
                              <Link2 className="h-3 w-3" />
                              <span>
                                Nav: {navItem.label.en} ({navItem.href}){' '}
                                {effectiveNavVis ? '· Shown in Header & Mobile' : '· Auto-hidden in Header & Mobile'}
                              </span>
                            </span>
                          );
                        })}
                        {sec.key === 'footer' && !sec.visible && (
                          <span className="text-[10px] text-[var(--adm-muted)]">
                            (Contact hero hidden; copyright bar & Admin link remain accessible)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 ml-auto">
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
                      aria-label={`Move ${sec.label} up`}
                      className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, 1)}
                      disabled={idx === sortedSections.length - 1}
                      aria-label={`Move ${sec.label} down`}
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
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">Top Navigation Menu</h3>
            <p className="text-xs text-[var(--adm-muted)]">
              Edit bilingual labels, anchor targets (#about, #artists, #moments, #team, #contact), or external links. Links pointing to hidden sections automatically hide from desktop and mobile navigation.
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
          {siteForm.navigation.map((item, idx) => {
            const targetKeys = getTargetSectionKeysForNavItem(item);
            const effectiveVisible = isNavItemEffectivelyVisible(siteForm, item);
            const autoHiddenBySection = item.visible && targetKeys.length > 0 && !effectiveVisible;

            return (
              <div
                key={item.id}
                className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-3 space-y-2"
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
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
                      title={item.visible ? 'Link enabled' : 'Link disabled'}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs cursor-pointer ${
                        effectiveVisible
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'border-[var(--adm-border)] text-[var(--adm-muted)]'
                      }`}
                    >
                      {effectiveVisible ? (
                        <Eye className="h-3.5 w-3.5" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" />
                      )}
                      <span>{effectiveVisible ? 'Shown' : 'Hidden'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => moveNav(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${item.label.en} up`}
                      className="rounded-md p-1.5 text-[var(--adm-muted)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveNav(idx, 1)}
                      disabled={idx === siteForm.navigation.length - 1}
                      aria-label={`Move ${item.label.en} down`}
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
                      aria-label={`Delete ${item.label.en}`}
                      className="rounded-md p-1.5 text-[var(--adm-muted)] hover:bg-red-500/10 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {autoHiddenBySection && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300">
                    Auto-hidden in desktop and mobile navigation because target section ({targetKeys.join(' / ')}) is currently turned off above.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
