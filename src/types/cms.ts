import {
  ARTISTS,
  COMMITTEE,
  DEFAULT_STORY_YOUTUBE_EMBED,
  IMAGES,
  INSTAGRAM_REELS,
  LocalizedText,
  MOMENTS,
  NEXT_BOHAG_ISO,
  SANMILANI_CONTACT,
  STATS,
  UI_COPY,
} from '../data/festivalData';

export { DEFAULT_STORY_YOUTUBE_EMBED };

export function extractYouTubeEmbedUrl(rawInput: string | undefined | null): string | null {
  if (!rawInput || typeof rawInput !== 'string') return null;
  let candidate = rawInput.trim();
  if (!candidate) return null;

  // 1. If the user pasted one or more <iframe ... src="..."> tags, extract the first src attribute
  const iframeSrcMatch = candidate.match(/<iframe[^>]*\bsrc=["']([^"']+)["']/i);
  if (iframeSrcMatch && iframeSrcMatch[1]) {
    candidate = iframeSrcMatch[1].trim().replace(/&amp;/g, '&');
  }

  // 2. Check if candidate is already a YouTube embed URL
  const embedMatch = candidate.match(
    /^https?:\/\/(?:www\.)?youtube(?:-nocookie)?\.com\/embed\/([a-zA-Z0-9_-]{6,})(?:\?([^\s"'<>]*))?/i
  );
  if (embedMatch) {
    const videoId = embedMatch[1];
    const query = embedMatch[2] ? `?${embedMatch[2]}` : '';
    return `https://www.youtube.com/embed/${videoId}${query}`;
  }

  // 3. Check standard youtube.com/watch?v=...
  try {
    if (/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\//i.test(candidate)) {
      const urlObj = new URL(candidate);
      let videoId = '';
      if (urlObj.hostname.includes('youtu.be')) {
        videoId = urlObj.pathname.replace(/^\/+/, '').split('/')[0] || '';
      } else if (urlObj.pathname.startsWith('/watch')) {
        videoId = urlObj.searchParams.get('v') || '';
      } else if (
        urlObj.pathname.startsWith('/shorts/') ||
        urlObj.pathname.startsWith('/live/') ||
        urlObj.pathname.startsWith('/embed/')
      ) {
        const parts = urlObj.pathname.split('/').filter(Boolean);
        videoId = parts[1] || '';
      }
      if (videoId && /^[a-zA-Z0-9_-]{6,}$/.test(videoId)) {
        const si = urlObj.searchParams.get('si');
        return `https://www.youtube.com/embed/${videoId}${si ? `?si=${encodeURIComponent(si)}` : ''}`;
      }
    }
  } catch {
    // Not a valid URL
  }

  return null;
}

export function normalizeStoryMediaInput(rawInput: string): string {
  const yt = extractYouTubeEmbedUrl(rawInput);
  if (yt) return yt;
  const iframeSrcMatch = rawInput.match(/<iframe[^>]*\bsrc=["']([^"']+)["']/i);
  if (iframeSrcMatch && iframeSrcMatch[1]) {
    return iframeSrcMatch[1].trim().replace(/&amp;/g, '&');
  }
  return rawInput;
}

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
  | 'tickets'
  | 'custom_blocks'
  | 'committee'
  | 'faq'
  | 'footer';

export type TicketBookingStatus = 'pending' | 'approved' | 'sent' | 'checked_in' | 'cancelled';

export type TicketWebhookProvider = 'generic' | 'wati' | 'interakt' | 'aisensy' | 'meta_cloud';

export interface TicketAutomationConfig {
  emailEnabled: boolean;
  webhookEnabled: boolean;
  webhookUrl: string;
  webhookProvider: TicketWebhookProvider;
  replyToEmail: string;
}

export interface TicketDesignConfig {
  eventTitle: string;
  eventSubtitle: string;
  eventDate: string;
  gateTime: string;
  venue: string;
  footerNote: string;
  featuredArtistName: string;
  featuredArtistNight: string;
  singerPhotoUrl: string;
  singerPhotoFit: 'cover' | 'contain';
  singerPhotoPosX: number; // 0-100
  singerPhotoPosY: number; // 0-100
  logoUrl: string;
  bgFrom: string;
  bgTo: string;
  accentColor: string;
  badgeColor: string;
  textColor: string;
  showLogo: boolean;
  showSingerPhoto: boolean;
  showBarcode: boolean;
  showPrice: boolean;
}

export interface TicketingConfig {
  bookingOpen: boolean;
  autoIssueEnabled: boolean;
  closedMessage: LocalizedText;
  chapterLabel: LocalizedText;
  headingPrefix: LocalizedText;
  headingItalic: LocalizedText;
  subtitle: LocalizedText;
  ticketPrefix: string;
  automation: TicketAutomationConfig;
  design: TicketDesignConfig;
}

export interface CmsTicketTierRecord {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  price: number; // 0 = Free Entry
  entryZone: string;
  eventNight: LocalizedText;
  perks: string[];
  capacity: number;
  bookedCount: number;
  badgeColor: string;
  featured: boolean;
  status: ContentStatus;
  visible: boolean;
  order: number;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface TicketBookingRecord {
  id: string;
  ticketId: string;
  verificationHash: string;
  fullName: string;
  phone: string; // 10-digit normalized Indian mobile number
  email: string;
  village: string;
  tierId: string;
  tierName: string;
  entryZone: string;
  eventNight: string;
  unitPrice: number;
  quantity: number;
  totalAmount: number;
  utrReference: string;
  status: TicketBookingStatus;
  source: 'public' | 'walk_in';
  approvedAt?: unknown;
  approvedBy?: string;
  approvedByName?: string;
  whatsappSentAt?: unknown;
  whatsappSentBy?: string;
  whatsappSentByName?: string;
  checkedInAt?: unknown;
  checkedInBy?: string;
  checkedInByName?: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicTicketPassRecord {
  id: string;
  ticketId: string;
  verificationHash: string;
  fullName: string;
  maskedPhone: string;
  tierId: string;
  tierName: string;
  entryZone: string;
  eventNight: string;
  quantity: number;
  totalAmount: number;
  status: TicketBookingStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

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
    showLiveVisitorBadge: boolean;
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
  ticketing?: TicketingConfig;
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
  videoUrl?: string;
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

export type VisitorDeviceType = 'Mobile' | 'Desktop';

export type TrafficReferrerSource =
  | 'WhatsApp'
  | 'Facebook'
  | 'Instagram'
  | 'Google Search'
  | 'Direct';

export interface PresenceVisitor {
  sessionId: string;
  path: string;
  device: VisitorDeviceType;
  joinedAt?: unknown;
  lastSeen?: unknown;
}

export interface PageViewRecord {
  id: string;
  timestamp?: unknown;
  dateKey: string;
  monthKey: string;
  yearKey: string;
  pagePath: string;
  deviceType: VisitorDeviceType;
  referrer: TrafficReferrerSource;
}

export interface TrafficBucketRecord {
  id: string;
  periodKey: string;
  count: number;
  mobile: number;
  desktop: number;
  dateKey?: string;
  monthKey?: string;
  yearKey?: string;
  updatedAt?: unknown;
}

export interface TrafficSummaryRecord {
  totalViews: number;
  lastUpdated?: unknown;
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
      featuredImage: DEFAULT_STORY_YOUTUBE_EMBED,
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
        showLiveVisitorBadge: false,
      },
    },
    navigation: [
      { id: 'nav-story', label: { ...UI_COPY.nav.story }, href: '#about', visible: true },
      { id: 'nav-artists', label: { ...UI_COPY.nav.artists }, href: '#artists', visible: true },
      { id: 'nav-moments', label: { ...UI_COPY.nav.moments }, href: '#moments', visible: true },
      { id: 'nav-tickets', label: { en: 'Tickets', as: 'পাছ / টিকট' }, href: '#tickets', visible: true },
      { id: 'nav-committee', label: { ...UI_COPY.nav.committee }, href: '#team', visible: true },
      { id: 'nav-contact', label: { ...UI_COPY.nav.contact }, href: '#contact', visible: true },
    ],
    sections: [
      { id: 'sec-hero', key: 'hero', label: 'Hero Stage', visible: true, order: 0 },
      { id: 'sec-story', key: 'story', label: 'The Story & Heritage Stats', visible: true, order: 1 },
      { id: 'sec-artists', key: 'artists', label: 'Hosted Artists Roster', visible: true, order: 2 },
      { id: 'sec-reels', key: 'reels', label: 'Instagram Reels Carousel', visible: true, order: 3 },
      { id: 'sec-moments', key: 'moments', label: 'Moments Photographic Archive', visible: true, order: 4 },
      { id: 'sec-tickets', key: 'tickets', label: 'Event Passes & Ticket Booking', visible: true, order: 5 },
      { id: 'sec-blocks', key: 'custom_blocks', label: 'Custom Notices & Blocks', visible: true, order: 6 },
      { id: 'sec-committee', key: 'committee', label: 'Organizing Committee', visible: true, order: 7 },
      { id: 'sec-faq', key: 'faq', label: 'Frequently Asked Questions (FAQ)', visible: true, order: 8 },
      { id: 'sec-footer', key: 'footer', label: 'Night Stage Footer & Contact', visible: true, order: 9 },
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
    ticketing: getDefaultTicketingConfig(),
  };
}

export function getDefaultTicketingConfig(): TicketingConfig {
  const defaultArtistPhoto = ARTISTS[0]?.image || IMAGES.heroStage;
  return {
    bookingOpen: true,
    closedMessage: {
      en: 'Online pass requests are currently closed. Please check with the Matia Bihu Committee desk at the festival ground.',
      as: 'অনলাইন পাছ অনুৰোধ বৰ্তমান বন্ধ আছে। অনুগ্ৰহ কৰি মাটিয়া বিহু সমিতিৰ কাৰ্যালয়ত যোগাযোগ কৰক।',
    },
    chapterLabel: {
      en: 'OFFICIAL PASSES',
      as: 'সাংস্কৃতিক সন্ধিয়াৰ পাছ',
    },
    headingPrefix: {
      en: 'Reserve Your',
      as: 'সংগ্ৰহ কৰক আপোনাৰ',
    },
    headingItalic: {
      en: 'Festival Pass',
      as: 'বিহু সন্ধিয়াৰ পাছ',
    },
    subtitle: {
      en: 'Request verified digital e-ticket passes for the 51st Matia Anchalik Rongali Bihu Sanmilani cultural evenings. Confirmed QR passes are delivered directly on WhatsApp.',
      as: '৫১ সংখ্যক মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনীৰ সাংস্কৃতিক সন্ধিয়াৰ বাবে ডিজিটেল ই-টিকট অনুৰোধ কৰক। নিশ্চিত হোৱা কিউ-আৰ পাছ পোনে পোনে হোৱাটছএপত প্ৰেৰণ কৰা হ’ব।',
    },
    ticketPrefix: 'MARBS-2027',
    autoIssueEnabled: true,
    automation: {
      emailEnabled: false,
      webhookEnabled: false,
      webhookUrl: '',
      webhookProvider: 'generic',
      replyToEmail: '',
    },
    design: {
      eventTitle: 'Matia Anchalik Rongali Bihu Sanmilani',
      eventSubtitle: '51ST CULTURAL NIGHT · OFFICIAL E-TICKET',
      eventDate: '16–18 April 2027',
      gateTime: '5:30 PM IST',
      venue: 'Matia Open-Sky Stage, Goalpara, Assam',
      footerNote: 'Present this QR pass at the Matia Entry Gate for single-scan verification. Keep your screen brightness high.',
      featuredArtistName: 'Papon & Star Cultural Lineup',
      featuredArtistNight: 'GRAND BOHAG MUSICAL NIGHT',
      singerPhotoUrl: defaultArtistPhoto,
      singerPhotoFit: 'cover',
      singerPhotoPosX: 50,
      singerPhotoPosY: 24,
      logoUrl: IMAGES.officialLogo,
      bgFrom: '#170d0b',
      bgTo: '#2c1310',
      accentColor: '#d3a347',
      badgeColor: '#8a151e',
      textColor: '#efe5ce',
      showLogo: true,
      showSingerPhoto: true,
      showBarcode: true,
      showPrice: true,
    },
  };
}

export function getDefaultTicketTiers(): CmsTicketTierRecord[] {
  return [
    {
      id: 'tier-general-entry',
      name: { en: 'General Entry', as: 'সাধাৰণ প্ৰৱেশ পাছ' },
      description: {
        en: 'Open-sky festival ground standing & lawn access for Bihu dances, Husori, and the evening musical concert.',
        as: 'বিহু নৃত্য, হুঁচৰি আৰু সাংস্কৃতিক সন্ধিয়াৰ মুকলি মঞ্চ উপভোগৰ বাবে সাধাৰণ প্ৰৱেশ।',
      },
      price: 0,
      entryZone: 'Gate B · Open Lawn',
      eventNight: { en: '16–18 April 2027 · All Nights', as: '১৬–১৮ এপ্ৰিল ২০২৭ · সকলো নিশা' },
      perks: [
        'Verified QR digital pass on WhatsApp',
        'Access to Open-Sky Main Stage & Cultural Ground',
        'Fast-track QR scan at Gate B',
      ],
      capacity: 1000,
      bookedCount: 0,
      badgeColor: '#5c4b3b',
      featured: false,
      status: 'published',
      visible: true,
      order: 0,
    },
    {
      id: 'tier-vip-front-row',
      name: { en: 'VIP Front Row', as: 'ভি-আই-পি সন্মুখৰ আসন' },
      description: {
        en: 'Reserved cushioned seating closest to the Matia main stage with dedicated priority lane entry and traditional welcome.',
        as: 'মঞ্চৰ একেবাৰে সন্মুখত সংৰক্ষিত আসন আৰু পৃথক ভি-আই-পি প্ৰৱেশ দ্বাৰ।',
      },
      price: 499,
      entryZone: 'Gate A · VIP Front Row',
      eventNight: { en: '18 April 2027 · Grand Finale Night', as: '১৮ এপ্ৰিল ২০২৭ · সামৰণি সাংস্কৃতিক নিশা' },
      perks: [
        'Guaranteed front-row reserved seating facing the stage',
        'Priority QR entry lane at Gate A (no queue)',
        'Official commemorative Gamosa & hospitality badge',
        'Dedicated VIP parking assistance near Matia ground',
      ],
      capacity: 150,
      bookedCount: 0,
      badgeColor: '#8a151e',
      featured: true,
      status: 'published',
      visible: true,
      order: 1,
    },
    {
      id: 'tier-family-pass',
      name: { en: 'Family Enclosure Pass', as: 'পৰিয়ালৰ সংৰক্ষিত পাছ' },
      description: {
        en: 'Comfortable seated enclosure designed for elders and families enjoying the full Bohag Bihu cultural evening together.',
        as: 'জ্যেষ্ঠ নাগৰিক আৰু পৰিয়ালৰ সদস্যসকলৰ বাবে আৰামদায়ক সংৰক্ষিত আসন।',
      },
      price: 299,
      entryZone: 'Gate A · Family Gallery',
      eventNight: { en: '17–18 April 2027 · Cultural Evenings', as: '১৭–১৮ এপ্ৰিল ২০২৭ · সাংস্কৃতিক সন্ধিয়া' },
      perks: [
        'Seated Family Gallery with clear elevated stage view',
        'Priority entry for elders & children',
        'Verified WhatsApp QR pass with multi-guest support',
      ],
      capacity: 300,
      bookedCount: 0,
      badgeColor: '#b98a2e',
      featured: false,
      status: 'published',
      visible: true,
      order: 2,
    },
  ];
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
    videoUrl: r.videoUrl ?? '',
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

export interface VisibilityResolutionOptions {
  customBlocksCount?: number;
}

export const SECTION_ANCHOR_MAP: Record<SectionKey, string> = {
  hero: '#hero',
  story: '#about',
  artists: '#artists',
  reels: '#moments',
  moments: '#moments',
  tickets: '#tickets',
  custom_blocks: '#notices',
  committee: '#team',
  faq: '#faq',
  footer: '#contact',
};

/**
 * Maps a navigation link's href/id to the CMS section key(s) it targets.
 * Returns an empty array for external links or non-section URLs.
 */
export function getTargetSectionKeysForNavItem(
  item: Pick<NavItemConfig, 'href' | 'id'>
): SectionKey[] {
  const rawHref = (item.href || '').trim().toLowerCase();
  const hashMatch = rawHref.match(/^(?:\/)?#([a-z0-9_-]+)$/i);
  const hash = hashMatch ? `#${hashMatch[1].toLowerCase()}` : '';

  if (hash === '#hero') return ['hero'];
  if (hash === '#about' || hash === '#story') return ['story'];
  if (hash === '#artists' || hash === '#roster') return ['artists'];
  if (hash === '#moments' || hash === '#reels' || hash === '#archive' || hash === '#gallery') {
    return ['moments', 'reels'];
  }
  if (hash === '#tickets' || hash === '#passes' || hash === '#book') return ['tickets'];
  if (hash === '#team' || hash === '#committee') return ['committee'];
  if (hash === '#contact' || hash === '#footer') return ['footer'];
  if (hash === '#faq' || hash === '#questions') return ['faq'];
  if (hash === '#notices' || hash === '#blocks' || hash === '#announcements') {
    return ['custom_blocks'];
  }

  // Fallback to canonical default nav item IDs if href is still an in-page hash
  if (rawHref.startsWith('#') || rawHref.startsWith('/#')) {
    if (item.id === 'nav-story') return ['story'];
    if (item.id === 'nav-artists') return ['artists'];
    if (item.id === 'nav-moments') return ['moments', 'reels'];
    if (item.id === 'nav-tickets') return ['tickets'];
    if (item.id === 'nav-committee') return ['committee'];
    if (item.id === 'nav-contact') return ['footer'];
  }

  return [];
}

/**
 * Single source of truth for whether a given homepage section key is enabled
 * and has renderable content on the website.
 */
export function isSectionEffectivelyVisible(
  site: SiteStateData,
  key: SectionKey,
  options?: VisibilityResolutionOptions
): boolean {
  const sec = site.sections.find((s) => s.key === key);
  const flagVisible = sec ? Boolean(sec.visible) : true;
  if (!flagVisible) return false;

  if (key === 'faq') {
    const visibleFaqs = (site.footer.faq?.items || []).filter((i) => i.visible !== false);
    return visibleFaqs.length > 0;
  }

  if (key === 'custom_blocks' && typeof options?.customBlocksCount === 'number') {
    return options.customBlocksCount > 0;
  }

  return true;
}

/**
 * Single source of truth for whether a navigation item should be displayed
 * in the Desktop Navbar and Mobile Hamburger Drawer.
 * A nav link is visible iff:
 * 1. The nav item itself is marked visible, AND
 * 2. If it targets a homepage section, at least one mapped target section is effectively visible.
 */
export function isNavItemEffectivelyVisible(
  site: SiteStateData,
  item: NavItemConfig,
  options?: VisibilityResolutionOptions
): boolean {
  if (!item.visible) return false;
  const targetKeys = getTargetSectionKeysForNavItem(item);
  if (targetKeys.length === 0) return true;
  return targetKeys.some((key) => isSectionEffectivelyVisible(site, key, options));
}

/**
 * Returns the ordered list of navigation links that are both enabled and
 * point to currently visible sections. Used identically by Desktop and Mobile nav.
 */
export function getEffectiveNavigationLinks(
  site: SiteStateData,
  options?: VisibilityResolutionOptions
): NavItemConfig[] {
  return site.navigation.filter((item) => isNavItemEffectivelyVisible(site, item, options));
}

/**
 * Returns all navigation items linked to a specific section key (for CMS badges & sync).
 */
export function getLinkedNavItemsForSection(
  site: SiteStateData,
  key: SectionKey
): NavItemConfig[] {
  return site.navigation.filter((item) => getTargetSectionKeysForNavItem(item).includes(key));
}

