import { useEffect, useState } from 'react';
import { Image as ImageIcon, RotateCcw, Save } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { SiteStateData, ThemeColorsConfig, getDefaultSiteState } from '../../types/cms';
import { MediaPickerModal } from './MediaPickerModal';
import { VercelFirebaseGuide } from './VercelFirebaseGuide';

interface SettingsTabProps {
  onToast: (msg: string) => void;
}

const COLOR_LABELS: { key: keyof ThemeColorsConfig; label: string }[] = [
  { key: 'bg', label: 'Page Background' },
  { key: 'surface', label: 'Surface / Card' },
  { key: 'ink', label: 'Primary Ink' },
  { key: 'mute', label: 'Muted Ink' },
  { key: 'crimson', label: 'Crimson Accent' },
  { key: 'gold', label: 'Muga Gold Accent' },
];

const FEATURE_LABELS: { key: keyof SiteStateData['appearance']['features']; label: string; desc: string }[] = [
  { key: 'showKopouPetals', label: 'Floating Kopou Phul Petals', desc: 'Gentle orchid petals in Hero & Footer' },
  { key: 'showJaapiMedallions', label: 'Scroll-Linked Jaapi Medallions', desc: 'Rotating brass-gold Jaapi accents' },
  { key: 'showGamosaDividers', label: 'Phulam Gamosa Dividers', desc: 'Woven crimson-and-muga chapter borders' },
  { key: 'showHeroMarquee', label: 'Hero Assamese Ticker', desc: 'Subtle horizontal heritage marquee' },
  { key: 'showCountdown', label: 'Bohag Bihu Countdown', desc: 'Live day/hour/minute countdown in Hero' },
  { key: 'enableUpiDonations', label: 'UPI Donation Modal', desc: 'Enable Support / Donate buttons & QR code' },
  { key: 'enableThemeToggle', label: 'Public Light/Dark Toggle', desc: 'Allow visitors to switch light and dark themes' },
  { key: 'enableLanguageToggle', label: 'Bilingual EN / অসমীয়া Switch', desc: 'Allow visitors to toggle English and Assamese' },
];

export function SettingsTab({ onToast }: SettingsTabProps) {
  const {
    workingDraft: siteForm,
    setWorkingDraft: setSiteForm,
    saveDraftSite,
    saving,
  } = useCms();
  const [logoPickerOpen, setLogoPickerOpen] = useState(false);
  const [amountsInput, setAmountsInput] = useState(siteForm.donation.suggestedAmounts.join(', '));

  useEffect(() => {
    setAmountsInput(siteForm.donation.suggestedAmounts.join(', '));
  }, [siteForm.donation.suggestedAmounts]);

  const updateColor = (mode: 'light' | 'dark', key: keyof ThemeColorsConfig, value: string) => {
    setSiteForm((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        [mode]: {
          ...prev.appearance[mode],
          [key]: value,
        },
      },
    }));
  };

  const resetColors = () => {
    const def = getDefaultSiteState().appearance;
    setSiteForm((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        light: def.light,
        dark: def.dark,
        fontPreset: def.fontPreset,
      },
    }));
    onToast('Restored official Muga Paper, Crimson & Gold palette.');
  };

  const handleSave = async () => {
    const parsedAmounts = amountsInput
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    const nextSite: SiteStateData = {
      ...siteForm,
      donation: {
        ...siteForm.donation,
        suggestedAmounts: parsedAmounts.length > 0 ? parsedAmounts : [101, 251, 501, 1001],
      },
    };
    try {
      await saveDraftSite(nextSite, 'Updated appearance, branding, donations, and feature flags', 'settings');
      onToast('Website settings saved to Draft.');
    } catch (err) {
      onToast(err instanceof Error ? `Save failed: ${err.message}` : 'Failed to save settings.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Website Appearance & Settings</h2>
          <p className="text-xs text-[var(--adm-muted)]">
            Customize colors, typography presets, official crest logo, UPI donation configuration, and feature toggles.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-4 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" /> Save Settings to Draft
        </button>
      </div>

      {/* Logo & Typography */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
        <h3 className="text-sm font-semibold">Branding & Typography</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div className="md:col-span-2 space-y-1.5">
            <span className="text-xs text-[var(--adm-muted)]">Official Emblem / Logo Image</span>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 shrink-0 rounded-lg border border-[var(--adm-border)] bg-[#140d0b] p-1.5 flex items-center justify-center overflow-hidden">
                {siteForm.logoUrl ? (
                  <img src={siteForm.logoUrl} alt="Logo" className="h-full w-full object-contain" />
                ) : null}
              </div>
              <input
                type="text"
                value={siteForm.logoUrl}
                onChange={(e) => setSiteForm({ ...siteForm, logoUrl: e.target.value })}
                className="flex-1 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => setLogoPickerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5" /> Replace
              </button>
            </div>
          </div>

          <label className="space-y-1.5 text-xs">
            <span className="text-[var(--adm-muted)]">Typography Pairing</span>
            <select
              value={siteForm.appearance.fontPreset}
              onChange={(e) =>
                setSiteForm({
                  ...siteForm,
                  appearance: {
                    ...siteForm.appearance,
                    fontPreset: e.target.value as SiteStateData['appearance']['fontPreset'],
                  },
                })
              }
              className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
            >
              <option value="heritage">Heritage Editorial (Cormorant + Hanken)</option>
              <option value="classic">Classic Literary (Georgia + System Sans)</option>
              <option value="modern">Modern Cultural (Plus Jakarta + Hanken)</option>
            </select>
          </label>
        </div>
      </section>

      {/* Color Palettes */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Theme Color Tokens</h3>
            <p className="text-xs text-[var(--adm-muted)]">
              Applied live to public site CSS variables in both Light and Dark mode.
            </p>
          </div>
          <button
            type="button"
            onClick={resetColors}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Heritage Defaults
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {(['light', 'dark'] as const).map((mode) => (
            <div key={mode} className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-4 space-y-3">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--adm-muted)]">
                {mode} Theme Palette
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {COLOR_LABELS.map(({ key, label }) => (
                  <label key={key} className="space-y-1 text-xs">
                    <span className="block text-[11px] text-[var(--adm-muted)]">{label}</span>
                    <div className="flex items-center gap-2 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface)] px-2 py-1">
                      <input
                        type="color"
                        value={siteForm.appearance[mode][key]}
                        onChange={(e) => updateColor(mode, key, e.target.value)}
                        className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                      />
                      <span className="font-mono text-[11px] uppercase">
                        {siteForm.appearance[mode][key]}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Feature Flags */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-3">
        <h3 className="text-sm font-semibold">Feature Controls</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {FEATURE_LABELS.map((f) => (
            <label
              key={f.key}
              className="flex items-start justify-between gap-3 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-3.5 cursor-pointer"
            >
              <div>
                <p className="text-xs font-semibold">{f.label}</p>
                <p className="mt-0.5 text-[11px] text-[var(--adm-muted)]">{f.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={siteForm.appearance.features[f.key]}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    appearance: {
                      ...siteForm.appearance,
                      features: {
                        ...siteForm.appearance.features,
                        [f.key]: e.target.checked,
                      },
                    },
                  })
                }
                className="mt-0.5 h-4 w-4 accent-[var(--adm-accent)]"
              />
            </label>
          ))}
        </div>
      </section>

      {/* UPI Donation Settings */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
        <h3 className="text-sm font-semibold">Community Support & UPI Donation Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <label className="space-y-1 text-xs">
            <span className="text-[var(--adm-muted)]">Official UPI ID</span>
            <input
              type="text"
              value={siteForm.donation.upiId}
              onChange={(e) =>
                setSiteForm({ ...siteForm, donation: { ...siteForm.donation, upiId: e.target.value } })
              }
              className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 font-mono text-xs"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-[var(--adm-muted)]">Payee Name</span>
            <input
              type="text"
              value={siteForm.donation.payeeName}
              onChange={(e) =>
                setSiteForm({ ...siteForm, donation: { ...siteForm.donation, payeeName: e.target.value } })
              }
              className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-[var(--adm-muted)]">Suggested Amounts (INR, comma-separated)</span>
            <input
              type="text"
              value={amountsInput}
              onChange={(e) => setAmountsInput(e.target.value)}
              className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 font-mono text-xs"
            />
          </label>
        </div>
      </section>

      {/* Vercel & Firebase Deployment Guide */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-3">
        <VercelFirebaseGuide onToast={onToast} />
      </section>

      <MediaPickerModal
        open={logoPickerOpen}
        defaultCategory="general"
        onClose={() => setLogoPickerOpen(false)}
        onSelect={(url) => setSiteForm((prev) => ({ ...prev, logoUrl: url }))}
      />
    </div>
  );
}
