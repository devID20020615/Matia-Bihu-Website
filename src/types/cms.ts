import {
  ARTISTS,
  COMMITTEE,
  IMAGES,
  INSTAGRAM_REELS,
  LocalizedText,
  MOMENTS,
  NEXT_BOHAG_ISO,
  SANMILANI_CONTACT,
  STATS,
  UI_COPY,
} from '../data/festivalData';

export type ContentStatus = 'published' | 'draft' | 'archived';
export type AdminRole = 'super_admin' | 'admin' | 'editor';
export type MotifType = 'dhol' | 'jaapi' | 'kopou' | 'xorai';
export type ToneType = 'muga' | 'crimson' | 'stage';
export type SocialIconKey = 'instagram' | 'whatsapp' | 'youtube' | 'facebook' | 'twitter' | 'globe' | 'mail';
export type SectionKey =
  | 'hero'
  | 'story'
  | 'artists'
  | 'reels'
  | 'moments'
  | 'custom_blocks'
  | 'committee'
  | 'faq'
  | 'footer';

export interface FaqItemConfig {
  id: string;
  question: LocalizedText;
  answer: LocalizedText;
  visible: boolean;
}

export interface FaqSectionConfig {
  chapterLabel: LocalizedText;
  headingPrefix: LocalizedText;
  headingItalic: LocalizedText;
  items: FaqItemConfig[];
}

export interface NavItemConfig {
  id: string;
  label: LocalizedText;
  href: string;
  visible: boolean;
}

export interface SectionLayoutConfig {
  id: string;
  key: SectionKey;
  label: string;
  visible: boolean;
  order: number;
}

export interface SocialPlatformConfig {
  id: string;
  name: string;
  icon: SocialIconKey;
  handle: string;
  url: string;
  visible: boolean;
  showInFooter: boolean;
  whatsappMessage?: LocalizedText;
}

export interface ThemeColorsConfig {
  bg: string;
  surface: string;
  ink: string;
  mute: string;
  crimson: string;
  gold: string;
}

export interface AppearanceConfig {
  light: ThemeColorsConfig;
  dark: ThemeColorsConfig;
  fontPreset: 'heritage' | 'classic' | 'modern';
  defaultTheme: 'light' | 'dark';
  features: {
    showKopouPetals: boolean;
    showJaapiMedallions: boolean;
    showGamosaDividers: boolean;
    showHeroMarquee: boolean;
    showCountdown: boolean;
    enableUpiDonations: boolean;
    enableThemeToggle: boolean;
    enableLanguageToggle: boolean;
  };
}

export interface StatConfig {
  id: string;
  value: number;
  suffix: LocalizedText;
  label: LocalizedText;
  detail: LocalizedText;
}

export interface AnnouncementBarConfig {
  enabled: boolean;
  text: LocalizedText;
  linkLabel: LocalizedText;
  linkUrl: string;
  dismissible: boolean;
}

export interface PromoPopupConfig {
  enabled: boolean;
  kicker: LocalizedText;
  title: LocalizedText;
  body: LocalizedText;
  ctaLabel: LocalizedText;
  ctaUrl: string;
  imageUrl: string;
}

export interface SiteStateData {
  version: number;
  brand: LocalizedText;
  logoUrl: string;
  hero: {
    line1: string;
    line2: string;
    location: LocalizedText;
    countdownIso: string;
    countdownLabel: LocalizedText;
    backgroundImage: string;
    overlayOpacity?: number;
    bottomFadeOpacity?: number;
  };
  story: {
    chapterLabel: LocalizedText;
    leadStart: LocalizedText;
    leadItalic: LocalizedText;
    secondaryNote: LocalizedText;
    featuredImage: string;
    figCaption: LocalizedText;
    stats: StatConfig[];
  };
  artistsSection: {
    chapterLabel: LocalizedText;
    headingPrefix: LocalizedText;
    headingItalic: LocalizedText;
    hint: LocalizedText;
    andManyMore: LocalizedText;
    andManyMoreNote: LocalizedText;
  };
  momentsSection: {
    chapterLabel: LocalizedText;
    headingPrefix: LocalizedText;
    headingItalic: LocalizedText;
    reelsTitle: LocalizedText;
    reelsHandle: string;
    stillsHeading: LocalizedText;
  };
  committeeSection: {
    chapterLabel: LocalizedText;
    headingPrefix: LocalizedText;
    headingItalic: LocalizedText;
    subtitle: LocalizedText;
  };
  footer: {
    kicker: LocalizedText;
    headingPrefix: LocalizedText;
    headingItalic: LocalizedText;
    headingSuffix: LocalizedText;
    copyright: LocalizedText;
    place: LocalizedText;
    established: LocalizedText;
    faq?: FaqSectionConfig;
  };
  appearance: AppearanceConfig;
  navigation: NavItemConfig[];
  sections: SectionLayoutConfig[];
  socialPlatforms: SocialPlatformConfig[];
  donation: {
    upiId: string;
    payeeName: string;
    suggestedAmounts: number[];
    title: LocalizedText;
    subtitle: LocalizedText;
    ctaLabel: LocalizedText;
  };
  announcementBar: AnnouncementBarConfig;
  promoPopup: PromoPopupConfig;
  updatedAt?: unknown;
  updatedBy?: string;
  updatedByEmail?: string;
}

export interface CmsArtistRecord {
  id: string;
  name: LocalizedText;
  role: LocalizedText;
  highlight: LocalizedText;
  image: string;
  motif: MotifType;
  tone: ToneType;
  status: ContentStatus;
  visible: boolean;
  order: number;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface CmsReelRecord {
  id: string;
  shortcode: string;
  url: string;
  platform: 'instagram' | 'youtube' | 'facebook';
  caption: LocalizedText;
  fallbackImage: string;
  status: ContentStatus;
  visible: boolean;
  order: number;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface CmsMomentRecord {
  id: string;
  frameNo: string;
  caption: LocalizedText;
  location: LocalizedText;
  year: number;
  aspectRatio: string;
  layoutSpan: string;
  image: string;
  motif: MotifType;
  tone: ToneType;
  status: ContentStatus;
  visible: boolean;
  order: number;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface CmsCommitteeRecord {
  id: string;
  name: LocalizedText;
  role: LocalizedText;
  wing: LocalizedText;
  status: ContentStatus;
  visible: boolean;
  order: number;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface CmsCustomBlockRecord {
  id: string;
  kicker: LocalizedText;
  title: LocalizedText;
  body: LocalizedText;
  ctaLabel: LocalizedText;
  ctaUrl: string;
  image: string;
  status: ContentStatus;
  visible: boolean;
  order: number;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface CmsMediaRecord {
  id: string;
  name: string;
  mediaType: 'image' | 'video';
  category: 'hero' | 'artists' | 'moments' | 'banners' | 'general';
  url: string;
  alt: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt?: unknown;
  uploadedBy?: string;
}

export interface AdminUserRecord {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string;
  role: AdminRole;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface AdminInviteRecord {
  id: string;
  email: string;
  displayName: string;
  phone?: string;
  role: AdminRole;
  active: boolean;
  invitedBy: string;
  createdAt?: unknown;
}

export interface ActivityChangeDiff {
  field: string;
  before: string;
  after: string;
}

export interface ActivityLogRecord {
  id: string;
  action: string;
  module: string;
  targetTitle: string;
  details: string;
  changes?: ActivityChangeDiff[];
  actorUid: string;
  actorEmail: string;
  actorName?: string;
  actorRole: AdminRole;
  timestamp?: unknown;
}

export interface SiteRevisionRecord {
  id: string;
  label: string;
  snapshot: SiteStateData;
  publishedBy: string;
  publishedByEmail: string;
  createdAt?: unknown;
}

export function getDefaultSiteState(): SiteStateData {
  return {
    version: 1,
    brand: { ...UI_COPY.brand },
    logoUrl: IMAGES.officialLogo,
    hero: {
      line1: 'মাটিয়া আঞ্চলিক',
      line2: 'ৰঙালী বিহু সন্মিলনী',
      location: { ...UI_COPY.hero.location },
      countdownIso: NEXT_BOHAG_ISO,
      countdownLabel: { ...UI_COPY.hero.countdownLabel },
      backgroundImage: IMAGES.heroStage,
      overlayOpacity: 50,
      bottomFadeOpacity: 85,
    },
    story: {
      chapterLabel: { ...UI_COPY.story.chapterLabel },
      leadStart: { ...UI_COPY.story.leadStart },
      leadItalic: { ...UI_COPY.story.leadItalic },
      secondaryNote: { ...UI_COPY.story.secondaryNote },
      featuredImage: IMAGES.mainStageCrowd,
      figCaption: { ...UI_COPY.story.figCaption },
      stats: STATS.map((s, idx) => ({
        id: `stat-${idx + 1}`,
        value: s.value,
        suffix: s.suffix ? { ...s.suffix } : { en: '+', as: '+' },
        label: { ...s.label },
        detail: { ...s.detail },
      })),
    },
    artistsSection: {
      chapterLabel: { ...UI_COPY.artists.chapterLabel },
      headingPrefix: { ...UI_COPY.artists.headingPrefix },
      headingItalic: { ...UI_COPY.artists.headingItalic },
      hint: { ...UI_COPY.artists.hint },
      andManyMore: { ...UI_COPY.artists.andManyMore },
      andManyMoreNote: { ...UI_COPY.artists.andManyMoreNote },
    },
    momentsSection: {
      chapterLabel: { ...UI_COPY.moments.chapterLabel },
      headingPrefix: { ...UI_COPY.moments.headingPrefix },
      headingItalic: { ...UI_COPY.moments.headingItalic },
      reelsTitle: { ...UI_COPY.moments.reelsTitle },
      reelsHandle: UI_COPY.moments.reelsHandle,
      stillsHeading: { ...UI_COPY.moments.stillsHeading },
    },
    committeeSection: {
      chapterLabel: { ...UI_COPY.committee.chapterLabel },
      headingPrefix: { ...UI_COPY.committee.headingPrefix },
      headingItalic: { ...UI_COPY.committee.headingItalic },
      subtitle: { ...UI_COPY.committee.subtitle },
    },
    footer: {
      kicker: { ...UI_COPY.footer.kicker },
      headingPrefix: { ...UI_COPY.footer.headingPrefix },
      headingItalic: { ...UI_COPY.footer.headingItalic },
      headingSuffix: { ...UI_COPY.footer.headingSuffix },
      copyright: { ...UI_COPY.footer.copyright },
      place: { ...UI_COPY.footer.place },
      established: { ...UI_COPY.footer.established },
      faq: {
        chapterLabel: { ...UI_COPY.faq.chapterLabel },
        headingPrefix: { ...UI_COPY.faq.headingPrefix },
        headingItalic: { ...UI_COPY.faq.headingItalic },
        items: UI_COPY.faq.items.map((item) => ({
          id: item.id,
          question: { ...item.question },
          answer: { ...item.answer },
          visible: true,
        })),
      },
    },
    appearance: {
      light: {
        bg: '#f2ebd9',
        surface: '#e8dec6',
        ink: '#1c100c',
        mute: '#6b5b4e',
        crimson: '#8a151e',
        gold: '#b98a2e',
      },
      dark: {
        bg: '#140d0b',
        surface: '#1f1512',
        ink: '#efe5ce',
        mute: '#a89987',
        crimson: '#da5b63',
        gold: '#d3a347',
      },
      fontPreset: 'heritage',
      defaultTheme: 'light',
      features: {
        showKopouPetals: true,
        showJaapiMedallions: true,
        showGamosaDividers: true,
        showHeroMarquee: true,
        showCountdown: true,
        enableUpiDonations: true,
        enableThemeToggle: true,
        enableLanguageToggle: true,
      },
    },
    navigation: [
      { id: 'nav-story', label: { ...UI_COPY.nav.story }, href: '#about', visible: true },
      { id: 'nav-artists', label: { ...UI_COPY.nav.artists }, href: '#artists', visible: true },
      { id: 'nav-moments', label: { ...UI_COPY.nav.moments }, href: '#moments', visible: true },
      { id: 'nav-committee', label: { ...UI_COPY.nav.committee }, href: '#team', visible: true },
      { id: 'nav-contact', label: { ...UI_COPY.nav.contact }, href: '#contact', visible: true },
    ],
    sections: [
      { id: 'sec-hero', key: 'hero', label: 'Hero Stage', visible: true, order: 0 },
      { id: 'sec-story', key: 'story', label: 'The Story & Heritage Stats', visible: true, order: 1 },
      { id: 'sec-artists', key: 'artists', label: 'Hosted Artists Roster', visible: true, order: 2 },
      { id: 'sec-reels', key: 'reels', label: 'Instagram Reels Carousel', visible: true, order: 3 },
      { id: 'sec-moments', key: 'moments', label: 'Moments Photographic Archive', visible: true, order: 4 },
      { id: 'sec-blocks', key: 'custom_blocks', label: 'Custom Notices & Blocks', visible: true, order: 5 },
      { id: 'sec-committee', key: 'committee', label: 'Organizing Committee', visible: true, order: 6 },
      { id: 'sec-faq', key: 'faq', label: 'Frequently Asked Questions (FAQ)', visible: true, order: 7 },
      { id: 'sec-footer', key: 'footer', label: 'Night Stage Footer & Contact', visible: true, order: 8 },
    ],
    socialPlatforms: [
      {
        id: 'soc-instagram',
        name: 'Instagram',
        icon: 'instagram',
        handle: '@matiaanchalikrongalibihu',
        url: SANMILANI_CONTACT.instagramUrl,
        visible: true,
        showInFooter: true,
      },
      {
        id: 'soc-whatsapp',
        name: 'WhatsApp',
        icon: 'whatsapp',
        handle: SANMILANI_CONTACT.whatsappNumber,
        url: `https://wa.me/${SANMILANI_CONTACT.whatsappNumber}`,
        visible: true,
        showInFooter: true,
        whatsappMessage: { ...SANMILANI_CONTACT.whatsappMessage },
      },
    ],
    donation: {
      upiId: SANMILANI_CONTACT.upiId,
      payeeName: SANMILANI_CONTACT.payeeName,
      suggestedAmounts: [...SANMILANI_CONTACT.suggestedAmounts],
      title: { ...UI_COPY.donation.title },
      subtitle: { ...UI_COPY.donation.subtitle },
      ctaLabel: { ...UI_COPY.footer.donate },
    },
    announcementBar: {
      enabled: false,
      text: {
        en: '51st Matia Anchalik Rongali Bihu Sanmilani — Cultural Night registrations & passes open soon.',
        as: '৫১ সংখ্যক মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনী — সাংস্কৃতিক সন্ধিয়াৰ প্ৰস্তুতি চলি আছে।',
      },
      linkLabel: { en: 'Contact Committee', as: 'যোগাযোগ কৰক' },
      linkUrl: '#contact',
      dismissible: true,
    },
    promoPopup: {
      enabled: false,
      kicker: { en: 'Bohag Bihu Invitation', as: 'বহাগ বিহুৰ নিমন্ত্ৰণ' },
      title: {
        en: 'Welcome to the 51st Matia Rongali Bihu',
        as: '৫১ সংখ্যক মাটিয়া ৰঙালী বিহুলৈ স্বাগতম',
      },
      body: {
        en: 'Join our open-sky spring celebration in Matia, Goalpara with Husori blessings, Bihu Kunwori competitions, and musical evenings.',
        as: 'হুঁচৰি, বিহু কুঁৱৰী প্ৰতিযোগিতা আৰু সাংস্কৃতিক সন্ধিয়াৰ আনন্দ ল’বলৈ মাটিয়াৰ মুকলি মঞ্চলৈ সাদৰে নিমন্ত্ৰণ।',
      },
      ctaLabel: { en: 'Explore Program', as: 'কাৰ্যসূচী চাওক' },
      ctaUrl: '#about',
      imageUrl: IMAGES.heroStage,
    },
  };
}

export function getDefaultArtists(): CmsArtistRecord[] {
  return ARTISTS.map((a, idx) => ({
    id: a.id,
    name: { ...a.name },
    role: { ...a.role },
    highlight: { ...a.highlight },
    image: a.image ?? '',
    motif: a.motif,
    tone: a.tone,
    status: 'published',
    visible: true,
    order: idx,
  }));
}

export function getDefaultReels(): CmsReelRecord[] {
  return INSTAGRAM_REELS.map((r, idx) => ({
    id: r.id,
    shortcode: r.shortcode,
    url: r.url,
    platform: 'instagram',
    caption: { ...r.caption },
    fallbackImage: r.fallbackImage,
    status: 'published',
    visible: true,
    order: idx,
  }));
}

export function getDefaultMoments(): CmsMomentRecord[] {
  return MOMENTS.map((m, idx) => ({
    id: m.id,
    frameNo: m.frameNo,
    caption: { ...m.caption },
    location: { ...m.location },
    year: m.year,
    aspectRatio: m.aspectRatio,
    layoutSpan: m.layoutSpan,
    image: m.image ?? '',
    motif: m.motif ?? 'xorai',
    tone: m.tone,
    status: 'published',
    visible: true,
    order: idx,
  }));
}

export function getDefaultCommittee(): CmsCommitteeRecord[] {
  return COMMITTEE.map((c, idx) => ({
    id: c.id,
    name: { ...c.name },
    role: { ...c.role },
    wing: { ...c.wing },
    status: 'published',
    visible: true,
    order: idx,
  }));
}

export function extractInstagramShortcode(inputUrl: string): string {
  const trimmed = inputUrl.trim();
  const match = trimmed.match(/instagram\.com\/(?:p|reel|reels|tv)\/([a-zA-Z0-9_\-]+)/i);
  if (match && match[1]) return match[1];
  if (/^[a-zA-Z0-9_\-]{5,40}$/.test(trimmed)) return trimmed;
  return '';
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
