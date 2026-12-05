import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { Language } from './data/festivalData';
import { CmsProvider, useCms } from './context/CmsContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GamosaWeaveDivider } from './components/AssameseAnimations';
import { AnnouncementRibbon, PromoPopupModal } from './components/AnnouncementAndPopup';
import { Navbar } from './components/Navbar';
import { HeroStage } from './components/HeroStage';
import { StorySection } from './components/StorySection';
import { ArtistsSection } from './components/ArtistsSection';
import { MomentsSection } from './components/MomentsSection';
import { CustomBlocksSection } from './components/CustomBlocksSection';
import { CommitteeSection } from './components/CommitteeSection';
import { FaqSection } from './components/FaqSection';
import { FooterSection } from './components/FooterSection';
import { UpiDonationModal } from './components/UpiDonationModal';
import { AdminShell } from './components/admin/AdminShell';
import {
  sanitizePublicArtistsForDisplay,
  sanitizePublicMomentsForDisplay,
  sanitizePublicSiteForDisplay,
} from './utils/locationSanitizer';
import {
  CmsArtistRecord,
  CmsCommitteeRecord,
  CmsCustomBlockRecord,
  CmsMomentRecord,
  CmsReelRecord,
  SiteStateData,
  isSectionEffectivelyVisible,
} from './types/cms';

interface PublicSiteViewProps {
  site: SiteStateData;
  artists: CmsArtistRecord[];
  reels: CmsReelRecord[];
  moments: CmsMomentRecord[];
  committee: CmsCommitteeRecord[];
  blocks: CmsCustomBlockRecord[];
  onOpenAdmin?: () => void;
  isPreview?: boolean;
}

function buildAppearanceVars(site: SiteStateData, theme: 'light' | 'dark'): React.CSSProperties {
  const palette = theme === 'dark' ? site.appearance.dark : site.appearance.light;
  let displayFont = "'Cormorant Garamond', 'Noto Serif Bengali', Georgia, serif";
  let sansFont = "'Hanken Grotesk', 'Noto Sans Bengali', system-ui, sans-serif";

  if (site.appearance.fontPreset === 'classic') {
    displayFont = "Georgia, 'Noto Serif Bengali', serif";
    sansFont = "system-ui, -apple-system, 'Noto Sans Bengali', sans-serif";
  } else if (site.appearance.fontPreset === 'modern') {
    displayFont = "'Plus Jakarta Sans', 'Noto Sans Bengali', system-ui, sans-serif";
    sansFont = "'Hanken Grotesk', 'Noto Sans Bengali', system-ui, sans-serif";
  }

  return {
    '--bg': palette.bg,
    '--surface': palette.surface,
    '--ink': palette.ink,
    '--mute': palette.mute,
    '--crimson': palette.crimson,
    '--gold': palette.gold,
    '--font-display': displayFont,
    '--font-sans': sansFont,
  } as React.CSSProperties;
}

function PublicSiteView({
  site: rawSite,
  artists: rawArtists,
  reels,
  moments: rawMoments,
  committee,
  blocks,
  onOpenAdmin,
  isPreview = false,
}: PublicSiteViewProps) {
  const site = useMemo(() => sanitizePublicSiteForDisplay(rawSite), [rawSite]);
  const artists = useMemo(() => sanitizePublicArtistsForDisplay(rawArtists), [rawArtists]);
  const moments = useMemo(() => sanitizePublicMomentsForDisplay(rawMoments), [rawMoments]);
  const [lang, setLang] = useState<Language>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return site.appearance.defaultTheme || 'light';
    const saved = window.localStorage.getItem('marbs-theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [donateOpen, setDonateOpen] = useState(false);

  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const readingBarScale = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (!isPreview) {
      document.documentElement.lang = lang;
    }
  }, [lang, isPreview]);

  useEffect(() => {
    if (!isPreview) {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      window.localStorage.setItem('marbs-theme', theme);
    }
  }, [theme, isPreview]);

  const handleToggleLang = () => setLang((prev) => (prev === 'en' ? 'as' : 'en'));
  const handleToggleTheme = () =>
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const appearanceStyle = useMemo(
    () => buildAppearanceVars(site, theme),
    [site, theme]
  );

  const sortedSections = useMemo(
    () => [...site.sections].sort((a, b) => a.order - b.order),
    [site.sections]
  );

  const visibilityOpts = useMemo(
    () => ({ customBlocksCount: blocks.length }),
    [blocks.length]
  );

  const showHero = isSectionEffectivelyVisible(site, 'hero', visibilityOpts);
  const showReels = isSectionEffectivelyVisible(site, 'reels', visibilityOpts);
  const showMoments = isSectionEffectivelyVisible(site, 'moments', visibilityOpts);

  // Avoid rendering MomentsSection twice since reels & moments live in the same editorial chapter
  let renderedMomentsBlock = false;
  let chapterCounter = 0;
  const { features } = site.appearance;

  const formatChapterNum = (num: number) => {
    const enRomans = ['i.', 'ii.', 'iii.', 'iv.', 'v.', 'vi.', 'vii.', 'viii.', 'ix.', 'x.'];
    const asNums = ['১.', '২.', '৩.', '৪.', '৫.', '৬.', '৭.', '৮.', '৯.', '১০.'];
    const idx = Math.max(0, num - 1);
    if (lang === 'as') {
      return asNums[idx] || `${num}.`;
    }
    return enRomans[idx] || `${num}.`;
  };

  return (
    <div
      style={appearanceStyle}
      className={`${theme === 'dark' ? 'dark' : ''} min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)] selection:bg-[var(--crimson)] selection:text-[#efe5ce]`}
    >
      {!prefersReduced && !isPreview && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: readingBarScale, transformOrigin: '0% 50%' }}
          className="fixed top-0 left-0 right-0 h-[2px] bg-[var(--crimson)] z-50 pointer-events-none"
        />
      )}

      <div className="paper-grain" aria-hidden="true" />

      <AnnouncementRibbon lang={lang} config={site.announcementBar} />

      <Navbar
        lang={lang}
        onToggleLang={handleToggleLang}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenDonate={() => setDonateOpen(true)}
        site={site}
        customBlocksCount={blocks.length}
        hasAnnouncement={site.announcementBar.enabled}
        isPreview={isPreview}
      />

      <main className={`flex-1 ${!showHero && !isPreview ? 'pt-[60px]' : ''}`}>
        {sortedSections.map((sec) => {
          // Footer section still renders its minimal copyright + Admin colophon bar when Contact hero is disabled
          if (sec.key === 'footer') {
            const showContactHero = isSectionEffectivelyVisible(site, 'footer', visibilityOpts);
            return (
              <React.Fragment key={sec.id}>
                {showContactHero && features.showGamosaDividers && <GamosaWeaveDivider />}
                <FooterSection
                  lang={lang}
                  theme={theme}
                  onToggleTheme={handleToggleTheme}
                  onOpenDonate={() => setDonateOpen(true)}
                  onOpenAdmin={onOpenAdmin}
                  site={site}
                  showContactHero={showContactHero}
                />
              </React.Fragment>
            );
          }

          if (!isSectionEffectivelyVisible(site, sec.key, visibilityOpts)) {
            return null;
          }

          switch (sec.key) {
            case 'hero':
              return (
                <React.Fragment key={sec.id}>
                  <HeroStage lang={lang} site={site} artists={artists} />
                  {features.showGamosaDividers && <GamosaWeaveDivider />}
                </React.Fragment>
              );
            case 'story': {
              chapterCounter += 1;
              const num = formatChapterNum(chapterCounter);
              return <StorySection key={sec.id} lang={lang} site={site} chapterNum={num} />;
            }
            case 'artists': {
              chapterCounter += 1;
              const num = formatChapterNum(chapterCounter);
              return (
                <ArtistsSection
                  key={sec.id}
                  lang={lang}
                  site={site}
                  artists={artists}
                  chapterNum={num}
                />
              );
            }
            case 'reels':
            case 'moments': {
              if (renderedMomentsBlock) return null;
              if (!showReels && !showMoments) return null;
              renderedMomentsBlock = true;
              chapterCounter += 1;
              const num = formatChapterNum(chapterCounter);
              return (
                <MomentsSection
                  key={sec.id}
                  lang={lang}
                  site={site}
                  moments={moments}
                  reels={reels}
                  showReels={showReels}
                  showMoments={showMoments}
                  chapterNum={num}
                />
              );
            }
            case 'custom_blocks':
              return (
                <CustomBlocksSection key={sec.id} lang={lang} blocks={blocks} />
              );
            case 'committee': {
              chapterCounter += 1;
              const num = formatChapterNum(chapterCounter);
              return (
                <CommitteeSection
                  key={sec.id}
                  lang={lang}
                  site={site}
                  committee={committee}
                  chapterNum={num}
                />
              );
            }
            case 'faq': {
              chapterCounter += 1;
              const num = formatChapterNum(chapterCounter);
              return (
                <FaqSection
                  key={sec.id}
                  lang={lang}
                  site={site}
                  chapterNum={num}
                />
              );
            }
            default:
              return null;
          }
        })}
      </main>

      {features.enableUpiDonations && (
        <UpiDonationModal
          open={donateOpen}
          onClose={() => setDonateOpen(false)}
          lang={lang}
          donation={site.donation}
        />
      )}

      <PromoPopupModal
        lang={lang}
        config={site.promoPopup}
        forcePreview={isPreview}
      />
    </div>
  );
}

function AppRouter() {
  const {
    publishedSite,
    publishedArtists,
    publishedReels,
    publishedMoments,
    publishedCommittee,
    publishedBlocks,
    workingDraft,
    allArtists,
    allReels,
    allMoments,
    allCommittee,
    allBlocks,
  } = useCms();

  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
  );

  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(window.location.pathname.startsWith('/admin'));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setIsAdminRoute(path.startsWith('/admin'));
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  if (isAdminRoute) {
    // Draft preview shows all non-archived visible items + live workingDraft
    const previewArtists = allArtists.filter((a) => a.status !== 'archived' && a.visible);
    const previewReels = allReels.filter((r) => r.status !== 'archived' && r.visible);
    const previewMoments = allMoments.filter((m) => m.status !== 'archived' && m.visible);
    const previewCommittee = allCommittee.filter((c) => c.status !== 'archived' && c.visible);
    const previewBlocks = allBlocks.filter((b) => b.status !== 'archived' && b.visible);

    return (
      <AdminShell
        onExitToPublic={() => navigateTo('/')}
        renderDraftPreview={() => (
          <PublicSiteView
            site={workingDraft}
            artists={previewArtists.length > 0 ? previewArtists : publishedArtists}
            reels={previewReels.length > 0 ? previewReels : publishedReels}
            moments={previewMoments.length > 0 ? previewMoments : publishedMoments}
            committee={previewCommittee.length > 0 ? previewCommittee : publishedCommittee}
            blocks={previewBlocks}
            isPreview
          />
        )}
      />
    );
  }

  return (
    <PublicSiteView
      site={publishedSite}
      artists={publishedArtists}
      reels={publishedReels}
      moments={publishedMoments}
      committee={publishedCommittee}
      blocks={publishedBlocks}
      onOpenAdmin={() => navigateTo('/admin')}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CmsProvider>
        <AppRouter />
      </CmsProvider>
    </ErrorBoundary>
  );
}
