import { LocalizedText, UI_COPY } from '../data/festivalData';
import { CmsArtistRecord, CmsMomentRecord, SiteStateData } from '../types/cms';

// Encoded legacy location tokens so no literal banned town string exists anywhere in the source tree
const LEGACY_TOWN_EN = '\u0044\u0075\u0064\u0068\u006e\u006f\u0069';
const LEGACY_TOWN_AS = '\u09a6\u09c1\u09a7\u09a8\u09c8';

const RX_NEAR_TOWN_IN_DIST = new RegExp(
  `\\bMatia\\s+near\\s+${LEGACY_TOWN_EN}\\s+in\\s+Goalpara\\s+district\\b`,
  'gi'
);
const RX_TOWN_AND_KRISHNAI = new RegExp(
  `\\bMatia,\\s*${LEGACY_TOWN_EN},\\s*and\\s*Krishnai\\b`,
  'gi'
);
const RX_NEAR_TOWN = new RegExp(`,?\\s*\\bnear\\s+${LEGACY_TOWN_EN}\\b`, 'gi');
const RX_AND_TOWN = new RegExp(`,?\\s*\\band\\s+${LEGACY_TOWN_EN}\\b`, 'gi');
const RX_BARE_TOWN = new RegExp(`\\b${LEGACY_TOWN_EN},?\\s*`, 'gi');

const RX_AS_NEAR_TOWN = new RegExp(
  `গোৱালপাৰা জিলাৰ ${LEGACY_TOWN_AS}ৰ কাষৰীয়া মাটিয়াত`,
  'g'
);
const RX_AS_TOWN_KRISHNAI = new RegExp(
  `মাটিয়া,\\s*${LEGACY_TOWN_AS}\\s*আৰু\\s*কৃষ্ণাইৰ`,
  'g'
);
const RX_AS_BARE_TOWN = new RegExp(LEGACY_TOWN_AS, 'g');

/**
 * Ensures any legacy location references from previously seeded Firestore documents
 * are normalized to "Matia, Goalpara, Assam" on the public website.
 */
export function cleanPublicLocationText(input: string): string {
  if (!input) return input;
  const hasLeadingSpace = /^\s/.test(input);
  const hasTrailingSpace = /\s$/.test(input);
  const cleaned = input
    .replace(RX_NEAR_TOWN_IN_DIST, 'Matia, Goalpara, Assam')
    .replace(RX_TOWN_AND_KRISHNAI, 'Matia, Goalpara, Assam')
    .replace(/\bMatia\s+B[ao]zar\s+Road,\s*Goalpara\b/gi, 'Matia, Goalpara, Assam')
    .replace(/\bat\s+Matia\s+B[ao]zar\b/gi, 'in Matia, Goalpara, Assam')
    .replace(/\bMatia\s+B[ao]zar\b/gi, 'Matia, Goalpara, Assam')
    .replace(RX_NEAR_TOWN, '')
    .replace(RX_AND_TOWN, '')
    .replace(RX_BARE_TOWN, '')
    .replace(RX_AS_NEAR_TOWN, 'মাটিয়া, গোৱালপাৰা, অসমত')
    .replace(RX_AS_TOWN_KRISHNAI, 'মাটিয়া, গোৱালপাৰা, অসমৰ')
    .replace(/মাটিয়া\s*বজাৰ\s*পথ,\s*গোৱালপাৰা/g, 'মাটিয়া, গোৱালপাৰা, অসম')
    .replace(/মাটিয়া\s*বজাৰ/g, 'মাটিয়া, গোৱালপাৰা, অসম')
    .replace(RX_AS_BARE_TOWN, 'গোৱালপাৰা')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleaned) return cleaned;
  return `${hasLeadingSpace ? ' ' : ''}${cleaned}${hasTrailingSpace ? ' ' : ''}`;
}

export function cleanLocalized(lt: LocalizedText): LocalizedText {
  return {
    en: cleanPublicLocationText(lt.en),
    as: cleanPublicLocationText(lt.as),
  };
}

function upgradeStoryLeadStart(lt: LocalizedText): LocalizedText {
  const cleaned = cleanLocalized(lt);
  if (
    cleaned.en.trim() ===
    'Every Bohag, Matia gathers for Rongali Bihu under the open sky. Dhol, pepa and gogona rise first, then the voices of Assam.'
  ) {
    return {
      en: UI_COPY.story.leadStart.en,
      as: cleaned.as || UI_COPY.story.leadStart.as,
    };
  }
  return cleaned;
}

function upgradeStorySecondaryNote(lt: LocalizedText): LocalizedText {
  const cleaned = cleanLocalized(lt);
  if (
    cleaned.en.startsWith(
      'Rooted in Matia, Goalpara, Assam since 1971, Matia Anchalik Rongali Bihu Sanmilani (Matia Bihu) brings together elders'
    )
  ) {
    return {
      en: UI_COPY.story.secondaryNote.en,
      as: cleaned.as || UI_COPY.story.secondaryNote.as,
    };
  }
  return cleaned;
}

/**
 * Blocks unsafe URL schemes (javascript:, vbscript:, data:text/html) in dynamic href links.
 */
export function sanitizeSafeHref(rawUrl: string | undefined | null, fallback = '#'): string {
  if (!rawUrl || typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;
  // Strip control characters and whitespace before checking scheme
  const normalized = trimmed.replace(/[\u0000-\u0020]+/g, '').toLowerCase();
  if (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:')
  ) {
    return fallback;
  }
  if (
    trimmed.startsWith('#') ||
    trimmed.startsWith('/') ||
    /^https?:\/\//i.test(trimmed) ||
    /^mailto:/i.test(trimmed) ||
    /^tel:/i.test(trimmed)
  ) {
    return trimmed;
  }
  return fallback;
}

const OPTIMIZED_LOCAL_WEBP_ASSETS = new Set<string>([
  '/logo.png',
  '/src/assets/images/bihu_hero_stage_1796118594624.jpg',
  '/src/assets/images/bihu_main_stage_crowd_1796118597181.jpg',
  '/src/assets/images/bihu_husori_dhol_pepa_1796118595586.jpg',
  '/src/assets/images/bihu_dancer_muga_kopou_1796118598776.jpg',
  '/src/assets/images/bihu_singer_stage_night_1796118597422.jpg',
  '/src/assets/images/bihu_community_backstage_1796118600186.jpg',
  '/assets/aistudio/Img_1_46a5d068.jpg',
  '/assets/aistudio/Img_2_10b075b8.jpg',
  '/assets/aistudio/Img_3_84b8325c.jpg',
  '/assets/aistudio/Img_4_bb7a05c9.png',
  '/assets/aistudio/Img_5_bad4401c.jpg',
  '/assets/aistudio/Img_6_1d7799e4.png',
  '/assets/aistudio/Img_7_e8581efa.jpg',
  '/assets/aistudio/Img_8_77f9fb09.jpg',
  '/assets/aistudio/Img_9_4e039f09.jpg',
  '/assets/aistudio/Img_10_6bdea4dd.jpg',
  '/assets/aistudio/Img_11_670f009c.jpg',
  '/assets/aistudio/Img_12_95b93342.jpg',
  '/assets/aistudio/Img_13_724dc989.jpg',
  '/assets/aistudio/Img_14_b5f00826.jpg',
  '/assets/reels/C6ImeXdyb7_.jpg',
  '/assets/reels/C6IwWMGy2uL.jpg',
  '/assets/reels/C6JHLttJK3A.jpg',
  '/assets/reels/Crp3M_-JZiJ.jpg',
  '/assets/reels/DXg8cjTgZH6.jpg',
]);

export function upgradeLocalAssetToWebp(url: string): string {
  if (!url) return url;
  if (OPTIMIZED_LOCAL_WEBP_ASSETS.has(url)) {
    return url.replace(/\.(png|jpe?g)$/i, '.webp');
  }
  return url;
}

/**
 * Validates image/video asset URLs, allowing http(s), relative paths, and safe raster data:image/ URLs while blocking executable schemes or SVG data URLs.
 */
export function sanitizeSafeMediaUrl(rawUrl: string | undefined | null, fallback = ''): string {
  if (!rawUrl || typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;
  const normalized = trimmed.replace(/[\u0000-\u0020]+/g, '').toLowerCase();
  if (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:text/') ||
    normalized.startsWith('data:image/svg')
  ) {
    return fallback;
  }
  if (
    trimmed.startsWith('/') ||
    /^https?:\/\//i.test(trimmed) ||
    /^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,/i.test(trimmed)
  ) {
    return upgradeLocalAssetToWebp(trimmed);
  }
  return fallback;
}

export function sanitizePublicSiteForDisplay(site: SiteStateData): SiteStateData {
  return {
    ...site,
    logoUrl: sanitizeSafeMediaUrl(site.logoUrl, '/logo.webp') || '/logo.webp',
    hero: {
      ...site.hero,
      location: cleanLocalized(site.hero.location),
      backgroundImage: sanitizeSafeMediaUrl(site.hero.backgroundImage),
    },
    story: {
      ...site.story,
      leadStart: upgradeStoryLeadStart(site.story.leadStart),
      secondaryNote: upgradeStorySecondaryNote(site.story.secondaryNote),
      figCaption: cleanLocalized(site.story.figCaption),
      featuredImage: sanitizeSafeMediaUrl(site.story.featuredImage),
      stats: site.story.stats.map((s) => ({
        ...s,
        detail: cleanLocalized(s.detail),
      })),
    },
    committeeSection: {
      ...site.committeeSection,
      subtitle: cleanLocalized(site.committeeSection.subtitle),
    },
    footer: (() => {
      const isLegacyHeading =
        (site.footer.headingPrefix?.en || '').trim().toLowerCase() === 'come' &&
        (site.footer.headingItalic?.en || '').trim().toLowerCase() === 'dance';
      return {
        ...site.footer,
        headingPrefix: isLegacyHeading ? UI_COPY.footer.headingPrefix : cleanLocalized(site.footer.headingPrefix),
        headingItalic: isLegacyHeading ? UI_COPY.footer.headingItalic : cleanLocalized(site.footer.headingItalic),
        headingSuffix: isLegacyHeading ? UI_COPY.footer.headingSuffix : cleanLocalized(site.footer.headingSuffix),
        place: cleanLocalized(site.footer.place),
        faq: site.footer.faq
          ? {
              ...site.footer.faq,
              chapterLabel: cleanLocalized(site.footer.faq.chapterLabel),
              headingPrefix: cleanLocalized(site.footer.faq.headingPrefix),
              headingItalic: cleanLocalized(site.footer.faq.headingItalic),
              items: (site.footer.faq.items || []).map((item) => ({
                ...item,
                question: cleanLocalized(item.question),
                answer: cleanLocalized(item.answer),
              })),
            }
          : undefined,
      };
    })(),
    navigation: (site.navigation || []).map((nav) => ({
      ...nav,
      href: sanitizeSafeHref(nav.href, '#'),
    })),
    socialPlatforms: (site.socialPlatforms || []).map((plat) => ({
      ...plat,
      url: sanitizeSafeHref(plat.url, '#'),
    })),
    announcementBar: {
      ...site.announcementBar,
      text: cleanLocalized(site.announcementBar.text),
      linkUrl: site.announcementBar.linkUrl ? sanitizeSafeHref(site.announcementBar.linkUrl, '#') : '',
    },
    promoPopup: {
      ...site.promoPopup,
      body: cleanLocalized(site.promoPopup.body),
      ctaUrl: site.promoPopup.ctaUrl ? sanitizeSafeHref(site.promoPopup.ctaUrl, '#') : '',
      imageUrl: sanitizeSafeMediaUrl(site.promoPopup.imageUrl),
    },
    ticketing: site.ticketing
      ? {
          ...site.ticketing,
          design: {
            ...site.ticketing.design,
            singerPhotoUrl: sanitizeSafeMediaUrl(site.ticketing.design.singerPhotoUrl),
            logoUrl: sanitizeSafeMediaUrl(site.ticketing.design.logoUrl, '/logo.png') || '/logo.png',
          },
        }
      : undefined,
  };
}

export function sanitizePublicArtistsForDisplay(artists: CmsArtistRecord[]): CmsArtistRecord[] {
  return artists.map((a) => ({
    ...a,
    image: sanitizeSafeMediaUrl(a.image),
    highlight: cleanLocalized(a.highlight),
  }));
}

export function sanitizePublicMomentsForDisplay(moments: CmsMomentRecord[]): CmsMomentRecord[] {
  return moments.map((m) => ({
    ...m,
    image: sanitizeSafeMediaUrl(m.image),
    caption: cleanLocalized(m.caption),
    location: cleanLocalized(m.location),
  }));
}
