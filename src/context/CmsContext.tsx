import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_OWNER_EMAIL,
  OperationType,
  auth,
  db,
  formatFirebaseAuthError,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import { sanitizeSafeHref, sanitizeSafeMediaUrl } from '../utils/locationSanitizer';
import {
  AutomatedDeliveryResult,
  computeTicketHash,
  generateUniqueTicketId,
  isValidIndianMobile,
  maskIndianPhone,
  normalizeIndianPhone,
  parseTicketQrPayload,
  triggerAutomatedTicketDelivery,
} from '../utils/ticketUtils';
import {
  ActivityChangeDiff,
  ActivityLogRecord,
  AdminInviteRecord,
  AdminRole,
  AdminUserRecord,
  CmsArtistRecord,
  CmsCommitteeRecord,
  CmsCustomBlockRecord,
  CmsMediaRecord,
  CmsMomentRecord,
  CmsReelRecord,
  CmsTicketTierRecord,
  ContentStatus,
  SiteRevisionRecord,
  SiteStateData,
  TicketBookingRecord,
  TicketBookingStatus,
  TicketDesignConfig,
  getDefaultArtists,
  getDefaultCommittee,
  getDefaultMoments,
  getDefaultReels,
  getDefaultSiteState,
  getDefaultTicketTiers,
  getDefaultTicketingConfig,
  makeSafeId,
} from '../types/cms';

export interface PublicTicketBookingInput {
  fullName: string;
  phone: string;
  email?: string;
  village?: string;
  tier: CmsTicketTierRecord;
  quantity: number;
  utrReference?: string;
}

export interface WalkInTicketInput {
  fullName: string;
  phone: string;
  email?: string;
  village?: string;
  tier: CmsTicketTierRecord;
  quantity: number;
  utrReference?: string;
  notes?: string;
  markCheckedIn?: boolean;
}

export interface CmsContextValue {
  // Auth & RBAC
  user: User | null;
  authLoading: boolean;
  signingIn: boolean;
  staffProfile: AdminUserRecord | null;
  staffRole: AdminRole | null;
  isAuthorizedStaff: boolean;
  isGateScannerOnly: boolean;
  isSuperAdmin: boolean;
  canPublish: boolean;
  canManageUsers: boolean;
  signInWithGoogle: (loginHint?: string) => Promise<void>;
  signOutUser: () => Promise<void>;

  // Live public data
  publishedSite: SiteStateData;
  publishedArtists: CmsArtistRecord[];
  publishedReels: CmsReelRecord[];
  publishedMoments: CmsMomentRecord[];
  publishedCommittee: CmsCommitteeRecord[];
  publishedBlocks: CmsCustomBlockRecord[];
  publishedTicketTiers: CmsTicketTierRecord[];
  isDbSeeded: boolean;
  publicLoaded: boolean;
  siteResolved: boolean;

  // Admin shared draft & full collections
  draftSite: SiteStateData;
  workingDraft: SiteStateData;
  setWorkingDraft: React.Dispatch<React.SetStateAction<SiteStateData>>;
  hasUnsavedLocalEdits: boolean;
  hasUnpublishedChanges: boolean;
  pendingDraftItemsCount: number;
  draftVsLiveDiffs: ActivityChangeDiff[];
  allArtists: CmsArtistRecord[];
  allReels: CmsReelRecord[];
  allMoments: CmsMomentRecord[];
  allCommittee: CmsCommitteeRecord[];
  allBlocks: CmsCustomBlockRecord[];
  allTicketTiers: CmsTicketTierRecord[];
  ticketBookings: TicketBookingRecord[];
  mediaLibrary: CmsMediaRecord[];
  adminUsers: AdminUserRecord[];
  adminInvites: AdminInviteRecord[];
  activityLogs: ActivityLogRecord[];
  revisions: SiteRevisionRecord[];
  seeding: boolean;
  saving: boolean;

  // Seed & Publishing Actions
  seedDatabaseIfEmpty: (forceReset?: boolean) => Promise<void>;
  saveDraftSite: (next?: SiteStateData, summary?: string, moduleName?: string) => Promise<void>;
  discardDraftChanges: () => Promise<void>;
  publishDraftSite: (label?: string, overrideState?: SiteStateData) => Promise<{ publishedItems: number; version: number }>;
  restoreRevision: (revision: SiteRevisionRecord, publishImmediately?: boolean) => Promise<void>;
  deleteRevision: (revision: SiteRevisionRecord) => Promise<void>;
  deleteAllRevisions: (targets: SiteRevisionRecord[]) => Promise<void>;
  computeSnapshotDiffs: (
    before?: Partial<SiteStateData> | null,
    after?: Partial<SiteStateData> | null
  ) => ActivityChangeDiff[];

  // Content CRUD
  saveArtist: (item: CmsArtistRecord) => Promise<void>;
  deleteArtist: (item: CmsArtistRecord) => Promise<void>;
  reorderArtists: (ordered: CmsArtistRecord[]) => Promise<void>;

  saveReel: (item: CmsReelRecord) => Promise<void>;
  deleteReel: (item: CmsReelRecord) => Promise<void>;
  reorderReels: (ordered: CmsReelRecord[]) => Promise<void>;

  saveMoment: (item: CmsMomentRecord) => Promise<void>;
  deleteMoment: (item: CmsMomentRecord) => Promise<void>;
  reorderMoments: (ordered: CmsMomentRecord[]) => Promise<void>;

  saveCommitteeMember: (item: CmsCommitteeRecord) => Promise<void>;
  deleteCommitteeMember: (item: CmsCommitteeRecord) => Promise<void>;
  reorderCommittee: (ordered: CmsCommitteeRecord[]) => Promise<void>;

  saveCustomBlock: (item: CmsCustomBlockRecord) => Promise<void>;
  deleteCustomBlock: (item: CmsCustomBlockRecord) => Promise<void>;
  reorderCustomBlocks: (ordered: CmsCustomBlockRecord[]) => Promise<void>;

  // Ticketing Tiers & Bookings CRUD
  saveTicketTier: (item: CmsTicketTierRecord) => Promise<void>;
  deleteTicketTier: (item: CmsTicketTierRecord) => Promise<void>;
  reorderTicketTiers: (ordered: CmsTicketTierRecord[]) => Promise<void>;
  seedDefaultTicketTiers: () => Promise<void>;
  submitPublicTicketBooking: (input: PublicTicketBookingInput) => Promise<TicketBookingRecord>;
  issueWalkInTicket: (input: WalkInTicketInput) => Promise<TicketBookingRecord>;
  approveTicketBooking: (booking: TicketBookingRecord) => Promise<AutomatedDeliveryResult>;
  markBookingWhatsappSent: (booking: TicketBookingRecord) => Promise<void>;
  updateTicketBookingStatus: (booking: TicketBookingRecord, status: TicketBookingStatus, notes?: string) => Promise<void>;
  checkInTicketBooking: (booking: TicketBookingRecord) => Promise<void>;
  deleteTicketBooking: (booking: TicketBookingRecord) => Promise<void>;
  lookupTicketBooking: (queryText: string) => Promise<TicketBookingRecord | null>;

  // Media CRUD
  addMediaAsset: (asset: Omit<CmsMediaRecord, 'id' | 'createdAt' | 'uploadedBy'>) => Promise<CmsMediaRecord>;
  updateMediaAsset: (id: string, patch: Partial<Pick<CmsMediaRecord, 'name' | 'category' | 'url' | 'alt' | 'width' | 'height' | 'sizeBytes'>>) => Promise<void>;
  deleteMediaAsset: (asset: CmsMediaRecord) => Promise<void>;

  // Admin Users & Invites CRUD
  inviteAdminUser: (email: string, displayName: string, role: AdminRole, phone?: string) => Promise<AdminInviteRecord>;
  updateAdminUserRecord: (uid: string, patch: { displayName: string; photoUrl: string; role: AdminRole; active: boolean }) => Promise<void>;
  removeAdminUserRecord: (admin: AdminUserRecord) => Promise<void>;
  removeAdminInviteRecord: (invite: AdminInviteRecord) => Promise<void>;
}

const CmsContext = createContext<CmsContextValue | null>(null);

function tsToMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts === 'object' && ts !== null) {
    const maybe = ts as { toMillis?: () => number; seconds?: number };
    if (typeof maybe.toMillis === 'function') return maybe.toMillis();
    if (typeof maybe.seconds === 'number') return maybe.seconds * 1000;
  }
  return 0;
}

function formatDiffValue(val: unknown): string {
  if (val === undefined || val === null || val === '') return '(empty)';
  if (typeof val === 'string') {
    if (val.startsWith('data:image/')) {
      return `[Uploaded Image · ${Math.round((val.length * 3) / 4 / 1024)}KB]`;
    }
    return val.length > 140 ? `${val.slice(0, 137)}…` : val;
  }
  if (typeof val === 'boolean') return val ? 'Enabled' : 'Disabled';
  if (typeof val === 'number') return String(val);
  try {
    const str = JSON.stringify(val);
    return str.length > 140 ? `${str.slice(0, 137)}…` : str;
  } catch {
    return String(val);
  }
}

function getArrayItemTag(item: unknown, index: number): string {
  if (item && typeof item === 'object') {
    const obj = item as Record<string, unknown>;
    if (typeof obj.label === 'string' && obj.label.trim()) return obj.label.trim();
    if (obj.label && typeof obj.label === 'object' && typeof (obj.label as { en?: string }).en === 'string') {
      return (obj.label as { en: string }).en;
    }
    if (obj.question && typeof obj.question === 'object' && typeof (obj.question as { en?: string }).en === 'string') {
      const q = (obj.question as { en: string }).en;
      return q.length > 28 ? `${q.slice(0, 25)}…` : q;
    }
    if (typeof obj.key === 'string' && obj.key.trim()) return obj.key.trim();
    if (typeof obj.id === 'string' && obj.id.trim()) return obj.id.trim();
  }
  return `#${index + 1}`;
}

function computeFieldDiffs(
  beforeObj: Record<string, unknown> | null | undefined,
  afterObj: Record<string, unknown> | null | undefined,
  prefix = '',
  out: ActivityChangeDiff[] = []
): ActivityChangeDiff[] {
  if (out.length >= 40) return out;
  const skipKeys = new Set(['updatedAt', 'updatedBy', 'updatedByEmail', 'createdAt', 'uploadedBy', 'id', 'version']);

  const b = beforeObj || {};
  const a = afterObj || {};
  const keys = Array.from(new Set([...Object.keys(b), ...Object.keys(a)]));

  for (const key of keys) {
    if (out.length >= 40) break;
    if (skipKeys.has(key)) continue;

    const path = prefix ? `${prefix}.${key}` : key;
    const prevVal = b[key];
    const nextVal = a[key];

    if (prevVal === nextVal) continue;

    const prevIsPlainObj =
      prevVal !== null && typeof prevVal === 'object' && !Array.isArray(prevVal);
    const nextIsPlainObj =
      nextVal !== null && typeof nextVal === 'object' && !Array.isArray(nextVal);

    if (prevIsPlainObj && nextIsPlainObj) {
      computeFieldDiffs(
        prevVal as Record<string, unknown>,
        nextVal as Record<string, unknown>,
        path,
        out
      );
      continue;
    }

    if (Array.isArray(prevVal) || Array.isArray(nextVal)) {
      const pArr = Array.isArray(prevVal) ? prevVal : [];
      const nArr = Array.isArray(nextVal) ? nextVal : [];
      const pStr = JSON.stringify(pArr);
      const nStr = JSON.stringify(nArr);
      if (pStr !== nStr) {
        if (pArr.length !== nArr.length) {
          out.push({
            field: `${path}.count`,
            before: `${pArr.length} item${pArr.length === 1 ? '' : 's'}`,
            after: `${nArr.length} item${nArr.length === 1 ? '' : 's'}`,
          });
        }
        const maxLen = Math.min(20, Math.max(pArr.length, nArr.length));
        for (let i = 0; i < maxLen; i++) {
          if (out.length >= 40) break;
          const pItem = pArr[i];
          const nItem = nArr[i];
          if (JSON.stringify(pItem) === JSON.stringify(nItem)) continue;
          const itemTag = getArrayItemTag(nItem ?? pItem, i);
          if (
            pItem &&
            nItem &&
            typeof pItem === 'object' &&
            typeof nItem === 'object' &&
            !Array.isArray(pItem) &&
            !Array.isArray(nItem)
          ) {
            computeFieldDiffs(
              pItem as Record<string, unknown>,
              nItem as Record<string, unknown>,
              `${path}[${itemTag}]`,
              out
            );
          } else {
            out.push({
              field: `${path}[${itemTag}]`,
              before: formatDiffValue(pItem),
              after: formatDiffValue(nItem),
            });
          }
        }
      }
      continue;
    }

    const beforeStr = formatDiffValue(prevVal);
    const afterStr = formatDiffValue(nextVal);
    if (beforeStr !== afterStr) {
      out.push({ field: path, before: beforeStr, after: afterStr });
    }
  }

  return out;
}

function normalizeSectionsWithDefaults(
  rawSections: SiteStateData['sections'] | undefined,
  defSections: SiteStateData['sections']
): SiteStateData['sections'] {
  if (!Array.isArray(rawSections) || rawSections.length === 0) {
    return defSections;
  }
  const cloned = rawSections.map((s) => ({ ...s }));
  let mutated = false;

  if (!cloned.some((s) => s.key === 'tickets')) {
    const defTicketsSec = defSections.find((s) => s.key === 'tickets') || {
      id: 'sec-tickets',
      key: 'tickets' as const,
      label: 'Event Passes & Ticket Booking',
      visible: true,
      order: 5,
    };
    const momentsIdx = cloned.findIndex((s) => s.key === 'moments');
    const footerIdx = cloned.findIndex((s) => s.key === 'footer');
    if (momentsIdx >= 0) {
      cloned.splice(momentsIdx + 1, 0, { ...defTicketsSec });
    } else if (footerIdx >= 0) {
      cloned.splice(footerIdx, 0, { ...defTicketsSec });
    } else {
      cloned.push({ ...defTicketsSec });
    }
    mutated = true;
  }

  if (!cloned.some((s) => s.key === 'faq')) {
    const defFaqSec = defSections.find((s) => s.key === 'faq') || {
      id: 'sec-faq',
      key: 'faq' as const,
      label: 'Frequently Asked Questions (FAQ)',
      visible: true,
      order: 8,
    };
    const footerIdx = cloned.findIndex((s) => s.key === 'footer');
    if (footerIdx >= 0) {
      cloned.splice(footerIdx, 0, { ...defFaqSec });
    } else {
      cloned.push({ ...defFaqSec });
    }
    mutated = true;
  }

  return mutated ? cloned.map((s, idx) => ({ ...s, order: idx })) : cloned;
}

function normalizeNavigationWithDefaults(
  rawNav: SiteStateData['navigation'] | undefined,
  defNav: SiteStateData['navigation']
): SiteStateData['navigation'] {
  if (!Array.isArray(rawNav) || rawNav.length === 0) {
    return defNav;
  }
  const cloned = rawNav.map((n) => ({ ...n }));
  const hasTickets = cloned.some(
    (n) =>
      n.id === 'nav-tickets' ||
      (n.href || '').trim().toLowerCase() === '#tickets' ||
      (n.href || '').trim().toLowerCase() === '#passes'
  );
  if (!hasTickets) {
    const defTicketNav = defNav.find((n) => n.id === 'nav-tickets') || {
      id: 'nav-tickets',
      label: { en: 'Tickets', as: 'পাছ / টিকট' },
      href: '#tickets',
      visible: true,
    };
    const contactIdx = cloned.findIndex(
      (n) => n.id === 'nav-contact' || (n.href || '').trim().toLowerCase() === '#contact'
    );
    if (contactIdx >= 0) {
      cloned.splice(contactIdx, 0, { ...defTicketNav });
    } else {
      cloned.push({ ...defTicketNav });
    }
  }
  return cloned;
}

function mergeSiteStateWithDefaults(raw: Partial<SiteStateData> | null | undefined): SiteStateData {
  const def = getDefaultSiteState();
  if (!raw) return def;
  const defFaq = def.footer.faq!;
  const rawFaq = raw.footer?.faq;
  const mergedFaq = {
    chapterLabel: rawFaq?.chapterLabel || defFaq.chapterLabel,
    headingPrefix: rawFaq?.headingPrefix || defFaq.headingPrefix,
    headingItalic: rawFaq?.headingItalic || defFaq.headingItalic,
    items: Array.isArray(rawFaq?.items) && rawFaq.items.length > 0 ? rawFaq.items : defFaq.items,
  };

  const defTicketing = def.ticketing || getDefaultTicketingConfig();
  const rawTicketing = raw.ticketing;
  const mergedTicketing = {
    ...defTicketing,
    ...(rawTicketing || {}),
    autoIssueEnabled:
      typeof rawTicketing?.autoIssueEnabled === 'boolean'
        ? rawTicketing.autoIssueEnabled
        : defTicketing.autoIssueEnabled,
    automation: {
      ...defTicketing.automation,
      ...(rawTicketing?.automation || {}),
    },
    closedMessage: rawTicketing?.closedMessage || defTicketing.closedMessage,
    chapterLabel: rawTicketing?.chapterLabel || defTicketing.chapterLabel,
    headingPrefix: rawTicketing?.headingPrefix || defTicketing.headingPrefix,
    headingItalic: rawTicketing?.headingItalic || defTicketing.headingItalic,
    subtitle: rawTicketing?.subtitle || defTicketing.subtitle,
    design: (() => {
      const mergedDesign = {
        ...defTicketing.design,
        ...(rawTicketing?.design || {}),
      } as TicketDesignConfig & { showBarcode?: unknown };
      delete mergedDesign.showBarcode;
      return mergedDesign as TicketDesignConfig;
    })(),
  };

  const rawStoryFeatured = raw.story?.featuredImage;
  const isLegacyDefaultStoryPhoto =
    !rawStoryFeatured ||
    rawStoryFeatured === '/src/assets/images/bihu_main_stage_crowd_1796118597181.jpg' ||
    rawStoryFeatured === '/images/matia-bihu-stage.jpg';

  const rawFigCaptionEn = (raw.story?.figCaption?.en || '').trim();
  const isLegacyDefaultFigCaption =
    !rawFigCaptionEn ||
    rawFigCaptionEn === 'Fig. 01 — Open-sky Bohag evening at the Matia Anchalik main stage, Goalpara' ||
    rawFigCaptionEn === 'Fig. 01 — Open-sky Rongali Bihu evening in Matia, Goalpara, Assam';

  const rawFooterPrefixEn = (raw.footer?.headingPrefix?.en || '').trim();
  const rawFooterItalicEn = (raw.footer?.headingItalic?.en || '').trim();
  const isLegacyFooterHeading =
    !rawFooterPrefixEn ||
    (rawFooterPrefixEn.toLowerCase() === 'come' && rawFooterItalicEn.toLowerCase() === 'dance');

  return {
    version: typeof raw.version === 'number' ? raw.version : def.version,
    brand: raw.brand?.en !== undefined ? raw.brand : def.brand,
    logoUrl: typeof raw.logoUrl === 'string' && raw.logoUrl ? raw.logoUrl : def.logoUrl,
    hero: { ...def.hero, ...(raw.hero || {}) },
    story: {
      ...def.story,
      ...(raw.story || {}),
      featuredImage: isLegacyDefaultStoryPhoto ? def.story.featuredImage : rawStoryFeatured,
      figCaption: isLegacyDefaultFigCaption ? def.story.figCaption : raw.story!.figCaption,
      stats: Array.isArray(raw.story?.stats) && raw.story.stats.length > 0 ? raw.story.stats : def.story.stats,
    },
    artistsSection: { ...def.artistsSection, ...(raw.artistsSection || {}) },
    momentsSection: { ...def.momentsSection, ...(raw.momentsSection || {}) },
    committeeSection: { ...def.committeeSection, ...(raw.committeeSection || {}) },
    footer: {
      ...def.footer,
      ...(raw.footer || {}),
      headingPrefix: isLegacyFooterHeading ? def.footer.headingPrefix : raw.footer!.headingPrefix,
      headingItalic: isLegacyFooterHeading ? def.footer.headingItalic : raw.footer!.headingItalic,
      headingSuffix: isLegacyFooterHeading ? def.footer.headingSuffix : raw.footer!.headingSuffix,
      faq: mergedFaq,
    },
    appearance: {
      ...def.appearance,
      ...(raw.appearance || {}),
      light: { ...def.appearance.light, ...(raw.appearance?.light || {}) },
      dark: { ...def.appearance.dark, ...(raw.appearance?.dark || {}) },
      features: { ...def.appearance.features, ...(raw.appearance?.features || {}) },
    },
    navigation: normalizeNavigationWithDefaults(raw.navigation, def.navigation),
    sections: normalizeSectionsWithDefaults(raw.sections, def.sections),
    socialPlatforms: Array.isArray(raw.socialPlatforms) ? raw.socialPlatforms : def.socialPlatforms,
    donation: { ...def.donation, ...(raw.donation || {}) },
    announcementBar: { ...def.announcementBar, ...(raw.announcementBar || {}) },
    promoPopup: { ...def.promoPopup, ...(raw.promoPopup || {}) },
    ticketing: mergedTicketing,
    updatedAt: raw.updatedAt,
    updatedBy: raw.updatedBy,
    updatedByEmail: raw.updatedByEmail,
  };
}

function sanitizeSiteSnapshot(state: SiteStateData, stripHugeInlineImages = false): SiteStateData {
  const cleaned = JSON.parse(
    JSON.stringify({
      version: Math.max(1, Math.min(1000, Number(state.version) || 1)),
      brand: { en: (state.brand?.en || '').slice(0, 120), as: (state.brand?.as || '').slice(0, 120) },
      logoUrl: state.logoUrl || '',
      hero: state.hero,
      story: state.story,
      artistsSection: state.artistsSection,
      momentsSection: state.momentsSection,
      committeeSection: state.committeeSection,
      footer: state.footer,
      appearance: state.appearance,
      navigation: (state.navigation || []).slice(0, 16),
      sections: (state.sections || []).slice(0, 20),
      socialPlatforms: (state.socialPlatforms || []).slice(0, 16),
      donation: state.donation,
      announcementBar: state.announcementBar,
      promoPopup: state.promoPopup,
      ticketing: state.ticketing || getDefaultTicketingConfig(),
    })
  ) as SiteStateData;

  if (stripHugeInlineImages) {
    if (cleaned.logoUrl?.startsWith('data:image/') && cleaned.logoUrl.length > 150_000) {
      cleaned.logoUrl = '';
    }
    if (cleaned.hero?.backgroundImage?.startsWith('data:image/') && cleaned.hero.backgroundImage.length > 150_000) {
      cleaned.hero.backgroundImage = '';
    }
    if (cleaned.story?.featuredImage?.startsWith('data:image/') && cleaned.story.featuredImage.length > 150_000) {
      cleaned.story.featuredImage = '';
    }
    if (cleaned.promoPopup?.imageUrl?.startsWith('data:image/') && cleaned.promoPopup.imageUrl.length > 150_000) {
      cleaned.promoPopup.imageUrl = '';
    }
    if (
      cleaned.ticketing?.design?.singerPhotoUrl?.startsWith('data:image/') &&
      cleaned.ticketing.design.singerPhotoUrl.length > 150_000
    ) {
      cleaned.ticketing.design.singerPhotoUrl = '';
    }
    if (
      cleaned.ticketing?.design?.logoUrl?.startsWith('data:image/') &&
      cleaned.ticketing.design.logoUrl.length > 150_000
    ) {
      cleaned.ticketing.design.logoUrl = '';
    }
  }

  return cleaned;
}

function serializeSiteStateForWrite(state: SiteStateData, user: User) {
  // Strip all undefined values recursively so Firestore never throws Unsupported field value
  const clean = sanitizeSiteSnapshot(state, false);
  return {
    version: clean.version,
    brand: clean.brand,
    logoUrl: clean.logoUrl,
    hero: clean.hero,
    story: clean.story,
    artistsSection: clean.artistsSection,
    momentsSection: clean.momentsSection,
    committeeSection: clean.committeeSection,
    footer: clean.footer,
    appearance: clean.appearance,
    navigation: clean.navigation,
    sections: clean.sections,
    socialPlatforms: clean.socialPlatforms,
    donation: clean.donation,
    announcementBar: clean.announcementBar,
    promoPopup: clean.promoPopup,
    ticketing: clean.ticketing || getDefaultTicketingConfig(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
    updatedByEmail: (user.email || '').slice(0, 200),
  };
}

function isOfflineFirestoreError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    msg.includes('client is offline') ||
    msg.includes('unavailable') ||
    msg.includes('failed to get document because the client is offline')
  );
}

function logSnapshotError(error: unknown, op: OperationType, path: string) {
  if (isOfflineFirestoreError(error)) {
    return;
  }
  try {
    handleFirestoreError(error, op, path);
  } catch {
    // Already logged structured JSON diagnostics
  }
}

const PUBLIC_CMS_CACHE_KEY = 'marbs_public_cms_cache_v1';

interface CachedPublicSnapshot {
  site?: SiteStateData | null;
  artists?: CmsArtistRecord[] | null;
  reels?: CmsReelRecord[] | null;
  moments?: CmsMomentRecord[] | null;
  committee?: CmsCommitteeRecord[] | null;
  blocks?: CmsCustomBlockRecord[];
  ticketTiers?: CmsTicketTierRecord[] | null;
  cachedAt: number;
}

function readCachedPublicSnapshot(): CachedPublicSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PUBLIC_CMS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedPublicSnapshot;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedPublicSnapshot(partial: Partial<CachedPublicSnapshot>) {
  if (typeof window === 'undefined') return;
  try {
    const prev = readCachedPublicSnapshot() || { cachedAt: 0 };
    const next: CachedPublicSnapshot = {
      ...prev,
      ...partial,
      cachedAt: Date.now(),
    };
    const serialized = JSON.stringify(next);
    // Keep cache lean (< 2MB) so localStorage stays fast and never overflows quota
    if (serialized.length < 2_000_000) {
      window.localStorage.setItem(PUBLIC_CMS_CACHE_KEY, serialized);
    }
  } catch {
    // Ignore storage quota / private-browsing errors
  }
}

export function CmsProvider({
  children,
  isAdminRoute = false,
}: {
  children: React.ReactNode;
  isAdminRoute?: boolean;
}) {
  const defaultSite = useMemo(() => getDefaultSiteState(), []);
  const defaultArtists = useMemo(() => getDefaultArtists(), []);
  const defaultReels = useMemo(() => getDefaultReels(), []);
  const defaultMoments = useMemo(() => getDefaultMoments(), []);
  const defaultCommittee = useMemo(() => getDefaultCommittee(), []);
  const defaultTicketTiers = useMemo(() => getDefaultTicketTiers(), []);

  const initialCache = useMemo(() => readCachedPublicSnapshot(), []);

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(isAdminRoute);
  const [signingIn, setSigningIn] = useState(false);
  const [staffProfile, setStaffProfile] = useState<AdminUserRecord | null>(null);

  // Public state — hydrates synchronously from localStorage cache (instant 0ms paint)
  const [rawPublishedSite, setRawPublishedSite] = useState<SiteStateData | null>(() =>
    initialCache?.site ? mergeSiteStateWithDefaults(initialCache.site) : null
  );
  const [rawPublishedArtists, setRawPublishedArtists] = useState<CmsArtistRecord[] | null>(
    () => (Array.isArray(initialCache?.artists) ? initialCache.artists : null)
  );
  const [rawPublishedReels, setRawPublishedReels] = useState<CmsReelRecord[] | null>(
    () => (Array.isArray(initialCache?.reels) ? initialCache.reels : null)
  );
  const [rawPublishedMoments, setRawPublishedMoments] = useState<CmsMomentRecord[] | null>(
    () => (Array.isArray(initialCache?.moments) ? initialCache.moments : null)
  );
  const [rawPublishedCommittee, setRawPublishedCommittee] = useState<CmsCommitteeRecord[] | null>(
    () => (Array.isArray(initialCache?.committee) ? initialCache.committee : null)
  );
  const [rawPublishedBlocks, setRawPublishedBlocks] = useState<CmsCustomBlockRecord[]>(
    () => (Array.isArray(initialCache?.blocks) ? initialCache.blocks : [])
  );
  const [rawPublishedTicketTiers, setRawPublishedTicketTiers] = useState<
    CmsTicketTierRecord[] | null
  >(() => (Array.isArray(initialCache?.ticketTiers) ? initialCache.ticketTiers : null));
  const [publicLoaded, setPublicLoaded] = useState(true);
  const [siteResolved, setSiteResolved] = useState<boolean>(() => Boolean(initialCache?.site));
  const [serverConfirmedEmpty, setServerConfirmedEmpty] = useState(false);

  // Admin state
  const [rawDraftSite, setRawDraftSite] = useState<SiteStateData | null>(null);
  const [workingDraft, setWorkingDraft] = useState<SiteStateData>(defaultSite);
  const lastRemoteDraftHashRef = useRef<string>('');

  const [allArtists, setAllArtists] = useState<CmsArtistRecord[]>([]);
  const [allReels, setAllReels] = useState<CmsReelRecord[]>([]);
  const [allMoments, setAllMoments] = useState<CmsMomentRecord[]>([]);
  const [allCommittee, setAllCommittee] = useState<CmsCommitteeRecord[]>([]);
  const [allBlocks, setAllBlocks] = useState<CmsCustomBlockRecord[]>([]);
  const [allTicketTiers, setAllTicketTiers] = useState<CmsTicketTierRecord[]>([]);
  const [ticketBookings, setTicketBookings] = useState<TicketBookingRecord[]>([]);
  const [mediaLibrary, setMediaLibrary] = useState<CmsMediaRecord[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [adminInvites, setAdminInvites] = useState<AdminInviteRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogRecord[]>([]);
  const [revisions, setRevisions] = useState<SiteRevisionRecord[]>([]);

  const [seeding, setSeeding] = useState(false);
  const [saving, setSaving] = useState(false);
  const autoSeedTriggeredRef = useRef(false);

  useEffect(() => {
    if (!isAdminRoute) return;
    // Handle redirect callback if signInWithRedirect fallback was triggered on admin routes
    void getRedirectResult(auth).catch(() => {
      // Handled via onAuthStateChanged or explicit signInWithGoogle call
    });
  }, [isAdminRoute]);

  // Public content sync:
  // - On public routes: hydrate from cache instantly, fetch site_state/published immediately at 0ms
  //   so the live CMS hero image resolves first without flashing the built-in fallback photo,
  //   and fetch the remaining 6 collections once in parallel in the background.
  // - On admin routes: full real-time onSnapshot listeners so live diffs & publish flows stay synchronized
  useEffect(() => {
    if (!isAdminRoute) {
      let cancelled = false;

      // Offline fail-safe so a first-time offline visitor still sees the fallback hero quickly
      const heroFailSafeTimer = window.setTimeout(() => {
        if (!cancelled) setSiteResolved(true);
      }, 1500);

      // 1. Priority immediate fetch of site_state/published (hero image, copy, theme)
      void getDoc(doc(db, 'site_state', 'published'))
        .then((snap) => {
          if (cancelled) return;
          if (snap.exists()) {
            const merged = mergeSiteStateWithDefaults(snap.data() as Partial<SiteStateData>);
            setRawPublishedSite(merged);
            setServerConfirmedEmpty(false);
            writeCachedPublicSnapshot({ site: merged });
          } else if (!snap.metadata.fromCache) {
            setRawPublishedSite(null);
            setServerConfirmedEmpty(true);
          }
          setSiteResolved(true);
        })
        .catch((err) => {
          if (cancelled) return;
          logSnapshotError(err, OperationType.GET, 'site_state/published');
          setSiteResolved(true);
        });

      // 2. Parallel one-time background fetch of the remaining public collections
      const fetchCollectionsOnce = async () => {
        try {
          const [
            artistsRes,
            reelsRes,
            momentsRes,
            committeeRes,
            blocksRes,
            tiersRes,
          ] = await Promise.allSettled([
            getDocs(
              query(
                collection(db, 'cms_artists'),
                where('status', '==', 'published'),
                where('visible', '==', true),
                limit(80)
              )
            ),
            getDocs(
              query(
                collection(db, 'cms_reels'),
                where('status', '==', 'published'),
                where('visible', '==', true),
                limit(40)
              )
            ),
            getDocs(
              query(
                collection(db, 'cms_moments'),
                where('status', '==', 'published'),
                where('visible', '==', true),
                limit(60)
              )
            ),
            getDocs(
              query(
                collection(db, 'cms_committee'),
                where('status', '==', 'published'),
                where('visible', '==', true),
                limit(80)
              )
            ),
            getDocs(
              query(
                collection(db, 'cms_blocks'),
                where('status', '==', 'published'),
                where('visible', '==', true),
                limit(40)
              )
            ),
            getDocs(
              query(
                collection(db, 'cms_ticket_tiers'),
                where('status', '==', 'published'),
                where('visible', '==', true),
                limit(30)
              )
            ),
          ]);

          if (cancelled) return;

          const cachePatch: Partial<CachedPublicSnapshot> = {};

          if (artistsRes.status === 'fulfilled') {
            const list = artistsRes.value.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsArtistRecord, 'id'>) }))
              .sort((a, b) => a.order - b.order);
            setRawPublishedArtists(list);
            cachePatch.artists = list;
          }

          if (reelsRes.status === 'fulfilled') {
            const list = reelsRes.value.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsReelRecord, 'id'>) }))
              .sort((a, b) => a.order - b.order);
            setRawPublishedReels(list);
            cachePatch.reels = list;
          }

          if (momentsRes.status === 'fulfilled') {
            const list = momentsRes.value.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsMomentRecord, 'id'>) }))
              .sort((a, b) => a.order - b.order);
            setRawPublishedMoments(list);
            cachePatch.moments = list;
          }

          if (committeeRes.status === 'fulfilled') {
            const list = committeeRes.value.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsCommitteeRecord, 'id'>) }))
              .sort((a, b) => a.order - b.order);
            setRawPublishedCommittee(list);
            cachePatch.committee = list;
          }

          if (blocksRes.status === 'fulfilled') {
            const list = blocksRes.value.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsCustomBlockRecord, 'id'>) }))
              .sort((a, b) => a.order - b.order);
            setRawPublishedBlocks(list);
            cachePatch.blocks = list;
          }

          if (tiersRes.status === 'fulfilled') {
            const list = tiersRes.value.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsTicketTierRecord, 'id'>) }))
              .sort((a, b) => a.order - b.order);
            setRawPublishedTicketTiers(list);
            cachePatch.ticketTiers = list;
          }

          if (Object.keys(cachePatch).length > 0) {
            writeCachedPublicSnapshot(cachePatch);
          }
          setPublicLoaded(true);
        } catch (err) {
          logSnapshotError(err, OperationType.GET, 'public_background_refresh');
          setPublicLoaded(true);
        }
      };

      void fetchCollectionsOnce();

      return () => {
        cancelled = true;
        window.clearTimeout(heroFailSafeTimer);
      };
    }

    const unsubs: (() => void)[] = [];
    const resolvedKeys = new Set<string>();
    const requiredKeys = ['site', 'artists', 'reels', 'moments', 'committee'];

    const markResolved = (key: string) => {
      resolvedKeys.add(key);
      if (requiredKeys.every((k) => resolvedKeys.has(k))) {
        setPublicLoaded(true);
      }
    };

    const failSafeTimer = window.setTimeout(() => {
      setPublicLoaded(true);
      setSiteResolved(true);
    }, 3500);

    unsubs.push(
      onSnapshot(
        doc(db, 'site_state', 'published'),
        (snap) => {
          if (snap.exists()) {
            const merged = mergeSiteStateWithDefaults(snap.data() as Partial<SiteStateData>);
            setRawPublishedSite(merged);
            setServerConfirmedEmpty(false);
            writeCachedPublicSnapshot({ site: merged });
            setSiteResolved(true);
            markResolved('site');
          } else {
            setRawPublishedSite(null);
            if (!snap.metadata.fromCache) {
              setServerConfirmedEmpty(true);
              setSiteResolved(true);
              markResolved('site');
            }
          }
        },
        (err) => {
          logSnapshotError(err, OperationType.GET, 'site_state/published');
          setServerConfirmedEmpty(false);
          setSiteResolved(true);
          markResolved('site');
        }
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'cms_artists'), where('status', '==', 'published'), where('visible', '==', true)),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsArtistRecord, 'id'>) }))
            .sort((a, b) => a.order - b.order);
          setRawPublishedArtists(list);
          writeCachedPublicSnapshot({ artists: list });
          markResolved('artists');
        },
        (err) => {
          logSnapshotError(err, OperationType.LIST, 'cms_artists');
          markResolved('artists');
        }
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'cms_reels'), where('status', '==', 'published'), where('visible', '==', true)),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsReelRecord, 'id'>) }))
            .sort((a, b) => a.order - b.order);
          setRawPublishedReels(list);
          writeCachedPublicSnapshot({ reels: list });
          markResolved('reels');
        },
        (err) => {
          logSnapshotError(err, OperationType.LIST, 'cms_reels');
          markResolved('reels');
        }
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'cms_moments'), where('status', '==', 'published'), where('visible', '==', true)),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsMomentRecord, 'id'>) }))
            .sort((a, b) => a.order - b.order);
          setRawPublishedMoments(list);
          writeCachedPublicSnapshot({ moments: list });
          markResolved('moments');
        },
        (err) => {
          logSnapshotError(err, OperationType.LIST, 'cms_moments');
          markResolved('moments');
        }
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'cms_committee'), where('status', '==', 'published'), where('visible', '==', true)),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsCommitteeRecord, 'id'>) }))
            .sort((a, b) => a.order - b.order);
          setRawPublishedCommittee(list);
          writeCachedPublicSnapshot({ committee: list });
          markResolved('committee');
        },
        (err) => {
          logSnapshotError(err, OperationType.LIST, 'cms_committee');
          markResolved('committee');
        }
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'cms_blocks'), where('status', '==', 'published'), where('visible', '==', true)),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsCustomBlockRecord, 'id'>) }))
            .sort((a, b) => a.order - b.order);
          setRawPublishedBlocks(list);
          writeCachedPublicSnapshot({ blocks: list });
          markResolved('blocks');
        },
        (err) => {
          logSnapshotError(err, OperationType.LIST, 'cms_blocks');
          markResolved('blocks');
        }
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'cms_ticket_tiers'), where('status', '==', 'published'), where('visible', '==', true)),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsTicketTierRecord, 'id'>) }))
            .sort((a, b) => a.order - b.order);
          setRawPublishedTicketTiers(list);
          writeCachedPublicSnapshot({ ticketTiers: list });
          markResolved('ticket_tiers');
        },
        (err) => {
          logSnapshotError(err, OperationType.LIST, 'cms_ticket_tiers');
          markResolved('ticket_tiers');
        }
      )
    );

    return () => {
      window.clearTimeout(failSafeTimer);
      unsubs.forEach((u) => u());
    };
  }, [isAdminRoute]);

  // Auth listener & staff resolution (scoped strictly to admin routes so public visits stay zero-overhead)
  useEffect(() => {
    if (!isAdminRoute) {
      setAuthLoading(false);
      return;
    }
    setAuthLoading(true);
    let staffUnsub: (() => void) | null = null;

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      if (staffUnsub) {
        staffUnsub();
        staffUnsub = null;
      }

      setUser(nextUser);
      if (!nextUser || !nextUser.emailVerified || !nextUser.email) {
        setStaffProfile(null);
        setAuthLoading(false);
        return;
      }

      const emailLower = nextUser.email.toLowerCase();
      const cacheKey = `marbs_staff_cache_${nextUser.uid}`;

      // 1. Instant 0ms verification for the primary Super Admin
      if (emailLower === BOOTSTRAPPED_OWNER_EMAIL.toLowerCase()) {
        const ownerProfile: AdminUserRecord = {
          id: nextUser.uid,
          uid: nextUser.uid,
          email: emailLower,
          displayName: nextUser.displayName || 'Sanmilani Super Admin',
          photoUrl: nextUser.photoURL || '',
          role: 'super_admin',
          active: true,
        };
        setStaffProfile(ownerProfile);
        setAuthLoading(false);

        // Background sync of admins/{uid} document without blocking UI
        void (async () => {
          try {
            const adminRef = doc(db, 'admins', nextUser.uid);
            const adminSnap = await getDoc(adminRef);
            if (adminSnap.exists()) {
              const data = adminSnap.data() as Omit<AdminUserRecord, 'id'>;
              setStaffProfile({ id: adminSnap.id, ...data });
            } else {
              await setDoc(adminRef, {
                uid: nextUser.uid,
                email: emailLower,
                displayName: ownerProfile.displayName,
                photoUrl: ownerProfile.photoUrl || '',
                role: 'super_admin' as AdminRole,
                active: true,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                updatedBy: nextUser.uid,
              });
            }
          } catch {
            // Non-blocking background sync
          }
        })();
        return;
      }

      // 2. Always verify live role from Firestore (never trust stale sessionStorage cache that could show old CMS tabs)
      if (typeof window !== 'undefined') {
        try {
          window.sessionStorage.removeItem(cacheKey);
        } catch {
          // Ignore storage cleanup error
        }
      }
      setStaffProfile(null);
      setAuthLoading(true);

      const normalizeRole = (raw: unknown): AdminRole => {
        const cleaned = String(raw || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
        if (cleaned === 'super_admin' || cleaned === 'superadmin') return 'super_admin';
        if (cleaned === 'admin') return 'admin';
        if (cleaned === 'gate_scanner' || cleaned === 'gatescanner' || cleaned === 'scanner') {
          return 'gate_scanner';
        }
        return 'editor';
      };

      const adminRef = doc(db, 'admins', nextUser.uid);
      const inviteRef = doc(db, 'admin_invites', emailLower);

      try {
        const [adminSnap, inviteSnap] = await Promise.all([
          Promise.race([
            getDoc(adminRef),
            new Promise<never>((_, reject) =>
              window.setTimeout(() => reject(new Error('Admin lookup timed out')), 5000)
            ),
          ]),
          getDoc(inviteRef).catch(() => null),
        ]);

        const activeInviteData =
          inviteSnap && inviteSnap.exists() && inviteSnap.data()?.active === true
            ? (inviteSnap.data() as Omit<AdminInviteRecord, 'id'>)
            : null;
        const inviteRole = activeInviteData ? normalizeRole(activeInviteData.role) : null;

        if (adminSnap.exists()) {
          const data = adminSnap.data() as Omit<AdminUserRecord, 'id'>;
          let resolvedRole = normalizeRole(data.role);

          // If Super Admin re-invited this existing email as Gate Scanner after admins/{uid} was last updated,
          // immediately enforce gate_scanner and downgrade admins/{uid} in Firestore so rules & UI stay locked.
          if (
            activeInviteData &&
            inviteRole === 'gate_scanner' &&
            resolvedRole !== 'gate_scanner' &&
            tsToMillis(activeInviteData.createdAt) >= tsToMillis(data.updatedAt)
          ) {
            resolvedRole = 'gate_scanner';
            try {
              await updateDoc(adminRef, {
                role: 'gate_scanner',
                updatedAt: serverTimestamp(),
                updatedBy: nextUser.uid,
              });
            } catch {
              // UI still enforces gate_scanner strictly even if rule sync is deferred
            }
          }

          const resolved: AdminUserRecord = {
            id: adminSnap.id,
            ...data,
            role: resolvedRole,
          };
          setStaffProfile(resolved);
        } else if (activeInviteData && inviteRole) {
          const resolved: AdminUserRecord = {
            id: nextUser.uid,
            uid: nextUser.uid,
            email: emailLower,
            displayName: (nextUser.displayName || activeInviteData.displayName || emailLower.split('@')[0]).slice(0, 120),
            photoUrl: (nextUser.photoURL || '').slice(0, 500),
            role: inviteRole,
            active: true,
          };
          // Await admins/{uid} write BEFORE enabling staff state so Firestore rules recognize the new role immediately
          try {
            await setDoc(adminRef, {
              uid: resolved.uid,
              email: resolved.email,
              displayName: resolved.displayName,
              photoUrl: resolved.photoUrl || '',
              role: resolved.role,
              active: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
              updatedBy: nextUser.uid,
            });
          } catch (createErr) {
            logSnapshotError(createErr, OperationType.CREATE, `admins/${nextUser.uid}`);
          }
          setStaffProfile(resolved);
        } else {
          setStaffProfile(null);
        }
      } catch (err) {
        logSnapshotError(err, OperationType.GET, `admins/${nextUser.uid}`);
        setStaffProfile(null);
      } finally {
        setAuthLoading(false);
      }

      // 3. Real-time listener on admins/{uid} so role changes or suspensions apply immediately
      staffUnsub = onSnapshot(
        adminRef,
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as Omit<AdminUserRecord, 'id'>;
            const resolved: AdminUserRecord = {
              id: snap.id,
              ...data,
              role: normalizeRole(data.role),
            };
            setStaffProfile(resolved);
          } else {
            setStaffProfile(null);
          }
        },
        () => {
          // Ignore snapshot listener error for unauthorized accounts
        }
      );
    });

    return () => {
      if (staffUnsub) staffUnsub();
      unsub();
    };
  }, [isAdminRoute]);

  const isOwnerEmail = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_OWNER_EMAIL.toLowerCase()
  );
  const isAuthorizedStaff = Boolean(
    user?.emailVerified && (isOwnerEmail || (staffProfile && staffProfile.active))
  );
  const normalizedProfileRole: AdminRole | null = staffProfile?.active
    ? (() => {
        const cleaned = String(staffProfile.role || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
        if (cleaned === 'super_admin' || cleaned === 'superadmin') return 'super_admin';
        if (cleaned === 'admin') return 'admin';
        if (cleaned === 'gate_scanner' || cleaned === 'gatescanner' || cleaned === 'scanner') {
          return 'gate_scanner';
        }
        return 'editor';
      })()
    : null;
  const staffRole: AdminRole | null = isOwnerEmail ? 'super_admin' : normalizedProfileRole;
  const isGateScannerOnly = staffRole === 'gate_scanner';
  const isSuperAdmin = staffRole === 'super_admin';
  const canPublish = staffRole === 'super_admin' || staffRole === 'admin';
  const canManageUsers = staffRole === 'super_admin';

  // Admin-only listeners (strictly scoped: only active on admin routes, and gate_scanner ONLY subscribes to ticket_bookings)
  useEffect(() => {
    if (!isAdminRoute || !isAuthorizedStaff) {
      setRawDraftSite(null);
      setAllArtists([]);
      setAllReels([]);
      setAllMoments([]);
      setAllCommittee([]);
      setAllBlocks([]);
      setAllTicketTiers([]);
      setTicketBookings([]);
      setMediaLibrary([]);
      setAdminUsers([]);
      setAdminInvites([]);
      setActivityLogs([]);
      setRevisions([]);
      return;
    }

    const unsubs: (() => void)[] = [];

    // Gate Scanners only need live ticket_bookings for QR verification & duplicate protection
    if (isGateScannerOnly) {
      setRawDraftSite(null);
      setAllArtists([]);
      setAllReels([]);
      setAllMoments([]);
      setAllCommittee([]);
      setAllBlocks([]);
      setAllTicketTiers([]);
      setMediaLibrary([]);
      setAdminUsers([]);
      setAdminInvites([]);
      setActivityLogs([]);
      setRevisions([]);

      unsubs.push(
        onSnapshot(
          collection(db, 'ticket_bookings'),
          (snap) => {
            setTicketBookings(
              snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<TicketBookingRecord, 'id'>) }))
                .sort((a, b) => tsToMillis(b.createdAt) - tsToMillis(a.createdAt))
            );
          },
          (err) => logSnapshotError(err, OperationType.LIST, 'ticket_bookings')
        )
      );

      return () => unsubs.forEach((u) => u());
    }

    unsubs.push(
      onSnapshot(
        doc(db, 'site_state', 'draft'),
        (snap) => {
          if (snap.exists()) {
            const merged = mergeSiteStateWithDefaults(snap.data() as Partial<SiteStateData>);
            setRawDraftSite(merged);
            const remoteHash = JSON.stringify(sanitizeSiteSnapshot(merged));
            if (remoteHash !== lastRemoteDraftHashRef.current) {
              lastRemoteDraftHashRef.current = remoteHash;
              setWorkingDraft(merged);
            }
          } else {
            setRawDraftSite(null);
          }
        },
        (err) => logSnapshotError(err, OperationType.GET, 'site_state/draft')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'cms_artists'),
        (snap) => {
          setAllArtists(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsArtistRecord, 'id'>) }))
              .sort((a, b) => a.order - b.order)
          );
        },
        (err) => logSnapshotError(err, OperationType.LIST, 'cms_artists')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'cms_reels'),
        (snap) => {
          setAllReels(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsReelRecord, 'id'>) }))
              .sort((a, b) => a.order - b.order)
          );
        },
        (err) => logSnapshotError(err, OperationType.LIST, 'cms_reels')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'cms_moments'),
        (snap) => {
          setAllMoments(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsMomentRecord, 'id'>) }))
              .sort((a, b) => a.order - b.order)
          );
        },
        (err) => logSnapshotError(err, OperationType.LIST, 'cms_moments')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'cms_committee'),
        (snap) => {
          setAllCommittee(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsCommitteeRecord, 'id'>) }))
              .sort((a, b) => a.order - b.order)
          );
        },
        (err) => logSnapshotError(err, OperationType.LIST, 'cms_committee')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'cms_blocks'),
        (snap) => {
          setAllBlocks(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsCustomBlockRecord, 'id'>) }))
              .sort((a, b) => a.order - b.order)
          );
        },
        (err) => logSnapshotError(err, OperationType.LIST, 'cms_blocks')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'cms_media'),
        (snap) => {
          setMediaLibrary(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsMediaRecord, 'id'>) }))
              .sort((a, b) => tsToMillis(b.createdAt) - tsToMillis(a.createdAt))
          );
        },
        (err) => logSnapshotError(err, OperationType.LIST, 'cms_media')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'cms_ticket_tiers'),
        (snap) => {
          setAllTicketTiers(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsTicketTierRecord, 'id'>) }))
              .sort((a, b) => a.order - b.order)
          );
        },
        (err) => logSnapshotError(err, OperationType.LIST, 'cms_ticket_tiers')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'ticket_bookings'),
        (snap) => {
          setTicketBookings(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<TicketBookingRecord, 'id'>) }))
              .sort((a, b) => tsToMillis(b.createdAt) - tsToMillis(a.createdAt))
          );
        },
        (err) => logSnapshotError(err, OperationType.LIST, 'ticket_bookings')
      )
    );

    // SUPER ADMIN & ADMIN ONLY: Staff roster, email invitations, and published revisions
    if (canPublish) {
      unsubs.push(
        onSnapshot(
          collection(db, 'admins'),
          (snap) => {
            setAdminUsers(
              snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<AdminUserRecord, 'id'>) }))
                .sort((a, b) => a.email.localeCompare(b.email))
            );
          },
          (err) => logSnapshotError(err, OperationType.LIST, 'admins')
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'admin_invites'),
          (snap) => {
            setAdminInvites(
              snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<AdminInviteRecord, 'id'>) }))
                .sort((a, b) => tsToMillis(b.createdAt) - tsToMillis(a.createdAt))
            );
          },
          (err) => logSnapshotError(err, OperationType.LIST, 'admin_invites')
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'cms_revisions'), limit(20)),
          (snap) => {
            setRevisions(
              snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<SiteRevisionRecord, 'id'>) }))
                .sort((a, b) => tsToMillis(b.createdAt) - tsToMillis(a.createdAt))
                .slice(0, 20)
            );
          },
          (err) => logSnapshotError(err, OperationType.LIST, 'cms_revisions')
        )
      );
    } else {
      setAdminUsers([]);
      setAdminInvites([]);
      setRevisions([]);
    }

    // STRICTLY SUPER ADMIN ONLY: Activity Logs listener
    if (isSuperAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'cms_activity_logs'), limit(100)),
          (snap) => {
            setActivityLogs(
              snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityLogRecord, 'id'>) }))
                .sort((a, b) => tsToMillis(b.timestamp) - tsToMillis(a.timestamp))
                .slice(0, 100)
            );
          },
          (err) => logSnapshotError(err, OperationType.LIST, 'cms_activity_logs')
        )
      );
    } else {
      setActivityLogs([]);
    }

    return () => unsubs.forEach((u) => u());
  }, [isAdminRoute, isAuthorizedStaff, isGateScannerOnly, isSuperAdmin, canPublish]);

  // Keep workingDraft aligned with publishedSite if draft doesn't exist yet
  useEffect(() => {
    if (!rawDraftSite && rawPublishedSite && !lastRemoteDraftHashRef.current) {
      setWorkingDraft(rawPublishedSite);
    }
  }, [rawDraftSite, rawPublishedSite]);

  const logActivity = useCallback(
    async (
      action: string,
      module: string,
      targetTitle: string,
      details = '',
      changes: ActivityChangeDiff[] = []
    ) => {
      if (!user || !staffRole) return;
      const logId = makeSafeId('log');
      const actorName = (staffProfile?.displayName || user.displayName || user.email?.split('@')[0] || 'Staff').slice(0, 120);
      const safeChanges = changes.slice(0, 40).map((c) => ({
        field: String(c.field || '').slice(0, 120),
        before: String(c.before ?? '').slice(0, 220),
        after: String(c.after ?? '').slice(0, 220),
      }));

      try {
        await setDoc(doc(db, 'cms_activity_logs', logId), {
          action: action.slice(0, 64),
          module: module.slice(0, 64),
          targetTitle: (targetTitle || 'Untitled').slice(0, 200),
          details: details.slice(0, 1000),
          changes: safeChanges,
          actorUid: user.uid,
          actorEmail: (user.email || '').slice(0, 200),
          actorName,
          actorRole: staffRole,
          timestamp: serverTimestamp(),
        });
      } catch (err) {
        logSnapshotError(err, OperationType.CREATE, `cms_activity_logs/${logId}`);
      }
    },
    [user, staffRole, staffProfile?.displayName]
  );

  const seedDatabaseIfEmpty = useCallback(
    async (forceReset = false) => {
      if (!user || !canPublish) return;
      setSeeding(true);
      try {
        if (!forceReset) {
          const pubRef = doc(db, 'site_state', 'published');
          const pubSnap = await getDoc(pubRef);
          if (pubSnap.exists()) {
            setSeeding(false);
            return;
          }
        }

        const batch = writeBatch(db);
        const pubSiteToWrite = getDefaultSiteState();

        batch.set(doc(db, 'site_state', 'published'), serializeSiteStateForWrite(pubSiteToWrite, user));
        batch.set(doc(db, 'site_state', 'draft'), serializeSiteStateForWrite(pubSiteToWrite, user));

        const artistsToWrite = getDefaultArtists();
        for (const a of artistsToWrite) {
          batch.set(doc(db, 'cms_artists', a.id), {
            name: a.name,
            role: a.role,
            highlight: a.highlight,
            image: a.image,
            motif: a.motif,
            tone: a.tone,
            status: a.status,
            visible: a.visible,
            order: a.order,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        }

        const reelsToWrite = getDefaultReels();
        for (const r of reelsToWrite) {
          batch.set(doc(db, 'cms_reels', r.id), {
            shortcode: r.shortcode,
            url: r.url,
            platform: r.platform || 'instagram',
            caption: r.caption,
            fallbackImage: r.fallbackImage,
            status: r.status,
            visible: r.visible,
            order: r.order,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        }

        const momentsToWrite = getDefaultMoments();
        for (const m of momentsToWrite) {
          batch.set(doc(db, 'cms_moments', m.id), {
            frameNo: m.frameNo,
            caption: m.caption,
            location: m.location,
            year: m.year,
            aspectRatio: m.aspectRatio,
            layoutSpan: m.layoutSpan,
            image: m.image,
            motif: m.motif,
            tone: m.tone,
            status: m.status,
            visible: m.visible,
            order: m.order,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        }

        const committeeToWrite = getDefaultCommittee();
        for (const c of committeeToWrite) {
          batch.set(doc(db, 'cms_committee', c.id), {
            name: c.name,
            role: c.role,
            wing: c.wing,
            status: c.status,
            visible: c.visible,
            order: c.order,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        }

        const tiersToWrite = getDefaultTicketTiers();
        for (const t of tiersToWrite) {
          batch.set(doc(db, 'cms_ticket_tiers', t.id), {
            name: t.name,
            description: t.description,
            price: t.price,
            entryZone: t.entryZone,
            eventNight: t.eventNight,
            perks: t.perks,
            capacity: t.capacity,
            bookedCount: t.bookedCount,
            badgeColor: t.badgeColor,
            featured: t.featured,
            status: t.status,
            visible: t.visible,
            order: t.order,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        }

        await batch.commit();

        void logActivity(
          forceReset ? 'reset_defaults' : 'seed_database',
          'system',
          'Matia Anchalik Rongali Bihu Sanmilani CMS',
          `Initialized ${artistsToWrite.length} artists, ${momentsToWrite.length} moments, ${reelsToWrite.length} reels, and ${committeeToWrite.length} committee members`
        );
      } catch (err) {
        if (isOfflineFirestoreError(err)) {
          autoSeedTriggeredRef.current = false;
          if (!forceReset) {
            return;
          }
        }
        handleFirestoreError(err, OperationType.WRITE, 'site_state/published');
      } finally {
        setSeeding(false);
      }
    },
    [user, canPublish, logActivity]
  );

  useEffect(() => {
    if (
      publicLoaded &&
      serverConfirmedEmpty &&
      isAuthorizedStaff &&
      canPublish &&
      rawPublishedSite === null &&
      !autoSeedTriggeredRef.current
    ) {
      autoSeedTriggeredRef.current = true;
      void seedDatabaseIfEmpty(false);
    }
  }, [publicLoaded, serverConfirmedEmpty, isAuthorizedStaff, canPublish, rawPublishedSite, seedDatabaseIfEmpty]);

  const signInWithGoogle = useCallback(async (loginHint?: string) => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      const cleanHint = (loginHint || '').trim().toLowerCase();
      if (cleanHint && cleanHint.includes('@')) {
        googleProvider.setCustomParameters({
          prompt: 'select_account',
          login_hint: cleanHint,
        });
      } else {
        googleProvider.setCustomParameters({ prompt: 'select_account' });
      }
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: string }).code) : '';
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          throw new Error(formatFirebaseAuthError(redirectErr));
        }
      }
      throw new Error(formatFirebaseAuthError(err));
    } finally {
      setSigningIn(false);
    }
  }, [signingIn]);

  const signOutUser = useCallback(async () => {
    if (typeof window !== 'undefined') {
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < window.sessionStorage.length; i++) {
          const k = window.sessionStorage.key(i);
          if (k && k.startsWith('marbs_staff_cache_')) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach((k) => window.sessionStorage.removeItem(k));
      } catch {
        // Ignore sessionStorage cleanup error
      }
    }
    setStaffProfile(null);
    await signOut(auth);
  }, []);

  const saveDraftSite = useCallback(
    async (next?: SiteStateData, summary = 'Updated site draft', moduleName = 'site_state') => {
      if (!user) throw new Error('Not authenticated');
      const targetState = next || workingDraft;
      const previousState = rawDraftSite || rawPublishedSite || defaultSite;
      const diffs = computeFieldDiffs(
        sanitizeSiteSnapshot(previousState) as unknown as Record<string, unknown>,
        sanitizeSiteSnapshot(targetState) as unknown as Record<string, unknown>
      );

      setSaving(true);
      try {
        const savedHash = JSON.stringify(sanitizeSiteSnapshot(targetState));
        lastRemoteDraftHashRef.current = savedHash;
        setRawDraftSite(targetState);
        setWorkingDraft(targetState);

        const payload = serializeSiteStateForWrite(targetState, user);
        await setDoc(doc(db, 'site_state', 'draft'), payload);

        void logActivity(
          'save_draft',
          moduleName,
          'Site Draft',
          diffs.length > 0 ? `${summary} (${diffs.length} field${diffs.length === 1 ? '' : 's'} modified)` : summary,
          diffs
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'site_state/draft');
      } finally {
        setSaving(false);
      }
    },
    [user, workingDraft, rawDraftSite, rawPublishedSite, defaultSite, logActivity]
  );

  const discardDraftChanges = useCallback(async () => {
    if (!user) throw new Error('Not authenticated');
    const liveState = rawPublishedSite || defaultSite;
    const diffs = computeFieldDiffs(
      sanitizeSiteSnapshot(workingDraft) as unknown as Record<string, unknown>,
      sanitizeSiteSnapshot(liveState) as unknown as Record<string, unknown>
    );

    setSaving(true);
    try {
      const savedHash = JSON.stringify(sanitizeSiteSnapshot(liveState));
      lastRemoteDraftHashRef.current = savedHash;
      setRawDraftSite(liveState);
      setWorkingDraft(liveState);

      const payload = serializeSiteStateForWrite(liveState, user);
      await setDoc(doc(db, 'site_state', 'draft'), payload);

      void logActivity(
        'discard_draft',
        'site_state',
        'Site Draft Reset to Live',
        `Discarded unpublished draft changes and synced draft to Live Version v${liveState.version}`,
        diffs
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'site_state/draft');
    } finally {
      setSaving(false);
    }
  }, [user, rawPublishedSite, defaultSite, workingDraft, logActivity]);

  const computeSnapshotDiffs = useCallback(
    (
      before?: Partial<SiteStateData> | null,
      after?: Partial<SiteStateData> | null
    ): ActivityChangeDiff[] => {
      const mergedBefore = sanitizeSiteSnapshot(mergeSiteStateWithDefaults(before));
      const mergedAfter = sanitizeSiteSnapshot(mergeSiteStateWithDefaults(after));
      return computeFieldDiffs(
        mergedBefore as unknown as Record<string, unknown>,
        mergedAfter as unknown as Record<string, unknown>
      );
    },
    []
  );

  const publishDraftSite = useCallback(
    async (
      label = 'Published website update',
      overrideState?: SiteStateData
    ): Promise<{ publishedItems: number; version: number }> => {
      if (!user || !canPublish) {
        throw new Error('Publishing requires Admin or Super Admin role.');
      }

      setSaving(true);
      try {
        const previousPublished = rawPublishedSite || defaultSite;
        // Always publish the latest workingDraft (even if the user didn't click Save Draft first!)
        const sourceDraft = overrideState || workingDraft || rawDraftSite || previousPublished;
        const nextVersion = Math.min(1000, (previousPublished.version || 1) + 1);
        const bumped: SiteStateData = {
          ...sourceDraft,
          version: nextVersion,
        };

        const diffs = computeFieldDiffs(
          sanitizeSiteSnapshot(previousPublished) as unknown as Record<string, unknown>,
          sanitizeSiteSnapshot(bumped) as unknown as Record<string, unknown>
        );

        const payload = serializeSiteStateForWrite(bumped, user);

        // 1. Write site_state/published AND promote any pending 'draft' records to 'published'
        // (Syncing site_state/draft happens in the background right after so the primary batch payload is cut in half)
        const batch = writeBatch(db);
        batch.set(doc(db, 'site_state', 'published'), payload);

        let promotedCount = 0;
        const promotedNames: string[] = [];

        for (const a of allArtists) {
          if (a.status === 'draft') {
            batch.update(doc(db, 'cms_artists', a.id), {
              status: 'published',
              updatedAt: serverTimestamp(),
              updatedBy: user.uid,
            });
            promotedCount += 1;
            promotedNames.push(`Artist: ${a.name.en || a.id}`);
          }
        }
        for (const r of allReels) {
          if (r.status === 'draft') {
            batch.update(doc(db, 'cms_reels', r.id), {
              status: 'published',
              updatedAt: serverTimestamp(),
              updatedBy: user.uid,
            });
            promotedCount += 1;
            promotedNames.push(`Reel: ${r.caption.en || r.shortcode}`);
          }
        }
        for (const m of allMoments) {
          if (m.status === 'draft') {
            batch.update(doc(db, 'cms_moments', m.id), {
              status: 'published',
              updatedAt: serverTimestamp(),
              updatedBy: user.uid,
            });
            promotedCount += 1;
            promotedNames.push(`Moment #${m.frameNo}`);
          }
        }
        for (const c of allCommittee) {
          if (c.status === 'draft') {
            batch.update(doc(db, 'cms_committee', c.id), {
              status: 'published',
              updatedAt: serverTimestamp(),
              updatedBy: user.uid,
            });
            promotedCount += 1;
            promotedNames.push(`Committee: ${c.name.en || c.id}`);
          }
        }
        for (const b of allBlocks) {
          if (b.status === 'draft') {
            batch.update(doc(db, 'cms_blocks', b.id), {
              status: 'published',
              updatedAt: serverTimestamp(),
              updatedBy: user.uid,
            });
            promotedCount += 1;
            promotedNames.push(`Block: ${b.title.en || b.id}`);
          }
        }
        for (const t of allTicketTiers) {
          if (t.status === 'draft') {
            batch.update(doc(db, 'cms_ticket_tiers', t.id), {
              status: 'published',
              updatedAt: serverTimestamp(),
              updatedBy: user.uid,
            });
            promotedCount += 1;
            promotedNames.push(`Ticket Tier: ${t.name.en || t.id}`);
          }
        }

        await batch.commit();

        const savedHash = JSON.stringify(sanitizeSiteSnapshot(bumped));
        lastRemoteDraftHashRef.current = savedHash;
        setRawPublishedSite(bumped);
        setRawDraftSite(bumped);
        setWorkingDraft(bumped);

        // 2. Sync site_state/draft, lightweight revision snapshot, & audit log in the background so the dialog closes immediately
        void (async () => {
          try {
            await setDoc(doc(db, 'site_state', 'draft'), serializeSiteStateForWrite(bumped, user));
          } catch (draftErr) {
            console.warn('Background draft sync skipped:', draftErr);
          }

          try {
            const revId = makeSafeId('rev');
            const snapshot = sanitizeSiteSnapshot(bumped, true);
            await setDoc(doc(db, 'cms_revisions', revId), {
              label: (label || `Version ${nextVersion}`).slice(0, 160),
              snapshot,
              publishedBy: user.uid,
              publishedByEmail: (user.email || '').slice(0, 200),
              createdAt: serverTimestamp(),
            });
          } catch (revErr) {
            console.warn('Revision snapshot skipped:', revErr);
          }

          const allDiffs = [...diffs];
          if (promotedNames.length > 0) {
            allDiffs.push({
              field: 'promotedDraftItems',
              before: `${promotedCount} draft item(s)`,
              after: promotedNames.slice(0, 8).join(', '),
            });
          }

          await logActivity(
            'publish',
            'publish',
            `Live Version v${nextVersion}`,
            `${label}${promotedCount > 0 ? ` · Published ${promotedCount} draft content item(s)` : ''}`,
            allDiffs
          );
        })();

        return { publishedItems: promotedCount, version: nextVersion };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'site_state/published');
      } finally {
        setSaving(false);
      }
    },
    [
      user,
      canPublish,
      rawPublishedSite,
      rawDraftSite,
      workingDraft,
      defaultSite,
      allArtists,
      allReels,
      allMoments,
      allCommittee,
      allBlocks,
      allTicketTiers,
      logActivity,
    ]
  );

  const restoreRevision = useCallback(
    async (revision: SiteRevisionRecord, publishImmediately = false) => {
      if (!user || !canPublish) throw new Error('Restoring revisions requires Admin or Super Admin role');
      setSaving(true);
      try {
        const restored = mergeSiteStateWithDefaults(revision.snapshot);
        const payload = serializeSiteStateForWrite(restored, user);
        await setDoc(doc(db, 'site_state', 'draft'), payload);
        if (publishImmediately) {
          await setDoc(doc(db, 'site_state', 'published'), payload);
        }
        const savedHash = JSON.stringify(sanitizeSiteSnapshot(restored));
        lastRemoteDraftHashRef.current = savedHash;
        setWorkingDraft(restored);
        await logActivity(
          publishImmediately ? 'restore_and_publish' : 'restore_draft',
          'revisions',
          revision.label,
          publishImmediately ? 'Restored revision directly to live site' : 'Loaded revision into draft',
          [{ field: 'revision', before: `v${rawPublishedSite?.version || 1}`, after: `v${restored.version} (${revision.label})` }]
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'site_state/draft');
      } finally {
        setSaving(false);
      }
    },
    [user, canPublish, rawPublishedSite?.version, logActivity]
  );

  const deleteRevision = useCallback(
    async (revision: SiteRevisionRecord) => {
      if (!user || !canPublish) throw new Error('Deleting revisions requires Admin or Super Admin role');
      try {
        await deleteDoc(doc(db, 'cms_revisions', revision.id));
        await logActivity(
          'delete_revision',
          'revisions',
          revision.label || `v${revision.snapshot?.version || 1}`,
          `Permanently deleted saved revision v${revision.snapshot?.version || 1}`,
          [
            {
              field: 'revision',
              before: `v${revision.snapshot?.version || 1} · ${revision.label} (by ${revision.publishedByEmail})`,
              after: '(deleted)',
            },
          ]
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `cms_revisions/${revision.id}`);
      }
    },
    [user, canPublish, logActivity]
  );

  const deleteAllRevisions = useCallback(
    async (targets: SiteRevisionRecord[]) => {
      if (!user || !canPublish) throw new Error('Deleting revisions requires Admin or Super Admin role');
      if (targets.length === 0) return;
      try {
        const batch = writeBatch(db);
        for (const rev of targets) {
          batch.delete(doc(db, 'cms_revisions', rev.id));
        }
        await batch.commit();
        await logActivity(
          'bulk_delete_revisions',
          'revisions',
          `${targets.length} Saved Revisions`,
          `Permanently cleared ${targets.length} saved revision snapshot${targets.length === 1 ? '' : 's'}`,
          targets.slice(0, 20).map((rev) => ({
            field: `v${rev.snapshot?.version || 1}`,
            before: rev.label || rev.id,
            after: '(deleted)',
          }))
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, 'cms_revisions');
      }
    },
    [user, canPublish, logActivity]
  );

  // Artists CRUD with field-level diff logging (Admins respect selected status; Editors save as draft)
  const saveArtist = useCallback(
    async (item: CmsArtistRecord) => {
      if (!user) throw new Error('Not authenticated');
      const id = item.id || makeSafeId('artist');
      const existing = allArtists.find((a) => a.id === id) || null;
      const status: ContentStatus =
        canPublish && (item.status === 'published' || item.status === 'archived' || item.status === 'draft')
          ? item.status
          : 'draft';
      const nextPayload = {
        name: { en: item.name.en || '', as: item.name.as || '' },
        role: { en: item.role.en || '', as: item.role.as || '' },
        highlight: { en: item.highlight.en || '', as: item.highlight.as || '' },
        image: sanitizeSafeMediaUrl(item.image || ''),
        motif: item.motif,
        tone: item.tone,
        status,
        visible: Boolean(item.visible),
        order: Math.max(0, Number(item.order) || 0),
      };
      const diffs = computeFieldDiffs(
        existing as unknown as Record<string, unknown>,
        nextPayload as unknown as Record<string, unknown>
      );
      try {
        await setDoc(doc(db, 'cms_artists', id), {
          ...nextPayload,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });
        await logActivity(
          existing ? 'update' : 'create',
          'artists',
          item.name.en || id,
          existing
            ? `Saved artist (${status} · ${diffs.length} change${diffs.length === 1 ? '' : 's'})`
            : `Created artist (${status})`,
          diffs
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `cms_artists/${id}`);
      }
    },
    [user, allArtists, canPublish, logActivity]
  );

  const deleteArtist = useCallback(
    async (item: CmsArtistRecord) => {
      if (!user || !canPublish) throw new Error('Delete requires Admin role');
      try {
        await deleteDoc(doc(db, 'cms_artists', item.id));
        await logActivity('delete', 'artists', item.name.en || item.id, 'Permanently deleted artist', [
          { field: 'name', before: item.name.en || item.id, after: '(deleted)' },
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `cms_artists/${item.id}`);
      }
    },
    [user, canPublish, logActivity]
  );

  const reorderArtists = useCallback(
    async (ordered: CmsArtistRecord[]) => {
      if (!user) throw new Error('Not authenticated');
      try {
        const batch = writeBatch(db);
        ordered.forEach((item, idx) => {
          const nextStatus: ContentStatus =
            canPublish && (item.status === 'published' || item.status === 'archived' || item.status === 'draft')
              ? item.status
              : 'draft';
          batch.update(doc(db, 'cms_artists', item.id), {
            order: idx,
            status: nextStatus,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        });
        await batch.commit();
        await logActivity('reorder', 'artists', 'Artists Roster', `Reordered ${ordered.length} artists`, [
          {
            field: 'order',
            before: allArtists.map((a) => a.name.en).slice(0, 6).join(' → '),
            after: ordered.map((a) => a.name.en).slice(0, 6).join(' → '),
          },
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'cms_artists');
      }
    },
    [user, allArtists, canPublish, logActivity]
  );

  // Reels CRUD with field-level diff logging (Admins respect selected status; Editors save as draft)
  const saveReel = useCallback(
    async (item: CmsReelRecord) => {
      if (!user) throw new Error('Not authenticated');
      const id = item.id || makeSafeId('reel');
      const existing = allReels.find((r) => r.id === id) || null;
      const status: ContentStatus =
        canPublish && (item.status === 'published' || item.status === 'archived' || item.status === 'draft')
          ? item.status
          : 'draft';
      const nextPayload = {
        shortcode: (item.shortcode || '').slice(0, 64),
        url: sanitizeSafeHref((item.url || '').slice(0, 500), ''),
        platform: item.platform || 'instagram',
        caption: { en: item.caption.en || '', as: item.caption.as || '' },
        fallbackImage: sanitizeSafeMediaUrl(item.fallbackImage || ''),
        status,
        visible: Boolean(item.visible),
        order: Math.max(0, Number(item.order) || 0),
      };
      const diffs = computeFieldDiffs(
        existing as unknown as Record<string, unknown>,
        nextPayload as unknown as Record<string, unknown>
      );
      try {
        await setDoc(doc(db, 'cms_reels', id), {
          ...nextPayload,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });
        await logActivity(
          existing ? 'update' : 'create',
          'reels',
          item.caption.en || item.shortcode || id,
          existing ? `Saved reel (${status} · ${diffs.length} change(s))` : `Added reel (${status})`,
          diffs
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `cms_reels/${id}`);
      }
    },
    [user, allReels, canPublish, logActivity]
  );

  const deleteReel = useCallback(
    async (item: CmsReelRecord) => {
      if (!user || !canPublish) throw new Error('Delete requires Admin role');
      try {
        await deleteDoc(doc(db, 'cms_reels', item.id));
        await logActivity('delete', 'reels', item.caption.en || item.shortcode || item.id, 'Permanently deleted reel', [
          { field: 'url', before: item.url, after: '(deleted)' },
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `cms_reels/${item.id}`);
      }
    },
    [user, canPublish, logActivity]
  );

  const reorderReels = useCallback(
    async (ordered: CmsReelRecord[]) => {
      if (!user) throw new Error('Not authenticated');
      try {
        const batch = writeBatch(db);
        ordered.forEach((item, idx) => {
          const nextStatus: ContentStatus =
            canPublish && (item.status === 'published' || item.status === 'archived' || item.status === 'draft')
              ? item.status
              : 'draft';
          batch.update(doc(db, 'cms_reels', item.id), {
            order: idx,
            status: nextStatus,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        });
        await batch.commit();
        await logActivity('reorder', 'reels', 'Social Reels', `Reordered ${ordered.length} reels`, [
          {
            field: 'order',
            before: allReels.map((r) => r.shortcode || r.id).join(' → '),
            after: ordered.map((r) => r.shortcode || r.id).join(' → '),
          },
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'cms_reels');
      }
    },
    [user, allReels, canPublish, logActivity]
  );

  // Moments CRUD with field-level diff logging (Admins respect selected status; Editors save as draft)
  const saveMoment = useCallback(
    async (item: CmsMomentRecord) => {
      if (!user) throw new Error('Not authenticated');
      const id = item.id || makeSafeId('moment');
      const existing = allMoments.find((m) => m.id === id) || null;
      const status: ContentStatus =
        canPublish && (item.status === 'published' || item.status === 'archived' || item.status === 'draft')
          ? item.status
          : 'draft';
      const safeYear = Math.max(1971, Math.min(2100, Number(item.year) || 2025));
      const nextPayload = {
        frameNo: (item.frameNo || '01').slice(0, 16),
        caption: { en: item.caption.en || '', as: item.caption.as || '' },
        location: { en: item.location.en || '', as: item.location.as || '' },
        year: safeYear,
        aspectRatio: (item.aspectRatio || '4 / 3').slice(0, 20),
        layoutSpan: (item.layoutSpan || 'md:col-span-6').slice(0, 80),
        image: sanitizeSafeMediaUrl(item.image || ''),
        motif: item.motif || 'xorai',
        tone: item.tone || 'muga',
        status,
        visible: Boolean(item.visible),
        order: Math.max(0, Number(item.order) || 0),
      };
      const diffs = computeFieldDiffs(
        existing as unknown as Record<string, unknown>,
        nextPayload as unknown as Record<string, unknown>
      );
      try {
        await setDoc(doc(db, 'cms_moments', id), {
          ...nextPayload,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });
        await logActivity(
          existing ? 'update' : 'create',
          'moments',
          item.caption.en || `Frame #${item.frameNo}`,
          existing ? `Saved moment (${status} · ${diffs.length} change(s))` : `Added Frame #${item.frameNo} (${status})`,
          diffs
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `cms_moments/${id}`);
      }
    },
    [user, allMoments, canPublish, logActivity]
  );

  const deleteMoment = useCallback(
    async (item: CmsMomentRecord) => {
      if (!user || !canPublish) throw new Error('Delete requires Admin role');
      try {
        await deleteDoc(doc(db, 'cms_moments', item.id));
        await logActivity('delete', 'moments', item.caption.en || item.id, 'Permanently deleted moment', [
          { field: 'frameNo', before: `#${item.frameNo} — ${item.caption.en}`, after: '(deleted)' },
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `cms_moments/${item.id}`);
      }
    },
    [user, canPublish, logActivity]
  );

  const reorderMoments = useCallback(
    async (ordered: CmsMomentRecord[]) => {
      if (!user) throw new Error('Not authenticated');
      try {
        const batch = writeBatch(db);
        ordered.forEach((item, idx) => {
          const nextStatus: ContentStatus =
            canPublish && (item.status === 'published' || item.status === 'archived' || item.status === 'draft')
              ? item.status
              : 'draft';
          batch.update(doc(db, 'cms_moments', item.id), {
            order: idx,
            status: nextStatus,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        });
        await batch.commit();
        await logActivity('reorder', 'moments', 'Moments Archive', `Reordered ${ordered.length} moments`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'cms_moments');
      }
    },
    [user, canPublish, logActivity]
  );

  // Committee CRUD with diff logging (Admins respect selected status; Editors save as draft)
  const saveCommitteeMember = useCallback(
    async (item: CmsCommitteeRecord) => {
      if (!user) throw new Error('Not authenticated');
      const id = item.id || makeSafeId('member');
      const existing = allCommittee.find((c) => c.id === id) || null;
      const status: ContentStatus =
        canPublish && (item.status === 'published' || item.status === 'archived' || item.status === 'draft')
          ? item.status
          : 'draft';
      const nextPayload = {
        name: { en: item.name.en || '', as: item.name.as || '' },
        role: { en: item.role.en || '', as: item.role.as || '' },
        wing: { en: item.wing.en || '', as: item.wing.as || '' },
        status,
        visible: Boolean(item.visible),
        order: Math.max(0, Number(item.order) || 0),
      };
      const diffs = computeFieldDiffs(
        existing as unknown as Record<string, unknown>,
        nextPayload as unknown as Record<string, unknown>
      );
      try {
        await setDoc(doc(db, 'cms_committee', id), {
          ...nextPayload,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });
        await logActivity(
          existing ? 'update' : 'create',
          'committee',
          item.name.en || id,
          existing ? `Saved committee member (${status} · ${diffs.length} change(s))` : `Added committee member (${status})`,
          diffs
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `cms_committee/${id}`);
      }
    },
    [user, allCommittee, canPublish, logActivity]
  );

  const deleteCommitteeMember = useCallback(
    async (item: CmsCommitteeRecord) => {
      if (!user || !canPublish) throw new Error('Delete requires Admin role');
      try {
        await deleteDoc(doc(db, 'cms_committee', item.id));
        await logActivity('delete', 'committee', item.name.en || item.id, 'Removed committee member', [
          { field: 'member', before: `${item.name.en} (${item.role.en})`, after: '(deleted)' },
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `cms_committee/${item.id}`);
      }
    },
    [user, canPublish, logActivity]
  );

  const reorderCommittee = useCallback(
    async (ordered: CmsCommitteeRecord[]) => {
      if (!user) throw new Error('Not authenticated');
      try {
        const batch = writeBatch(db);
        ordered.forEach((item, idx) => {
          const nextStatus: ContentStatus =
            canPublish && (item.status === 'published' || item.status === 'archived' || item.status === 'draft')
              ? item.status
              : 'draft';
          batch.update(doc(db, 'cms_committee', item.id), {
            order: idx,
            status: nextStatus,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        });
        await batch.commit();
        await logActivity('reorder', 'committee', 'Organizing Committee', `Reordered ${ordered.length} members`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'cms_committee');
      }
    },
    [user, canPublish, logActivity]
  );

  // Custom Blocks CRUD with diff logging (Admins respect selected status; Editors save as draft)
  const saveCustomBlock = useCallback(
    async (item: CmsCustomBlockRecord) => {
      if (!user) throw new Error('Not authenticated');
      const id = item.id || makeSafeId('block');
      const existing = allBlocks.find((b) => b.id === id) || null;
      const status: ContentStatus =
        canPublish && (item.status === 'published' || item.status === 'archived' || item.status === 'draft')
          ? item.status
          : 'draft';
      const nextPayload = {
        kicker: { en: item.kicker.en || '', as: item.kicker.as || '' },
        title: { en: item.title.en || '', as: item.title.as || '' },
        body: { en: item.body.en || '', as: item.body.as || '' },
        ctaLabel: { en: item.ctaLabel.en || '', as: item.ctaLabel.as || '' },
        ctaUrl: sanitizeSafeHref((item.ctaUrl || '').slice(0, 500), '#'),
        image: sanitizeSafeMediaUrl(item.image || ''),
        status,
        visible: Boolean(item.visible),
        order: Math.max(0, Number(item.order) || 0),
      };
      const diffs = computeFieldDiffs(
        existing as unknown as Record<string, unknown>,
        nextPayload as unknown as Record<string, unknown>
      );
      try {
        await setDoc(doc(db, 'cms_blocks', id), {
          ...nextPayload,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });
        await logActivity(
          existing ? 'update' : 'create',
          'blocks',
          item.title.en || id,
          existing ? `Saved custom block (${status} · ${diffs.length} change(s))` : `Created custom block (${status})`,
          diffs
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `cms_blocks/${id}`);
      }
    },
    [user, allBlocks, canPublish, logActivity]
  );

  const deleteCustomBlock = useCallback(
    async (item: CmsCustomBlockRecord) => {
      if (!user || !canPublish) throw new Error('Delete requires Admin role');
      try {
        await deleteDoc(doc(db, 'cms_blocks', item.id));
        await logActivity('delete', 'blocks', item.title.en || item.id, 'Deleted custom content block', [
          { field: 'title', before: item.title.en, after: '(deleted)' },
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `cms_blocks/${item.id}`);
      }
    },
    [user, canPublish, logActivity]
  );

  const reorderCustomBlocks = useCallback(
    async (ordered: CmsCustomBlockRecord[]) => {
      if (!user) throw new Error('Not authenticated');
      try {
        const batch = writeBatch(db);
        ordered.forEach((item, idx) => {
          const nextStatus: ContentStatus =
            canPublish && (item.status === 'published' || item.status === 'archived' || item.status === 'draft')
              ? item.status
              : 'draft';
          batch.update(doc(db, 'cms_blocks', item.id), {
            order: idx,
            status: nextStatus,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        });
        await batch.commit();
        await logActivity('reorder', 'blocks', 'Custom Content Blocks', `Reordered ${ordered.length} blocks`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'cms_blocks');
      }
    },
    [user, canPublish, logActivity]
  );

  // Media Library CRUD
  const addMediaAsset = useCallback(
    async (asset: Omit<CmsMediaRecord, 'id' | 'createdAt' | 'uploadedBy'>): Promise<CmsMediaRecord> => {
      if (!user) throw new Error('Not authenticated');
      const safeUrl =
        asset.mediaType === 'video'
          ? sanitizeSafeHref(asset.url, '')
          : sanitizeSafeMediaUrl(asset.url);
      if (!safeUrl) {
        throw new Error('Invalid or unsafe media URL.');
      }
      const id = makeSafeId('media');
      try {
        await setDoc(doc(db, 'cms_media', id), {
          name: (asset.name || 'Untitled Asset').slice(0, 160),
          mediaType: asset.mediaType,
          category: asset.category,
          url: safeUrl,
          alt: (asset.alt || '').slice(0, 240),
          width: Math.max(0, Math.min(12000, Math.round(asset.width || 0))),
          height: Math.max(0, Math.min(12000, Math.round(asset.height || 0))),
          sizeBytes: Math.max(0, Math.min(650000, Math.round(asset.sizeBytes || 0))),
          createdAt: serverTimestamp(),
          uploadedBy: user.uid,
        });
        await logActivity('upload', 'media', asset.name, `Category: ${asset.category}, type: ${asset.mediaType}`, [
          { field: 'asset', before: '(new)', after: `${asset.name} (${asset.category})` },
        ]);
        return { id, ...asset, url: safeUrl, uploadedBy: user.uid };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `cms_media/${id}`);
      }
    },
    [user, logActivity]
  );

  const updateMediaAsset = useCallback(
    async (
      id: string,
      patch: Partial<Pick<CmsMediaRecord, 'name' | 'category' | 'url' | 'alt' | 'width' | 'height' | 'sizeBytes'>>
    ) => {
      if (!user) throw new Error('Not authenticated');
      const existing = mediaLibrary.find((m) => m.id === id) || null;
      const sanitizedPatch = { ...patch };
      if (typeof sanitizedPatch.url === 'string') {
        const cleanUrl = sanitizeSafeMediaUrl(sanitizedPatch.url);
        if (!cleanUrl) throw new Error('Invalid or unsafe media URL.');
        sanitizedPatch.url = cleanUrl;
      }
      const diffs = computeFieldDiffs(
        existing as unknown as Record<string, unknown>,
        { ...(existing || {}), ...sanitizedPatch } as unknown as Record<string, unknown>
      );
      try {
        await updateDoc(doc(db, 'cms_media', id), sanitizedPatch);

        // If the asset's URL was replaced, automatically propagate the new URL across workingDraft references
        const oldUrl = existing?.url;
        const newUrl = sanitizedPatch.url;
        if (oldUrl && newUrl && oldUrl !== newUrl) {
          setWorkingDraft((prev) => ({
            ...prev,
            logoUrl: prev.logoUrl === oldUrl ? newUrl : prev.logoUrl,
            hero: {
              ...prev.hero,
              backgroundImage: prev.hero.backgroundImage === oldUrl ? newUrl : prev.hero.backgroundImage,
            },
            story: {
              ...prev.story,
              featuredImage: prev.story.featuredImage === oldUrl ? newUrl : prev.story.featuredImage,
            },
            promoPopup: {
              ...prev.promoPopup,
              imageUrl: prev.promoPopup.imageUrl === oldUrl ? newUrl : prev.promoPopup.imageUrl,
            },
          }));
        }

        await logActivity('update', 'media', sanitizedPatch.name || existing?.name || id, 'Replaced or updated media asset', diffs);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `cms_media/${id}`);
      }
    },
    [user, mediaLibrary, logActivity]
  );

  const deleteMediaAsset = useCallback(
    async (asset: CmsMediaRecord) => {
      if (!user || !canPublish) throw new Error('Delete requires Admin role');
      try {
        await deleteDoc(doc(db, 'cms_media', asset.id));
        await logActivity('delete', 'media', asset.name, 'Deleted media asset from library', [
          { field: 'asset', before: asset.name, after: '(deleted)' },
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `cms_media/${asset.id}`);
      }
    },
    [user, canPublish, logActivity]
  );

  // Admin Users & Invites CRUD
  const inviteAdminUser = useCallback(
    async (email: string, displayName: string, role: AdminRole, phone = ''): Promise<AdminInviteRecord> => {
      if (!user || !canManageUsers) throw new Error('Only Super Admins can invite staff');
      const cleanEmail = email.trim().toLowerCase();
      if (!/^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(cleanEmail)) {
        throw new Error('Please enter a valid Google email address.');
      }
      const cleanName = (displayName.trim() || cleanEmail.split('@')[0]).slice(0, 120);
      const cleanPhone = phone.replace(/[^\d+\s-]/g, '').trim().slice(0, 32);
      try {
        await setDoc(doc(db, 'admin_invites', cleanEmail), {
          email: cleanEmail,
          displayName: cleanName,
          phone: cleanPhone,
          role,
          active: true,
          invitedBy: user.uid,
          createdAt: serverTimestamp(),
        });

        // If this Google account already exists in Active Staff (admins/{uid}), immediately sync its role too!
        const existingStaff = adminUsers.find(
          (a) =>
            a.email.toLowerCase() === cleanEmail &&
            a.email.toLowerCase() !== BOOTSTRAPPED_OWNER_EMAIL.toLowerCase() &&
            a.uid !== user.uid
        );
        if (existingStaff) {
          await updateDoc(doc(db, 'admins', existingStaff.uid), {
            displayName: (displayName.trim() || existingStaff.displayName || cleanName).slice(0, 120),
            photoUrl: (existingStaff.photoUrl || '').slice(0, 500),
            role,
            active: true,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        }

        await logActivity('invite_staff', 'users', cleanEmail, `Authorized Google account with role: ${role}`, [
          { field: 'email', before: '(none)', after: cleanEmail },
          { field: 'role', before: existingStaff ? existingStaff.role : '(none)', after: role },
        ]);
        return {
          id: cleanEmail,
          email: cleanEmail,
          displayName: cleanName,
          phone: cleanPhone,
          role,
          active: true,
          invitedBy: user.uid,
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `admin_invites/${cleanEmail}`);
      }
    },
    [user, canManageUsers, adminUsers, logActivity]
  );

  const updateAdminUserRecord = useCallback(
    async (
      uid: string,
      patch: { displayName: string; photoUrl: string; role: AdminRole; active: boolean }
    ) => {
      if (!user || !canManageUsers) throw new Error('Only Super Admins can manage staff roles');
      const existing = adminUsers.find((a) => a.uid === uid) || null;
      const diffs = computeFieldDiffs(
        existing as unknown as Record<string, unknown>,
        { ...(existing || {}), ...patch } as unknown as Record<string, unknown>
      );
      try {
        await updateDoc(doc(db, 'admins', uid), {
          displayName: (patch.displayName || existing?.displayName || '').slice(0, 120),
          photoUrl: (patch.photoUrl || existing?.photoUrl || '').slice(0, 500),
          role: patch.role,
          active: patch.active,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });

        // Also keep any matching admin_invites/{email} document in sync with the new role/active state
        if (existing?.email) {
          const emailLower = existing.email.toLowerCase();
          const matchingInvite = adminInvites.find((inv) => inv.email.toLowerCase() === emailLower);
          if (matchingInvite) {
            await updateDoc(doc(db, 'admin_invites', matchingInvite.id), {
              displayName: (patch.displayName || matchingInvite.displayName || emailLower.split('@')[0]).slice(0, 120),
              phone: (matchingInvite.phone || '').slice(0, 32),
              role: patch.role,
              active: patch.active,
              invitedBy: user.uid,
              createdAt: serverTimestamp(),
            }).catch(() => {});
          }
        }

        await logActivity(
          'update_staff',
          'users',
          existing?.email || patch.displayName || uid,
          `Role: ${patch.role}, active: ${patch.active}`,
          diffs
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `admins/${uid}`);
      }
    },
    [user, canManageUsers, adminUsers, adminInvites, logActivity]
  );

  const removeAdminUserRecord = useCallback(
    async (admin: AdminUserRecord) => {
      if (!user || !canManageUsers) throw new Error('Only Super Admins can remove staff');
      if (admin.uid === user.uid) throw new Error('You cannot remove your own admin account.');
      try {
        await deleteDoc(doc(db, 'admins', admin.uid));
        await logActivity('remove_staff', 'users', admin.email, 'Revoked staff access', [
          { field: 'account', before: `${admin.email} (${admin.role})`, after: '(revoked)' },
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `admins/${admin.uid}`);
      }
    },
    [user, canManageUsers, logActivity]
  );

  const removeAdminInviteRecord = useCallback(
    async (invite: AdminInviteRecord) => {
      if (!user || !canManageUsers) throw new Error('Only Super Admins can revoke invites');
      try {
        await deleteDoc(doc(db, 'admin_invites', invite.id));
        await logActivity('revoke_invite', 'users', invite.email, 'Deleted pending admin invitation', [
          { field: 'invite', before: `${invite.email} (${invite.role})`, after: '(revoked)' },
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `admin_invites/${invite.id}`);
      }
    },
    [user, canManageUsers, logActivity]
  );

  // ===== Ticketing Tiers & Bookings CRUD =====
  const saveTicketTier = useCallback(
    async (item: CmsTicketTierRecord) => {
      if (!user) throw new Error('Not authenticated');
      const id = item.id || makeSafeId('tier');
      const existing = allTicketTiers.find((t) => t.id === id) || null;
      const status: ContentStatus =
        canPublish && (item.status === 'published' || item.status === 'archived' || item.status === 'draft')
          ? item.status
          : 'draft';
      const nextPayload = {
        name: { en: (item.name.en || '').slice(0, 120), as: (item.name.as || '').slice(0, 120) },
        description: {
          en: (item.description.en || '').slice(0, 400),
          as: (item.description.as || '').slice(0, 400),
        },
        price: Math.max(0, Math.min(100000, Math.round(Number(item.price) || 0))),
        entryZone: (item.entryZone || 'Main Ground').slice(0, 80),
        eventNight: {
          en: (item.eventNight.en || '').slice(0, 120),
          as: (item.eventNight.as || '').slice(0, 120),
        },
        perks: (item.perks || []).map((p) => String(p).trim().slice(0, 140)).filter(Boolean).slice(0, 12),
        capacity: Math.max(1, Math.min(100000, Math.round(Number(item.capacity) || 100))),
        bookedCount: Math.max(0, Math.min(100000, Math.round(Number(item.bookedCount) || 0))),
        badgeColor: (item.badgeColor || '#8a151e').slice(0, 32),
        featured: Boolean(item.featured),
        status,
        visible: Boolean(item.visible),
        order: Math.max(0, Math.min(1000, Number(item.order) || 0)),
      };
      const diffs = computeFieldDiffs(
        existing as unknown as Record<string, unknown>,
        nextPayload as unknown as Record<string, unknown>
      );
      try {
        await setDoc(doc(db, 'cms_ticket_tiers', id), {
          ...nextPayload,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });
        await logActivity(
          existing ? 'update' : 'create',
          'tickets',
          item.name.en || id,
          existing ? `Saved ticket tier (${status})` : `Created ticket tier (${status})`,
          diffs
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `cms_ticket_tiers/${id}`);
      }
    },
    [user, allTicketTiers, canPublish, logActivity]
  );

  const deleteTicketTier = useCallback(
    async (item: CmsTicketTierRecord) => {
      if (!user || !canPublish) throw new Error('Delete requires Admin role');
      try {
        await deleteDoc(doc(db, 'cms_ticket_tiers', item.id));
        await logActivity('delete', 'tickets', item.name.en || item.id, 'Deleted ticket tier', [
          { field: 'tier', before: item.name.en || item.id, after: '(deleted)' },
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `cms_ticket_tiers/${item.id}`);
      }
    },
    [user, canPublish, logActivity]
  );

  const reorderTicketTiers = useCallback(
    async (ordered: CmsTicketTierRecord[]) => {
      if (!user) throw new Error('Not authenticated');
      try {
        const batch = writeBatch(db);
        ordered.forEach((item, idx) => {
          const nextStatus: ContentStatus =
            canPublish && (item.status === 'published' || item.status === 'archived' || item.status === 'draft')
              ? item.status
              : 'draft';
          batch.update(doc(db, 'cms_ticket_tiers', item.id), {
            order: idx,
            status: nextStatus,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        });
        await batch.commit();
        await logActivity('reorder', 'tickets', 'Ticket Tiers', `Reordered ${ordered.length} ticket tiers`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'cms_ticket_tiers');
      }
    },
    [user, canPublish, logActivity]
  );

  const seedDefaultTicketTiers = useCallback(async () => {
    if (!user || !canPublish) return;
    try {
      const batch = writeBatch(db);
      const defaults = getDefaultTicketTiers();
      for (const t of defaults) {
        batch.set(doc(db, 'cms_ticket_tiers', t.id), {
          name: t.name,
          description: t.description,
          price: t.price,
          entryZone: t.entryZone,
          eventNight: t.eventNight,
          perks: t.perks,
          capacity: t.capacity,
          bookedCount: t.bookedCount,
          badgeColor: t.badgeColor,
          featured: t.featured,
          status: t.status,
          visible: t.visible,
          order: t.order,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });
      }
      await batch.commit();
      await logActivity('seed', 'tickets', 'Default Ticket Tiers', `Seeded ${defaults.length} default pass tiers`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'cms_ticket_tiers');
    }
  }, [user, canPublish, logActivity]);

  const syncPublicPassDoc = useCallback(
    async (
      booking: {
        ticketId: string;
        verificationHash: string;
        fullName: string;
        phone: string;
        tierId: string;
        tierName: string;
        entryZone: string;
        eventNight: string;
        quantity: number;
        totalAmount: number;
      },
      nextStatus: TicketBookingStatus
    ) => {
      try {
        const passRef = doc(db, 'public_passes', booking.ticketId);
        const existingSnap = await getDoc(passRef);
        if (existingSnap.exists()) {
          await updateDoc(passRef, {
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(passRef, {
            ticketId: booking.ticketId,
            verificationHash: booking.verificationHash,
            fullName: booking.fullName.slice(0, 120),
            maskedPhone: maskIndianPhone(booking.phone),
            tierId: booking.tierId.slice(0, 80),
            tierName: booking.tierName.slice(0, 120),
            entryZone: (booking.entryZone || 'Main Ground').slice(0, 80),
            eventNight: (booking.eventNight || '').slice(0, 120),
            quantity: booking.quantity,
            totalAmount: booking.totalAmount,
            status: nextStatus,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.warn('Public pass sync skipped:', err);
      }
    },
    []
  );

  const submitPublicTicketBooking = useCallback(
    async (input: PublicTicketBookingInput): Promise<TicketBookingRecord> => {
      const cleanName = input.fullName.trim().slice(0, 120);
      const cleanPhone = normalizeIndianPhone(input.phone);
      if (cleanName.length < 2) throw new Error('Please enter your full name.');
      if (!isValidIndianMobile(cleanPhone)) {
        throw new Error('Please enter a valid 10-digit Indian WhatsApp mobile number.');
      }

      const qty = Math.max(1, Math.min(10, Math.round(Number(input.quantity) || 1)));
      const remaining = Math.max(0, input.tier.capacity - input.tier.bookedCount);
      if (qty > remaining) {
        throw new Error(
          remaining === 0
            ? 'This ticket tier is currently sold out.'
            : `Only ${remaining} pass${remaining === 1 ? '' : 'es'} remaining in this tier.`
        );
      }

      const ticketingCfg = rawPublishedSite?.ticketing || getDefaultTicketingConfig();
      const prefix = (ticketingCfg.ticketPrefix || 'MARBS-2027').trim();
      const autoIssue = ticketingCfg.autoIssueEnabled !== false;
      const initialStatus: TicketBookingStatus = autoIssue ? 'approved' : 'pending';
      const ticketId = generateUniqueTicketId(prefix);
      const verificationHash = computeTicketHash(ticketId, cleanPhone, input.tier.id);
      const unitPrice = Math.max(0, Math.round(Number(input.tier.price) || 0));
      const totalAmount = unitPrice * qty;

      const bookingPayload = {
        ticketId,
        verificationHash,
        fullName: cleanName,
        phone: cleanPhone,
        email: (input.email || '').trim().slice(0, 160),
        village: (input.village || '').trim().slice(0, 120),
        tierId: input.tier.id.slice(0, 80),
        tierName: (input.tier.name.en || input.tier.id).slice(0, 120),
        entryZone: (input.tier.entryZone || 'Main Ground').slice(0, 80),
        eventNight: (input.tier.eventNight.en || '').slice(0, 120),
        unitPrice,
        quantity: qty,
        totalAmount,
        utrReference: (input.utrReference || '').trim().slice(0, 80),
        status: initialStatus,
        source: 'public' as const,
        whatsappSentAt: null,
        whatsappSentBy: '',
        checkedInAt: null,
        checkedInBy: '',
        checkedInByName: '',
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const publicPassPayload = {
        ticketId,
        verificationHash,
        fullName: cleanName,
        maskedPhone: maskIndianPhone(cleanPhone),
        tierId: bookingPayload.tierId,
        tierName: bookingPayload.tierName,
        entryZone: bookingPayload.entryZone,
        eventNight: bookingPayload.eventNight,
        quantity: qty,
        totalAmount,
        status: initialStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const tierExistsInFirestore = Boolean(
        rawPublishedTicketTiers && rawPublishedTicketTiers.some((t) => t.id === input.tier.id)
      );

      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'ticket_bookings', ticketId), bookingPayload);
        batch.set(doc(db, 'public_passes', ticketId), publicPassPayload);
        if (tierExistsInFirestore) {
          batch.update(doc(db, 'cms_ticket_tiers', input.tier.id), {
            bookedCount: increment(qty),
          });
        }
        await batch.commit();

        const createdRecord: TicketBookingRecord = {
          id: ticketId,
          ...bookingPayload,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        if (autoIssue) {
          void triggerAutomatedTicketDelivery({
            booking: createdRecord,
            design: ticketingCfg.design,
            automation: ticketingCfg.automation,
            eventType: 'issued',
          });
        }

        return createdRecord;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `ticket_bookings/${ticketId}`);
      }
    },
    [rawPublishedSite?.ticketing, rawPublishedTicketTiers]
  );

  const issueWalkInTicket = useCallback(
    async (input: WalkInTicketInput): Promise<TicketBookingRecord> => {
      if (!user || !isAuthorizedStaff || isGateScannerOnly) throw new Error('CMS staff authentication required');
      const cleanName = input.fullName.trim().slice(0, 120);
      const cleanPhone = normalizeIndianPhone(input.phone);
      if (cleanName.length < 2) throw new Error('Please enter attendee full name.');
      if (!isValidIndianMobile(cleanPhone)) {
        throw new Error('Please enter a valid 10-digit Indian WhatsApp number.');
      }

      const qty = Math.max(1, Math.min(10, Math.round(Number(input.quantity) || 1)));
      const ticketingCfg = workingDraft.ticketing || getDefaultTicketingConfig();
      const prefix = (ticketingCfg.ticketPrefix || 'MARBS-2027').trim();
      const ticketId = generateUniqueTicketId(prefix);
      const verificationHash = computeTicketHash(ticketId, cleanPhone, input.tier.id);
      const unitPrice = Math.max(0, Math.round(Number(input.tier.price) || 0));
      const totalAmount = unitPrice * qty;
      const actorName = (staffProfile?.displayName || user.displayName || user.email || 'Staff').slice(0, 120);
      const status: TicketBookingStatus = input.markCheckedIn ? 'checked_in' : 'approved';

      const bookingPayload = {
        ticketId,
        verificationHash,
        fullName: cleanName,
        phone: cleanPhone,
        email: (input.email || '').trim().slice(0, 160),
        village: (input.village || '').trim().slice(0, 120),
        tierId: input.tier.id.slice(0, 80),
        tierName: (input.tier.name.en || input.tier.id).slice(0, 120),
        entryZone: (input.tier.entryZone || 'Main Ground').slice(0, 80),
        eventNight: (input.tier.eventNight.en || '').slice(0, 120),
        unitPrice,
        quantity: qty,
        totalAmount,
        utrReference: (input.utrReference || '').trim().slice(0, 80),
        status,
        source: 'walk_in' as const,
        approvedAt: serverTimestamp(),
        approvedBy: user.uid,
        approvedByName: actorName,
        whatsappSentAt: null,
        whatsappSentBy: '',
        whatsappSentByName: '',
        checkedInAt: input.markCheckedIn ? serverTimestamp() : null,
        checkedInBy: input.markCheckedIn ? user.uid : '',
        checkedInByName: input.markCheckedIn ? actorName : '',
        notes: (input.notes || '').trim().slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const publicPassPayload = {
        ticketId,
        verificationHash,
        fullName: cleanName,
        maskedPhone: maskIndianPhone(cleanPhone),
        tierId: bookingPayload.tierId,
        tierName: bookingPayload.tierName,
        entryZone: bookingPayload.entryZone,
        eventNight: bookingPayload.eventNight,
        quantity: qty,
        totalAmount,
        status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const tierExistsInFirestore = allTicketTiers.some((t) => t.id === input.tier.id);

      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'ticket_bookings', ticketId), bookingPayload);
        batch.set(doc(db, 'public_passes', ticketId), publicPassPayload);
        if (tierExistsInFirestore && input.tier.bookedCount + qty <= input.tier.capacity) {
          batch.update(doc(db, 'cms_ticket_tiers', input.tier.id), {
            bookedCount: increment(qty),
          });
        }
        await batch.commit();
        await logActivity(
          'issue_walkin_ticket',
          'tickets',
          `${ticketId} · ${cleanName}`,
          `Issued ${qty}x ${input.tier.name.en} walk-in pass`
        );

        const createdRecord: TicketBookingRecord = {
          id: ticketId,
          ...bookingPayload,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        void triggerAutomatedTicketDelivery({
          booking: createdRecord,
          design: ticketingCfg.design,
          automation: ticketingCfg.automation,
          eventType: 'issued',
        });

        return createdRecord;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `ticket_bookings/${ticketId}`);
      }
    },
    [user, isAuthorizedStaff, isGateScannerOnly, workingDraft.ticketing, staffProfile?.displayName, allTicketTiers, logActivity]
  );

  const approveTicketBooking = useCallback(
    async (booking: TicketBookingRecord): Promise<AutomatedDeliveryResult> => {
      if (!user || !isAuthorizedStaff || isGateScannerOnly) throw new Error('CMS staff authentication required');
      const nextStatus: TicketBookingStatus =
        booking.status === 'checked_in' ? 'checked_in' : 'approved';
      const actorName = (staffProfile?.displayName || user.displayName || user.email || 'Staff').slice(0, 120);
      try {
        await updateDoc(doc(db, 'ticket_bookings', booking.id), {
          status: nextStatus,
          approvedAt: serverTimestamp(),
          approvedBy: user.uid,
          approvedByName: actorName,
          updatedAt: serverTimestamp(),
        });
        await syncPublicPassDoc(booking, nextStatus);
        await logActivity(
          'approve_ticket',
          'tickets',
          `${booking.ticketId} · ${booking.fullName}`,
          `Approved digital pass (${booking.quantity}x ${booking.tierName})`
        );

        const ticketingCfg = workingDraft.ticketing || rawPublishedSite?.ticketing || getDefaultTicketingConfig();
        return await triggerAutomatedTicketDelivery({
          booking: {
            ...booking,
            status: nextStatus,
            approvedBy: user.uid,
            approvedByName: actorName,
          },
          design: ticketingCfg.design,
          automation: ticketingCfg.automation,
          eventType: 'approved',
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `ticket_bookings/${booking.id}`);
      }
    },
    [user, isAuthorizedStaff, isGateScannerOnly, staffProfile?.displayName, syncPublicPassDoc, logActivity, workingDraft.ticketing, rawPublishedSite?.ticketing]
  );

  const markBookingWhatsappSent = useCallback(
    async (booking: TicketBookingRecord) => {
      if (!user || !isAuthorizedStaff || isGateScannerOnly) throw new Error('CMS staff authentication required');
      const nextStatus: TicketBookingStatus =
        booking.status === 'checked_in' ? 'checked_in' : 'sent';
      const actorName = (staffProfile?.displayName || user.displayName || user.email || 'Staff').slice(0, 120);
      try {
        await updateDoc(doc(db, 'ticket_bookings', booking.id), {
          status: nextStatus,
          whatsappSentAt: serverTimestamp(),
          whatsappSentBy: user.uid,
          whatsappSentByName: actorName,
          updatedAt: serverTimestamp(),
        });
        await syncPublicPassDoc(booking, nextStatus);
        await logActivity(
          'send_whatsapp_ticket',
          'tickets',
          `${booking.ticketId} · ${booking.fullName}`,
          `Shared digital pass link via WhatsApp (+91 ${booking.phone})`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `ticket_bookings/${booking.id}`);
      }
    },
    [user, isAuthorizedStaff, isGateScannerOnly, staffProfile?.displayName, syncPublicPassDoc, logActivity]
  );

  const updateTicketBookingStatus = useCallback(
    async (booking: TicketBookingRecord, status: TicketBookingStatus, notes?: string) => {
      if (!user || !isAuthorizedStaff || isGateScannerOnly) throw new Error('CMS staff authentication required');
      try {
        const patch: Record<string, unknown> = {
          status,
          updatedAt: serverTimestamp(),
        };
        if (typeof notes === 'string') {
          patch.notes = notes.trim().slice(0, 300);
        }
        if (status !== 'checked_in' && booking.status === 'checked_in') {
          patch.checkedInAt = null;
          patch.checkedInBy = '';
          patch.checkedInByName = '';
        }
        await updateDoc(doc(db, 'ticket_bookings', booking.id), patch);
        await syncPublicPassDoc(booking, status);
        await logActivity(
          'update_ticket_status',
          'tickets',
          `${booking.ticketId} · ${booking.fullName}`,
          `Status changed: ${booking.status} → ${status}`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `ticket_bookings/${booking.id}`);
      }
    },
    [user, isAuthorizedStaff, isGateScannerOnly, syncPublicPassDoc, logActivity]
  );

  const checkInTicketBooking = useCallback(
    async (booking: TicketBookingRecord) => {
      if (!user || !isAuthorizedStaff) throw new Error('Staff authentication required');
      const actorName = (staffProfile?.displayName || user.displayName || user.email || 'Gate Staff').slice(0, 120);
      try {
        await updateDoc(doc(db, 'ticket_bookings', booking.id), {
          status: 'checked_in',
          checkedInAt: serverTimestamp(),
          checkedInBy: user.uid,
          checkedInByName: actorName,
          updatedAt: serverTimestamp(),
        });
        await syncPublicPassDoc(booking, 'checked_in');
        await logActivity(
          'gate_checkin',
          'gate_scanner',
          `${booking.ticketId} · ${booking.fullName}`,
          `Checked in ${booking.quantity}x ${booking.tierName} at Matia gate`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `ticket_bookings/${booking.id}`);
      }
    },
    [user, isAuthorizedStaff, staffProfile?.displayName, syncPublicPassDoc, logActivity]
  );

  const deleteTicketBooking = useCallback(
    async (booking: TicketBookingRecord) => {
      if (!user || !canPublish) throw new Error('Delete requires Admin role');
      try {
        await deleteDoc(doc(db, 'ticket_bookings', booking.id));
        await deleteDoc(doc(db, 'public_passes', booking.ticketId)).catch(() => {});
        await logActivity(
          'delete_ticket',
          'tickets',
          `${booking.ticketId} · ${booking.fullName}`,
          'Deleted ticket booking record'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `ticket_bookings/${booking.id}`);
      }
    },
    [user, canPublish, logActivity]
  );

  const lookupTicketBooking = useCallback(
    async (queryText: string): Promise<TicketBookingRecord | null> => {
      const parsed = parseTicketQrPayload(queryText);
      if (parsed.ticketId) {
        const local = ticketBookings.find(
          (b) => b.ticketId.toUpperCase() === parsed.ticketId
        );
        if (local) return local;
        try {
          const snap = await getDoc(doc(db, 'ticket_bookings', parsed.ticketId));
          if (snap.exists()) {
            return { id: snap.id, ...(snap.data() as Omit<TicketBookingRecord, 'id'>) };
          }
        } catch {
          // Ignore network fallback error
        }
      }
      if (parsed.phone) {
        const byPhone = ticketBookings.find(
          (b) => normalizeIndianPhone(b.phone) === parsed.phone
        );
        if (byPhone) return byPhone;
      }
      const lower = queryText.trim().toLowerCase();
      if (lower.length >= 2) {
        const fuzzy = ticketBookings.find(
          (b) =>
            b.ticketId.toLowerCase().includes(lower) ||
            b.phone.includes(lower) ||
            b.fullName.toLowerCase().includes(lower)
        );
        if (fuzzy) return fuzzy;
      }
      return null;
    },
    [ticketBookings]
  );

  const isDbSeeded = rawPublishedSite !== null;
  const publishedSite = rawPublishedSite || defaultSite;
  const publishedArtists = isDbSeeded ? (rawPublishedArtists ?? []) : defaultArtists;
  const publishedReels = isDbSeeded ? (rawPublishedReels ?? []) : defaultReels;
  const publishedMoments = isDbSeeded ? (rawPublishedMoments ?? []) : defaultMoments;
  const publishedCommittee = isDbSeeded ? (rawPublishedCommittee ?? []) : defaultCommittee;
  const publishedBlocks = rawPublishedBlocks;
  const publishedTicketTiers =
    rawPublishedTicketTiers && rawPublishedTicketTiers.length > 0
      ? rawPublishedTicketTiers
      : defaultTicketTiers;

  const draftSite = rawDraftSite || publishedSite;

  const hasUnsavedLocalEdits = useMemo(() => {
    const workingDiffs = computeFieldDiffs(
      sanitizeSiteSnapshot(draftSite) as unknown as Record<string, unknown>,
      sanitizeSiteSnapshot(workingDraft) as unknown as Record<string, unknown>
    );
    return workingDiffs.length > 0;
  }, [workingDraft, draftSite]);

  const pendingDraftItemsCount = useMemo(() => {
    return (
      allArtists.filter((i) => i.status === 'draft').length +
      allReels.filter((i) => i.status === 'draft').length +
      allMoments.filter((i) => i.status === 'draft').length +
      allCommittee.filter((i) => i.status === 'draft').length +
      allBlocks.filter((i) => i.status === 'draft').length +
      allTicketTiers.filter((i) => i.status === 'draft').length
    );
  }, [allArtists, allReels, allMoments, allCommittee, allBlocks, allTicketTiers]);

  const draftVsLiveDiffs = useMemo(() => {
    return computeFieldDiffs(
      sanitizeSiteSnapshot(publishedSite) as unknown as Record<string, unknown>,
      sanitizeSiteSnapshot(workingDraft) as unknown as Record<string, unknown>
    );
  }, [workingDraft, publishedSite]);

  const hasUnpublishedChanges = useMemo(() => {
    return pendingDraftItemsCount > 0 || draftVsLiveDiffs.length > 0;
  }, [pendingDraftItemsCount, draftVsLiveDiffs.length]);

  const value = useMemo<CmsContextValue>(
    () => ({
      user,
      authLoading,
      signingIn,
      staffProfile,
      staffRole,
      isAuthorizedStaff,
      isGateScannerOnly,
      isSuperAdmin,
      canPublish,
      canManageUsers,
      signInWithGoogle,
      signOutUser,
      publishedSite,
      publishedArtists,
      publishedReels,
      publishedMoments,
      publishedCommittee,
      publishedBlocks,
      publishedTicketTiers,
      isDbSeeded,
      publicLoaded,
      siteResolved,
      draftSite,
      workingDraft,
      setWorkingDraft,
      hasUnsavedLocalEdits,
      hasUnpublishedChanges,
      pendingDraftItemsCount,
      draftVsLiveDiffs,
      allArtists,
      allReels,
      allMoments,
      allCommittee,
      allBlocks,
      allTicketTiers,
      ticketBookings,
      mediaLibrary,
      adminUsers,
      adminInvites,
      activityLogs,
      revisions,
      seeding,
      saving,
      seedDatabaseIfEmpty,
      saveDraftSite,
      discardDraftChanges,
      publishDraftSite,
      restoreRevision,
      deleteRevision,
      deleteAllRevisions,
      computeSnapshotDiffs,
      saveArtist,
      deleteArtist,
      reorderArtists,
      saveReel,
      deleteReel,
      reorderReels,
      saveMoment,
      deleteMoment,
      reorderMoments,
      saveCommitteeMember,
      deleteCommitteeMember,
      reorderCommittee,
      saveCustomBlock,
      deleteCustomBlock,
      reorderCustomBlocks,
      saveTicketTier,
      deleteTicketTier,
      reorderTicketTiers,
      seedDefaultTicketTiers,
      submitPublicTicketBooking,
      issueWalkInTicket,
      approveTicketBooking,
      markBookingWhatsappSent,
      updateTicketBookingStatus,
      checkInTicketBooking,
      deleteTicketBooking,
      lookupTicketBooking,
      addMediaAsset,
      updateMediaAsset,
      deleteMediaAsset,
      inviteAdminUser,
      updateAdminUserRecord,
      removeAdminUserRecord,
      removeAdminInviteRecord,
    }),
    [
      user,
      authLoading,
      signingIn,
      staffProfile,
      staffRole,
      isAuthorizedStaff,
      isGateScannerOnly,
      isSuperAdmin,
      canPublish,
      canManageUsers,
      signInWithGoogle,
      signOutUser,
      publishedSite,
      publishedArtists,
      publishedReels,
      publishedMoments,
      publishedCommittee,
      publishedBlocks,
      publishedTicketTiers,
      isDbSeeded,
      publicLoaded,
      siteResolved,
      draftSite,
      workingDraft,
      hasUnsavedLocalEdits,
      hasUnpublishedChanges,
      pendingDraftItemsCount,
      draftVsLiveDiffs,
      allArtists,
      allReels,
      allMoments,
      allCommittee,
      allBlocks,
      allTicketTiers,
      ticketBookings,
      mediaLibrary,
      adminUsers,
      adminInvites,
      activityLogs,
      revisions,
      seeding,
      saving,
      seedDatabaseIfEmpty,
      saveDraftSite,
      discardDraftChanges,
      publishDraftSite,
      restoreRevision,
      deleteRevision,
      deleteAllRevisions,
      computeSnapshotDiffs,
      saveArtist,
      deleteArtist,
      reorderArtists,
      saveReel,
      deleteReel,
      reorderReels,
      saveMoment,
      deleteMoment,
      reorderMoments,
      saveCommitteeMember,
      deleteCommitteeMember,
      reorderCommittee,
      saveCustomBlock,
      deleteCustomBlock,
      reorderCustomBlocks,
      saveTicketTier,
      deleteTicketTier,
      reorderTicketTiers,
      seedDefaultTicketTiers,
      submitPublicTicketBooking,
      issueWalkInTicket,
      approveTicketBooking,
      markBookingWhatsappSent,
      updateTicketBookingStatus,
      checkInTicketBooking,
      deleteTicketBooking,
      lookupTicketBooking,
      addMediaAsset,
      updateMediaAsset,
      deleteMediaAsset,
      inviteAdminUser,
      updateAdminUserRecord,
      removeAdminUserRecord,
      removeAdminInviteRecord,
    ]
  );

  return <CmsContext.Provider value={value}>{children}</CmsContext.Provider>;
}

export function useCms(): CmsContextValue {
  const ctx = useContext(CmsContext);
  if (!ctx) throw new Error('useCms must be used within CmsProvider');
  return ctx;
}
