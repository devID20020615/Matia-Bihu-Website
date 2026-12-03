import { LocalizedText } from '../data/festivalData';
import { CmsArtistRecord, CmsMomentRecord, SiteStateData } from '../types/cms';

/**
 * Ensures no legacy "Matia Bazar", "Matia Bozar", or "Dudhnoi" references
 * from previously seeded Firestore documents appear on the public website.
 */
export function cleanPublicLocationText(input: string): string {
  if (!input) return input;
  const hasLeadingSpace = /^\s/.test(input);
  const hasTrailingSpace = /\s$/.test(input);
  const cleaned = input
    .replace(/\bMatia\s+near\s+Dudhnoi\s+in\s+Goalpara\s+district\b/gi, 'Matia, Goalpara, Assam')
    .replace(/\bMatia,\s*Dudhnoi,\s*and\s*Krishnai\b/gi, 'Matia, Goalpara, Assam')
    .replace(/\bMatia\s+B[ao]zar\s+Road,\s*Goalpara\b/gi, 'Matia, Goalpara, Assam')
    .replace(/\bat\s+Matia\s+B[ao]zar\b/gi, 'in Matia, Goalpara, Assam')
    .replace(/\bMatia\s+B[ao]zar\b/gi, 'Matia, Goalpara, Assam')
    .replace(/,?\s*\bnear\s+Dudhnoi\b/gi, '')
    .replace(/,?\s*\band\s+Dudhnoi\b/gi, '')
    .replace(/\bDudhnoi,?\s*/gi, '')
    .replace(/গোৱালপাৰা জিলাৰ দুধনৈৰ কাষৰীয়া মাটিয়াত/g, 'মাটিয়া, গোৱালপাৰা, অসমত')
    .replace(/মাটিয়া,\s*দুধনৈ\s*আৰু\s*কৃষ্ণাইৰ/g, 'মাটিয়া, গোৱালপাৰা, অসমৰ')
    .replace(/মাটিয়া\s*বজাৰ\s*পথ,\s*গোৱালপাৰা/g, 'মাটিয়া, গোৱালপাৰা, অসম')
    .replace(/মাটিয়া\s*বজাৰ/g, 'মাটিয়া, গোৱালপাৰা, অসম')
    .replace(/দুধনৈ/g, 'গোৱালপাৰা')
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

export function sanitizePublicSiteForDisplay(site: SiteStateData): SiteStateData {
  return {
    ...site,
    logoUrl: site.logoUrl || '/logo.png',
    hero: {
      ...site.hero,
      location: cleanLocalized(site.hero.location),
    },
    story: {
      ...site.story,
      leadStart: cleanLocalized(site.story.leadStart),
      secondaryNote: cleanLocalized(site.story.secondaryNote),
      figCaption: cleanLocalized(site.story.figCaption),
      stats: site.story.stats.map((s) => ({
        ...s,
        detail: cleanLocalized(s.detail),
      })),
    },
    committeeSection: {
      ...site.committeeSection,
      subtitle: cleanLocalized(site.committeeSection.subtitle),
    },
    footer: {
      ...site.footer,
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
    },
    announcementBar: {
      ...site.announcementBar,
      text: cleanLocalized(site.announcementBar.text),
    },
    promoPopup: {
      ...site.promoPopup,
      body: cleanLocalized(site.promoPopup.body),
    },
  };
}

export function sanitizePublicArtistsForDisplay(artists: CmsArtistRecord[]): CmsArtistRecord[] {
  return artists.map((a) => ({
    ...a,
    highlight: cleanLocalized(a.highlight),
  }));
}

export function sanitizePublicMomentsForDisplay(moments: CmsMomentRecord[]): CmsMomentRecord[] {
  return moments.map((m) => ({
    ...m,
    caption: cleanLocalized(m.caption),
    location: cleanLocalized(m.location),
  }));
}
