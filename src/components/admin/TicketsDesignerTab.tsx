import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Mail,
  Palette,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  Webhook,
  Zap,
} from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import {
  CmsTicketTierRecord,
  ContentStatus,
  TicketAutomationConfig,
  TicketDesignConfig,
  TicketWebhookProvider,
  getDefaultTicketingConfig,
  makeSafeId,
} from '../../types/cms';
import { DigitalTicketPass } from '../DigitalTicketPass';
import {
  TicketRenderData,
  computeTicketHash,
  downloadTicketPng,
  printTicketAsPdf,
  triggerAutomatedTicketDelivery,
} from '../../utils/ticketUtils';
import { MediaPickerModal } from './MediaPickerModal';
import { ConfirmDialog } from './ConfirmDialog';

interface TicketsDesignerTabProps {
  onToast: (msg: string) => void;
}

const DESIGN_PRESETS: {
  name: string;
  bgFrom: string;
  bgTo: string;
  accentColor: string;
  badgeColor: string;
  textColor: string;
}[] = [
  {
    name: 'Night Stage Crimson & Muga',
    bgFrom: '#170d0b',
    bgTo: '#2c1310',
    accentColor: '#d3a347',
    badgeColor: '#8a151e',
    textColor: '#efe5ce',
  },
  {
    name: 'Royal Assamese Gold',
    bgFrom: '#1a140a',
    bgTo: '#31230f',
    accentColor: '#e4b95b',
    badgeColor: '#9c2026',
    textColor: '#f7efd9',
  },
  {
    name: 'Obsidian Festival Night',
    bgFrom: '#0d0f14',
    bgTo: '#1b1d28',
    accentColor: '#d3a347',
    badgeColor: '#b91c1c',
    textColor: '#f3f4f6',
  },
];

export function TicketsDesignerTab({ onToast }: TicketsDesignerTabProps) {
  const {
    workingDraft,
    setWorkingDraft,
    allArtists,
    allTicketTiers,
    publishedTicketTiers,
    canPublish,
    saving,
    saveDraftSite,
    publishDraftSite,
    saveTicketTier,
    deleteTicketTier,
    reorderTicketTiers,
    seedDefaultTicketTiers,
  } = useCms();

  const [subTab, setSubTab] = useState<'designer' | 'tiers' | 'section'>('designer');
  const [mediaTarget, setMediaTarget] = useState<'singer' | 'logo' | null>(null);
  const [previewTierId, setPreviewTierId] = useState<string>('');
  const [previewStatus, setPreviewStatus] = useState<'approved' | 'checked_in'>('approved');
  const [exportingSample, setExportingSample] = useState(false);
  const [testingDelivery, setTestingDelivery] = useState(false);
  const [testDeliveryFeedback, setTestDeliveryFeedback] = useState<string | null>(null);

  // Tier Editor Modal State
  const [editingTier, setEditingTier] = useState<CmsTicketTierRecord | null>(null);
  const [perksInput, setPerksInput] = useState('');
  const [tierToDelete, setTierToDelete] = useState<CmsTicketTierRecord | null>(null);
  const [savingTier, setSavingTier] = useState(false);

  const ticketing = workingDraft.ticketing || getDefaultTicketingConfig();
  const design = ticketing.design;
  const automation = ticketing.automation || getDefaultTicketingConfig().automation;

  const updateTicketing = (patch: Partial<typeof ticketing>) => {
    setWorkingDraft((prev) => {
      const current = prev.ticketing || getDefaultTicketingConfig();
      return {
        ...prev,
        ticketing: {
          ...current,
          ...patch,
        },
      };
    });
  };

  const updateAutomation = (patch: Partial<TicketAutomationConfig>) => {
    setWorkingDraft((prev) => {
      const current = prev.ticketing || getDefaultTicketingConfig();
      const currentAuto = current.automation || getDefaultTicketingConfig().automation;
      return {
        ...prev,
        ticketing: {
          ...current,
          automation: {
            ...currentAuto,
            ...patch,
          },
        },
      };
    });
  };

  const updateDesign = (patch: Partial<TicketDesignConfig>) => {
    setWorkingDraft((prev) => {
      const current = prev.ticketing || getDefaultTicketingConfig();
      return {
        ...prev,
        ticketing: {
          ...current,
          design: {
            ...current.design,
            ...patch,
          },
        },
      };
    });
  };

  const tiersForPreview = allTicketTiers.length > 0 ? allTicketTiers : publishedTicketTiers;
  const activePreviewTier = useMemo(
    () => tiersForPreview.find((t) => t.id === previewTierId) || tiersForPreview[1] || tiersForPreview[0],
    [tiersForPreview, previewTierId]
  );

  const sampleTicket: TicketRenderData = useMemo(() => {
    const sampleId = `${(ticketing.ticketPrefix || 'MARBS-2027').toUpperCase()}-7K4M`;
    const tierId = activePreviewTier?.id || 'tier-vip-front-row';
    return {
      ticketId: sampleId,
      verificationHash: computeTicketHash(sampleId, '9864012345', tierId),
      fullName: 'Ananya Borah',
      phone: '9864012345',
      tierName: activePreviewTier?.name.en || 'VIP Front Row',
      entryZone: activePreviewTier?.entryZone || 'Gate A · VIP Front Row',
      eventNight: activePreviewTier?.eventNight.en || design.eventDate,
      quantity: 2,
      totalAmount: (activePreviewTier?.price ?? 499) * 2,
      status: previewStatus,
    };
  }, [ticketing.ticketPrefix, activePreviewTier, design.eventDate, previewStatus]);

  const handleSaveDraft = async () => {
    try {
      await saveDraftSite(workingDraft, 'Updated ticket pass design & booking settings', 'tickets');
      onToast('Ticket design draft saved.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save draft.');
    }
  };

  const handlePublishNow = async () => {
    try {
      const res = await publishDraftSite('Published ticket pass design & booking tiers', workingDraft);
      onToast(`Published ticket design & tiers live (v${res.version})!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to publish.');
    }
  };

  const handleDownloadSamplePng = async () => {
    setExportingSample(true);
    try {
      await downloadTicketPng(sampleTicket, design);
      onToast('Downloaded 2x sample e-ticket PNG.');
    } catch {
      onToast('Could not generate sample PNG.');
    } finally {
      setExportingSample(false);
    }
  };

  const handlePrintSamplePdf = async () => {
    setExportingSample(true);
    try {
      await printTicketAsPdf(sampleTicket, design);
    } catch {
      onToast('Could not prepare sample PDF.');
    } finally {
      setExportingSample(false);
    }
  };

  const openNewTierEditor = () => {
    const nextOrder = allTicketTiers.length;
    setEditingTier({
      id: makeSafeId('tier'),
      name: { en: '', as: '' },
      description: { en: '', as: '' },
      price: 0,
      entryZone: 'Gate B · Open Lawn',
      eventNight: { en: design.eventDate, as: design.eventDate },
      perks: [],
      capacity: 250,
      bookedCount: 0,
      badgeColor: '#8a151e',
      featured: false,
      status: canPublish ? 'published' : 'draft',
      visible: true,
      order: nextOrder,
    });
    setPerksInput('Verified QR digital pass on WhatsApp\nAccess to Main Cultural Stage');
  };

  const openEditTierEditor = (tier: CmsTicketTierRecord) => {
    setEditingTier({
      ...tier,
      name: { ...tier.name },
      description: { ...tier.description },
      eventNight: { ...tier.eventNight },
      perks: [...(tier.perks || [])],
    });
    setPerksInput((tier.perks || []).join('\n'));
  };

  const handleSaveTierForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTier) return;
    if (!editingTier.name.en.trim()) {
      onToast('Please enter a tier name in English.');
      return;
    }
    setSavingTier(true);
    try {
      const perks = perksInput
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      await saveTicketTier({
        ...editingTier,
        perks,
      });
      setEditingTier(null);
      onToast(`Saved ticket tier "${editingTier.name.en}".`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save ticket tier.');
    } finally {
      setSavingTier(false);
    }
  };

  const moveTier = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= allTicketTiers.length) return;
    const next = [...allTicketTiers];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    await reorderTicketTiers(next);
    onToast('Reordered ticket tiers.');
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Tickets & Live Pass Designer</h1>
          <p className="text-xs text-[var(--adm-muted)] mt-0.5">
            Customize your digital e-ticket pass with real-time preview and manage public ticket tiers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveDraft()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" /> Save Draft
          </button>
          {canPublish && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handlePublishNow()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> Publish Live
            </button>
          )}
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--adm-border)] pb-3">
        <div className="inline-flex items-center rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-1 gap-1">
          {(
            [
              { id: 'designer', label: 'Live Pass Designer', icon: Palette },
              { id: 'tiers', label: `Ticket Tiers (${allTicketTiers.length})`, icon: Ticket },
              { id: 'section', label: 'Delivery & Section Settings', icon: Sparkles },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--adm-accent)] text-[var(--adm-accent-fg)]'
                    : 'text-[var(--adm-muted)] hover:text-[var(--adm-ink)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Auto-Issue Mode Toggle */}
          <label className="inline-flex items-center gap-2 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={ticketing.autoIssueEnabled !== false}
              onChange={(e) => updateTicketing({ autoIssueEnabled: e.target.checked })}
              className="h-4 w-4 accent-emerald-600 cursor-pointer"
            />
            <span className="font-medium">
              Issuance:{' '}
              <strong
                className={
                  ticketing.autoIssueEnabled !== false
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }
              >
                {ticketing.autoIssueEnabled !== false ? 'AUTO-ISSUE' : 'ADMIN APPROVAL'}
              </strong>
            </span>
          </label>

          {/* Quick Booking Open/Closed Status Pill */}
          <label className="inline-flex items-center gap-2 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={ticketing.bookingOpen}
              onChange={(e) => updateTicketing({ bookingOpen: e.target.checked })}
              className="h-4 w-4 accent-emerald-600 cursor-pointer"
            />
            <span className="font-medium">
              Booking:{' '}
              <strong className={ticketing.bookingOpen ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'}>
                {ticketing.bookingOpen ? 'OPEN' : 'PAUSED'}
              </strong>
            </span>
          </label>
        </div>
      </div>

      {/* SUB-TAB 1: SPLIT-SCREEN LIVE PASS DESIGNER */}
      {subTab === 'designer' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Column: Real-Time Controls */}
          <div className="xl:col-span-7 space-y-5">
            {/* Singer Photo & Logo Card */}
            <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Featured Artist Photo & Crest Logo</h2>
                <button
                  type="button"
                  onClick={() => {
                    const def = getDefaultTicketingConfig().design;
                    updateDesign(def);
                    onToast('Reset ticket design to heritage defaults.');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--adm-muted)] hover:text-[var(--adm-ink)] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset Defaults
                </button>
              </div>

              {/* Singer Photo Picker & Position Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-[110px_1fr] gap-4 items-start">
                <div className="aspect-[16/10] sm:aspect-square rounded-lg border border-[var(--adm-border)] bg-black/20 overflow-hidden">
                  {design.singerPhotoUrl ? (
                    <img
                      src={design.singerPhotoUrl}
                      alt="Featured singer"
                      className={`w-full h-full ${design.singerPhotoFit === 'contain' ? 'object-contain' : 'object-cover'}`}
                      style={{ objectPosition: `${design.singerPhotoPosX}% ${design.singerPhotoPosY}%` }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] text-[var(--adm-muted)]">
                      No Photo
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMediaTarget('singer')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3 py-1.5 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" /> Upload / Crop Singer Photo
                    </button>

                    {allArtists.filter((a) => a.image).length > 0 && (
                      <select
                        value=""
                        onChange={(e) => {
                          const artist = allArtists.find((a) => a.id === e.target.value);
                          if (artist) {
                            updateDesign({
                              singerPhotoUrl: artist.image,
                              featuredArtistName: artist.name.en,
                            });
                          }
                        }}
                        className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1.5 text-xs outline-none"
                      >
                        <option value="">Quick-pick hosted artist…</option>
                        {allArtists
                          .filter((a) => a.image)
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name.en}
                            </option>
                          ))}
                      </select>
                    )}
                  </div>

                  {/* Image Fit & Focal Position Sliders */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[var(--adm-muted)] mb-1">
                        Photo Fit
                      </label>
                      <div className="flex rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-0.5">
                        {(['cover', 'contain'] as const).map((fit) => (
                          <button
                            key={fit}
                            type="button"
                            onClick={() => updateDesign({ singerPhotoFit: fit })}
                            className={`flex-1 rounded-md py-1 text-[11px] font-medium capitalize cursor-pointer ${
                              design.singerPhotoFit === fit
                                ? 'bg-[var(--adm-accent)] text-[var(--adm-accent-fg)]'
                                : 'text-[var(--adm-muted)]'
                            }`}
                          >
                            {fit}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[var(--adm-muted)] mb-1 tabular-nums">
                        Focus X ({design.singerPhotoPosX}%)
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={design.singerPhotoPosX}
                        onChange={(e) => updateDesign({ singerPhotoPosX: Number(e.target.value) })}
                        className="w-full accent-[var(--adm-ink)] cursor-pointer"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[var(--adm-muted)] mb-1 tabular-nums">
                        Focus Y ({design.singerPhotoPosY}%)
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={design.singerPhotoPosY}
                        onChange={(e) => updateDesign({ singerPhotoPosY: Number(e.target.value) })}
                        className="w-full accent-[var(--adm-ink)] cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Sanmilani Logo Swap */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--adm-border)] pt-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] flex items-center justify-center p-1">
                    {design.logoUrl && (
                      <img src={design.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-medium">Sanmilani Official Crest Logo</p>
                    <p className="text-[11px] text-[var(--adm-muted)]">Appears in the top-left pass header</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMediaTarget('logo')}
                  className="rounded-lg border border-[var(--adm-border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                >
                  Swap Logo
                </button>
              </div>
            </div>

            {/* Event & Pass Copy Controls */}
            <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
              <h2 className="text-sm font-semibold">Event Title, Schedule & Pass Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Event Title
                  </label>
                  <input
                    type="text"
                    value={design.eventTitle}
                    onChange={(e) => updateDesign({ eventTitle: e.target.value })}
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Header Subtitle
                  </label>
                  <input
                    type="text"
                    value={design.eventSubtitle}
                    onChange={(e) => updateDesign({ eventSubtitle: e.target.value })}
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Ticket ID Prefix
                  </label>
                  <input
                    type="text"
                    value={ticketing.ticketPrefix}
                    onChange={(e) =>
                      updateTicketing({ ticketPrefix: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 16) })
                    }
                    placeholder="MARBS-2027"
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs font-mono outline-none focus:border-[var(--adm-ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Featured Artist / Singer Name
                  </label>
                  <input
                    type="text"
                    value={design.featuredArtistName}
                    onChange={(e) => updateDesign({ featuredArtistName: e.target.value })}
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Featured Artist Night Kicker
                  </label>
                  <input
                    type="text"
                    value={design.featuredArtistNight}
                    onChange={(e) => updateDesign({ featuredArtistNight: e.target.value })}
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Event Date
                  </label>
                  <input
                    type="text"
                    value={design.eventDate}
                    onChange={(e) => updateDesign({ eventDate: e.target.value })}
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Gate Opening Time
                  </label>
                  <input
                    type="text"
                    value={design.gateTime}
                    onChange={(e) => updateDesign({ gateTime: e.target.value })}
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Venue Address
                  </label>
                  <input
                    type="text"
                    value={design.venue}
                    onChange={(e) => updateDesign({ venue: e.target.value })}
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Footer Note & Gate Entry Rules
                  </label>
                  <textarea
                    rows={2}
                    value={design.footerNote}
                    onChange={(e) => updateDesign({ footerNote: e.target.value })}
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--adm-ink)]"
                  />
                </div>
              </div>
            </div>

            {/* Card Theme Colors & Visibility Toggles */}
            <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">Card Theme Colors & Elements</h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  {DESIGN_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() =>
                        updateDesign({
                          bgFrom: preset.bgFrom,
                          bgTo: preset.bgTo,
                          accentColor: preset.accentColor,
                          badgeColor: preset.badgeColor,
                          textColor: preset.textColor,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2 py-1 text-[10px] font-medium hover:border-[var(--adm-ink)] cursor-pointer"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: preset.badgeColor }}
                      />
                      {preset.name.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {(
                  [
                    { key: 'bgFrom', label: 'Bg Start' },
                    { key: 'bgTo', label: 'Bg End' },
                    { key: 'accentColor', label: 'Accent Gold' },
                    { key: 'badgeColor', label: 'Tier Badge' },
                    { key: 'textColor', label: 'Text Color' },
                  ] as const
                ).map((c) => (
                  <label
                    key={c.key}
                    className="flex flex-col gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-2.5 cursor-pointer"
                  >
                    <span className="text-[10px] font-mono uppercase text-[var(--adm-muted)]">
                      {c.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={design[c.key]}
                        onChange={(e) => updateDesign({ [c.key]: e.target.value })}
                        className="h-6 w-8 rounded border-0 bg-transparent cursor-pointer"
                      />
                      <span className="font-mono text-[10px] uppercase">{design[c.key]}</span>
                    </div>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-[var(--adm-border)]">
                {(
                  [
                    { key: 'showSingerPhoto', label: 'Singer Photo' },
                    { key: 'showLogo', label: 'Sanmilani Logo' },
                    { key: 'showBarcode', label: 'Visual Barcode' },
                    { key: 'showPrice', label: 'Price Badge' },
                  ] as const
                ).map((toggle) => (
                  <label
                    key={toggle.key}
                    className="flex items-center gap-2 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs font-medium cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={design[toggle.key]}
                      onChange={(e) => updateDesign({ [toggle.key]: e.target.checked })}
                      className="h-3.5 w-3.5 accent-[var(--adm-ink)]"
                    />
                    <span>{toggle.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Interactive Real-Time Ticket Preview */}
          <div className="xl:col-span-5 xl:sticky xl:top-20 space-y-4">
            <div className="rounded-2xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-semibold">
                    Live Interactive Preview
                  </span>
                  <p className="text-[11px] text-[var(--adm-muted)]">
                    Updates instantaneously as you edit
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <select
                    value={activePreviewTier?.id || ''}
                    onChange={(e) => setPreviewTierId(e.target.value)}
                    className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2 py-1 text-[11px] outline-none"
                  >
                    {tiersForPreview.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name.en}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      setPreviewStatus((s) => (s === 'approved' ? 'checked_in' : 'approved'))
                    }
                    className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2 py-1 text-[10px] font-mono uppercase cursor-pointer"
                    title="Toggle VALID PASS vs CHECKED IN stamp"
                  >
                    {previewStatus === 'checked_in' ? 'Checked In' : 'Valid Pass'}
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-[#0c0706] p-4 sm:p-5 flex justify-center">
                <DigitalTicketPass ticket={sampleTicket} design={design} />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={exportingSample}
                  onClick={() => void handleDownloadSamplePng()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" /> Download Sample PNG
                </button>
                <button
                  type="button"
                  disabled={exportingSample}
                  onClick={() => void handlePrintSamplePdf()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--adm-border)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer disabled:opacity-50"
                >
                  <Printer className="w-3.5 h-3.5" /> Export Sample PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: TICKET TIERS & INVENTORY MANAGER */}
      {subTab === 'tiers' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Manage Event Pass Tiers & Capacity</h2>
              <p className="text-xs text-[var(--adm-muted)]">
                Configure Free Entry or Paid tiers, seat limits, entry zones, and perks shown on the public booking page.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {allTicketTiers.length === 0 && canPublish && (
                <button
                  type="button"
                  onClick={async () => {
                    await seedDefaultTicketTiers();
                    onToast('Loaded 3 default pass tiers into Firestore.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                >
                  Load Default Tiers
                </button>
              )}
              <button
                type="button"
                onClick={openNewTierEditor}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Ticket Tier
              </button>
            </div>
          </div>

          {allTicketTiers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--adm-border)] bg-[var(--adm-surface)] p-10 text-center space-y-3">
              <p className="text-sm font-medium">No custom ticket tiers saved in Firestore yet.</p>
              <p className="text-xs text-[var(--adm-muted)] max-w-md mx-auto">
                The public website currently displays the built-in General Entry, VIP Front Row, and Family Pass defaults. Load them into Firestore to customize pricing, capacity, and live booked counts.
              </p>
              {canPublish && (
                <button
                  type="button"
                  onClick={async () => {
                    await seedDefaultTicketTiers();
                    onToast('Seeded default ticket tiers into Firestore!');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-4 py-2 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer"
                >
                  Initialize Default Tiers in Database
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {allTicketTiers.map((tier, idx) => {
                const remaining = Math.max(0, tier.capacity - tier.bookedCount);
                return (
                  <div
                    key={tier.id}
                    className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <span
                        className="w-3 h-12 rounded-full shrink-0 mt-0.5"
                        style={{ backgroundColor: tier.badgeColor || '#8a151e' }}
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold">{tier.name.en}</h3>
                          <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {tier.price > 0 ? `₹${tier.price.toLocaleString('en-IN')}` : 'FREE ENTRY'}
                          </span>
                          {tier.featured && (
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-700 dark:text-amber-300">
                              FEATURED
                            </span>
                          )}
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                              tier.status === 'published'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {tier.status}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--adm-muted)] line-clamp-1">
                          {tier.entryZone} · {tier.eventNight.en} · {tier.perks.length} perks
                        </p>
                        <p className="font-mono text-[11px] tabular-nums text-[var(--adm-muted)]">
                          Booked: <strong className="text-[var(--adm-ink)]">{tier.bookedCount}</strong> /{' '}
                          {tier.capacity} ({remaining} remaining)
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => void moveTier(idx, -1)}
                        className="rounded-lg border border-[var(--adm-border)] p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] disabled:opacity-30 cursor-pointer"
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === allTicketTiers.length - 1}
                        onClick={() => void moveTier(idx, 1)}
                        className="rounded-lg border border-[var(--adm-border)] p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] disabled:opacity-30 cursor-pointer"
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void saveTicketTier({ ...tier, visible: !tier.visible }).then(() =>
                            onToast(tier.visible ? 'Tier hidden from public.' : 'Tier set visible.')
                          )
                        }
                        className="rounded-lg border border-[var(--adm-border)] p-1.5 text-[var(--adm-muted)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
                        title={tier.visible ? 'Hide tier' : 'Show tier'}
                      >
                        {tier.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditTierEditor(tier)}
                        className="rounded-lg border border-[var(--adm-border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                      >
                        Edit
                      </button>
                      {canPublish && (
                        <button
                          type="button"
                          onClick={() => setTierToDelete(tier)}
                          className="rounded-lg border border-red-500/25 p-1.5 text-red-600 hover:bg-red-500/10 cursor-pointer"
                          title="Delete tier"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: DELIVERY AUTOMATION & PUBLIC SECTION SETTINGS */}
      {subTab === 'section' && (
        <div className="space-y-6 max-w-4xl">
          {/* Card 1: Instant Auto-Issue vs. Admin Approval Toggle */}
          <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Zap className="w-4 h-4 text-emerald-500" />
                  Ticket Issuance Workflow
                </h2>
                <p className="text-xs text-[var(--adm-muted)] mt-0.5">
                  Choose whether attendees receive their scannable e-ticket pass immediately upon booking or wait for committee approval. Remember to click <strong>Publish Live</strong> after changing.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => updateTicketing({ autoIssueEnabled: true })}
                className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                  ticketing.autoIssueEnabled !== false
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-[var(--adm-border)] bg-[var(--adm-bg)] hover:border-[var(--adm-ink)]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-emerald-500" />
                    Auto-Issue Ticket Immediately
                  </span>
                  {ticketing.autoIssueEnabled !== false && (
                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-600 dark:text-emerald-300">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[var(--adm-muted)] mt-1.5 leading-relaxed">
                  As soon as a visitor submits the form, their official pass renders immediately on screen with a <strong>Download E-Ticket (PNG)</strong> button and a <strong>Save Link to My WhatsApp</strong> button linking to <code className="font-mono">/ticket/:id</code>.
                </p>
              </button>

              <button
                type="button"
                onClick={() => updateTicketing({ autoIssueEnabled: false })}
                className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                  ticketing.autoIssueEnabled === false
                    ? 'border-amber-500 bg-amber-500/10'
                    : 'border-[var(--adm-border)] bg-[var(--adm-bg)] hover:border-[var(--adm-ink)]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
                    Require Admin Approval First
                  </span>
                  {ticketing.autoIssueEnabled === false && (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-amber-600 dark:text-amber-300">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[var(--adm-muted)] mt-1.5 leading-relaxed">
                  Bookings arrive as <strong>Pending</strong> (ideal for verifying paid UPI UTR transfers). Clicking <strong>Approve &amp; Send Link</strong> in Ticket Bookings unlocks their pass and opens WhatsApp with their direct <code className="font-mono">/ticket/:id</code> link.
                </p>
              </button>
            </div>
          </div>

          {/* Card 2: Automated Email & WhatsApp API Webhook (/api/send-ticket) */}
          <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Webhook className="w-4 h-4 text-sky-500" />
                  Automated Email &amp; WhatsApp API Webhook (<code className="font-mono text-xs">/api/send-ticket</code>)
                </h2>
                <p className="text-xs text-[var(--adm-muted)] mt-0.5">
                  Optional server-side automation triggered whenever a ticket is auto-issued or approved. API keys stay safely in your Vercel / server environment variables—never in the browser.
                </p>
              </div>
              <button
                type="button"
                disabled={testingDelivery}
                onClick={async () => {
                  setTestingDelivery(true);
                  setTestDeliveryFeedback(null);
                  try {
                    const res = await triggerAutomatedTicketDelivery({
                      booking: {
                        id: sampleTicket.ticketId,
                        ticketId: sampleTicket.ticketId,
                        verificationHash: sampleTicket.verificationHash,
                        fullName: sampleTicket.fullName,
                        phone: sampleTicket.phone,
                        email: automation.replyToEmail || 'test@example.com',
                        village: 'Matia, Goalpara',
                        tierId: activePreviewTier?.id || 'tier-vip-front-row',
                        tierName: sampleTicket.tierName,
                        entryZone: sampleTicket.entryZone,
                        eventNight: sampleTicket.eventNight,
                        unitPrice: activePreviewTier?.price ?? 499,
                        quantity: sampleTicket.quantity,
                        totalAmount: sampleTicket.totalAmount,
                        utrReference: '',
                        status: 'approved',
                        source: 'walk_in',
                        whatsappSentAt: null,
                        whatsappSentBy: '',
                        checkedInAt: null,
                        checkedInBy: '',
                        checkedInByName: '',
                        notes: 'Test dispatch from CMS',
                        createdAt: Date.now(),
                        updatedAt: Date.now(),
                      },
                      design,
                      automation,
                      eventType: 'test',
                    });
                    const summary = [
                      res.email ? `Email: ${res.email.status}${res.email.message ? ` (${res.email.message})` : ''}` : null,
                      res.webhook ? `Webhook: ${res.webhook.status}${res.webhook.message ? ` (${res.webhook.message})` : ''}` : null,
                      res.error ? `Error: ${res.error}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ');
                    setTestDeliveryFeedback(summary || (res.ok ? 'Endpoint reachable.' : 'Delivery check returned error.'));
                    onToast(res.ok ? 'Tested /api/send-ticket endpoint.' : 'Check test response details below.');
                  } finally {
                    setTestingDelivery(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {testingDelivery ? 'Testing…' : 'Test /api/send-ticket'}
              </button>
            </div>

            {testDeliveryFeedback && (
              <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3.5 py-2 text-xs font-mono text-sky-700 dark:text-sky-300">
                {testDeliveryFeedback}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Resend Email Box */}
              <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-bg)] p-4 space-y-3">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-emerald-500" />
                    Automatic Email Confirmation (Resend)
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(automation.emailEnabled)}
                    onChange={(e) => updateAutomation({ emailEnabled: e.target.checked })}
                    className="h-4 w-4 accent-emerald-600 cursor-pointer"
                  />
                </label>
                <p className="text-[11px] text-[var(--adm-muted)] leading-relaxed">
                  Emails attendees their direct <code className="font-mono">/ticket/:ticketId</code> pass link whenever they enter an email address.
                </p>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Committee Reply-To Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={automation.replyToEmail || ''}
                    onChange={(e) => updateAutomation({ replyToEmail: e.target.value })}
                    placeholder="committee@matiabihu.org"
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs outline-none"
                  />
                </div>
                <p className="text-[10px] font-mono text-[var(--adm-muted)]">
                  Server env vars: RESEND_API_KEY, RESEND_FROM_EMAIL
                </p>
              </div>

              {/* WhatsApp API Webhook Box */}
              <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-bg)] p-4 space-y-3">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <Webhook className="w-3.5 h-3.5 text-sky-500" />
                    WhatsApp Business / Automation Webhook
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(automation.webhookEnabled)}
                    onChange={(e) => updateAutomation({ webhookEnabled: e.target.checked })}
                    className="h-4 w-4 accent-sky-600 cursor-pointer"
                  />
                </label>

                <div className="grid grid-cols-1 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                      Provider Payload Format
                    </label>
                    <select
                      value={automation.webhookProvider || 'generic'}
                      onChange={(e) =>
                        updateAutomation({ webhookProvider: e.target.value as TicketWebhookProvider })
                      }
                      className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs outline-none"
                    >
                      <option value="generic">Generic HTTPS Webhook (Make / Zapier / n8n)</option>
                      <option value="wati">Wati WhatsApp API</option>
                      <option value="interakt">Interakt WhatsApp API</option>
                      <option value="aisensy">AiSensy Campaign API</option>
                      <option value="meta_cloud">Meta WhatsApp Cloud API</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                      Webhook Endpoint URL (HTTPS only)
                    </label>
                    <input
                      type="url"
                      value={automation.webhookUrl || ''}
                      onChange={(e) => updateAutomation({ webhookUrl: e.target.value.trim() })}
                      placeholder="https://api.example.com/v1/whatsapp-webhook"
                      className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs font-mono outline-none"
                    />
                  </div>
                </div>
                <p className="text-[10px] font-mono text-[var(--adm-muted)]">
                  Server env vars: TICKET_WEBHOOK_URL, WHATSAPP_API_TOKEN, TICKET_WEBHOOK_SECRET
                </p>
              </div>
            </div>
          </div>

          {/* Card 3: Public Booking Section Copy */}
          <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-5">
            <div>
              <h2 className="text-sm font-semibold">Public Booking Section Copy &amp; Closed Notice</h2>
              <p className="text-xs text-[var(--adm-muted)] mt-0.5">
                Customize the bilingual heading, subtitle, and paused notice displayed on the homepage #tickets section.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                  Chapter Kicker (EN)
                </label>
                <input
                  type="text"
                  value={ticketing.chapterLabel.en}
                  onChange={(e) =>
                    updateTicketing({ chapterLabel: { ...ticketing.chapterLabel, en: e.target.value } })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                  Chapter Kicker (AS)
                </label>
                <input
                  type="text"
                  value={ticketing.chapterLabel.as}
                  onChange={(e) =>
                    updateTicketing({ chapterLabel: { ...ticketing.chapterLabel, as: e.target.value } })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                  Heading Prefix (EN)
                </label>
                <input
                  type="text"
                  value={ticketing.headingPrefix.en}
                  onChange={(e) =>
                    updateTicketing({ headingPrefix: { ...ticketing.headingPrefix, en: e.target.value } })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                  Heading Italic Accent (EN)
                </label>
                <input
                  type="text"
                  value={ticketing.headingItalic.en}
                  onChange={(e) =>
                    updateTicketing({ headingItalic: { ...ticketing.headingItalic, en: e.target.value } })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                  Section Subtitle (EN)
                </label>
                <textarea
                  rows={2}
                  value={ticketing.subtitle.en}
                  onChange={(e) =>
                    updateTicketing({ subtitle: { ...ticketing.subtitle, en: e.target.value } })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                  Message Shown When Booking Is Paused (EN)
                </label>
                <textarea
                  rows={2}
                  value={ticketing.closedMessage.en}
                  onChange={(e) =>
                    updateTicketing({ closedMessage: { ...ticketing.closedMessage, en: e.target.value } })
                  }
                  className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tier Editor Modal */}
      {editingTier && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveTierForm}
            className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-ink)] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[var(--adm-border)] px-5 py-3.5">
              <h3 className="text-sm font-semibold">
                {allTicketTiers.some((t) => t.id === editingTier.id) ? 'Edit Ticket Tier' : 'New Ticket Tier'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTier(null)}
                className="text-xs text-[var(--adm-muted)] hover:text-[var(--adm-ink)] cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Tier Name (English) *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingTier.name.en}
                    onChange={(e) =>
                      setEditingTier({ ...editingTier, name: { ...editingTier.name, en: e.target.value } })
                    }
                    placeholder="e.g. VIP Front Row"
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Tier Name (Assamese)
                  </label>
                  <input
                    type="text"
                    value={editingTier.name.as}
                    onChange={(e) =>
                      setEditingTier({ ...editingTier, name: { ...editingTier.name, as: e.target.value } })
                    }
                    placeholder="ভি-আই-পি সন্মুখৰ আসন"
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Price in ₹ (0 = Free Entry)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={editingTier.price}
                    onChange={(e) => setEditingTier({ ...editingTier, price: Number(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs tabular-nums outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Entry Zone / Gate
                  </label>
                  <input
                    type="text"
                    value={editingTier.entryZone}
                    onChange={(e) => setEditingTier({ ...editingTier, entryZone: e.target.value })}
                    placeholder="Gate A · VIP Front Row"
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Total Capacity (Seats)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    value={editingTier.capacity}
                    onChange={(e) => setEditingTier({ ...editingTier, capacity: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs tabular-nums outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Booked Count
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={editingTier.bookedCount}
                    onChange={(e) =>
                      setEditingTier({ ...editingTier, bookedCount: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs tabular-nums outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Event Night / Date (EN)
                  </label>
                  <input
                    type="text"
                    value={editingTier.eventNight.en}
                    onChange={(e) =>
                      setEditingTier({
                        ...editingTier,
                        eventNight: { ...editingTier.eventNight, en: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                  />
                </div>

                <div className="flex items-end gap-3">
                  <label className="flex-1">
                    <span className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">Badge Color</span>
                    <div className="flex items-center gap-2 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1.5">
                      <input
                        type="color"
                        value={editingTier.badgeColor}
                        onChange={(e) => setEditingTier({ ...editingTier, badgeColor: e.target.value })}
                        className="h-5 w-7 cursor-pointer"
                      />
                      <span className="font-mono text-[11px]">{editingTier.badgeColor}</span>
                    </div>
                  </label>
                  {canPublish && (
                    <label className="flex-1">
                      <span className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">Status</span>
                      <select
                        value={editingTier.status}
                        onChange={(e) =>
                          setEditingTier({ ...editingTier, status: e.target.value as ContentStatus })
                        }
                        className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-2 text-xs outline-none"
                      >
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                        <option value="archived">Archived</option>
                      </select>
                    </label>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Description (English)
                  </label>
                  <textarea
                    rows={2}
                    value={editingTier.description.en}
                    onChange={(e) =>
                      setEditingTier({
                        ...editingTier,
                        description: { ...editingTier.description, en: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                    Perks & Inclusions (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={perksInput}
                    onChange={(e) => setPerksInput(e.target.value)}
                    placeholder="Guaranteed front-row seating&#10;Priority QR lane at Gate A"
                    className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2 text-xs outline-none"
                  />
                </div>

                <div className="sm:col-span-2 flex flex-wrap items-center gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingTier.featured}
                      onChange={(e) => setEditingTier({ ...editingTier, featured: e.target.checked })}
                    />
                    <span>Highlight as Featured VIP Pass</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingTier.visible}
                      onChange={(e) => setEditingTier({ ...editingTier, visible: e.target.checked })}
                    />
                    <span>Visible on Public Website</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 px-5 py-3">
              <button
                type="button"
                onClick={() => setEditingTier(null)}
                className="rounded-lg border border-[var(--adm-border)] px-3.5 py-2 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingTier}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-4 py-2 text-xs font-medium text-[var(--adm-accent-fg)] cursor-pointer disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                {savingTier ? 'Saving…' : 'Save Ticket Tier'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Media Picker & Cropper Modal */}
      <MediaPickerModal
        open={mediaTarget !== null}
        defaultCategory={mediaTarget === 'singer' ? 'artists' : 'general'}
        onClose={() => setMediaTarget(null)}
        onSelect={(url) => {
          if (mediaTarget === 'singer') {
            updateDesign({ singerPhotoUrl: url });
            onToast('Updated Featured Singer photo on live ticket preview.');
          } else if (mediaTarget === 'logo') {
            updateDesign({ logoUrl: url });
            onToast('Updated Sanmilani logo on live ticket preview.');
          }
          setMediaTarget(null);
        }}
      />

      {/* Delete Tier Confirm Dialog */}
      <ConfirmDialog
        open={tierToDelete !== null}
        title="Delete Ticket Tier?"
        description={`Permanently delete "${tierToDelete?.name.en}"? Existing bookings referencing this tier will remain intact.`}
        confirmLabel="Delete Tier"
        tone="danger"
        onCancel={() => setTierToDelete(null)}
        onConfirm={async () => {
          if (!tierToDelete) return;
          await deleteTicketTier(tierToDelete);
          setTierToDelete(null);
          onToast('Ticket tier deleted.');
        }}
      />
    </div>
  );
}
