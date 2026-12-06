import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion, useScroll } from 'motion/react';
import { Language } from './data/festivalData';
import { CmsProvider, useCms } from './context/CmsContext';
import { SmoothScrollProvider } from './context/SmoothScrollContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GamosaWeaveDivider } from './components/AssameseAnimations';
import { AnnouncementRibbon, PromoPopupModal } from './components/AnnouncementAndPopup';
import { Navbar } from './components/Navbar';
import { HeroStage } from './components/HeroStage';
import { StorySection } from './components/StorySection';
import { ArtistsSection } from './components/ArtistsSection';
import { PublicLiveVisitorBadge } from './components/PublicLiveVisitorPill';
import { useRegisterPublicVisitor } from './hooks/useVisitorTracking';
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
  CmsTicketTierRecord,
  SiteStateData,
  isSectionEffectivelyVisible,
} from './types/cms';

// Route-level & below-the-fold lazy bundles (keeps Admin CMS, QR scanner, pass renderer & heavy sections out of initial public JS)
const AdminShell = lazy(() =>
  import('./components/admin/AdminShell').then((m) => ({ default: m.AdminShell }))
);
const PublicTicketPassPage = lazy(() =>
  import('./components/PublicTicketPassPage').then((m) => ({
    default: m.PublicTicketPassPage,
  }))
);
const UpiDonationModal = lazy(() =>
  import('./components/UpiDonationModal').then((m) => ({ default: m.UpiDonationModal }))
);
const MomentsSection = lazy(() =>
  import('./components/MomentsSection').then((m) => ({ default: m.MomentsSection }))
);
const TicketsSection = lazy(() =>
  import('./components/TicketsSection').then((m) => ({ default: m.TicketsSection }))
);
const CustomBlocksSection = lazy(() =>
  import('./components/CustomBlocksSection').then((m) => ({
    default: m.CustomBlocksSection,
  }))
);
const CommitteeSection = lazy(() =>
  import('./components/CommitteeSection').then((m) => ({ default: m.CommitteeSection }))
);
const FaqSection = lazy(() =>
  import('./components/FaqSection').then((m) => ({ default: m.FaqSection }))
);
const FooterSection = lazy(() =>
  import('./components/FooterSection').then((m) => ({ default: m.FooterSection }))
);

interface PublicSiteViewProps {
  site: SiteStateData;
  artists: CmsArtistRecord[];
  reels: CmsReelRecord[];
  moments: CmsMomentRecord[];
  committee: CmsCommitteeRecord[];
  blocks: CmsCustomBlockRecord[];
  ticketTiers: CmsTicketTierRecord[];
  onOpenAdmin?: () => void;
  isPreview?: boolean;
  heroImageReady?: boolean;
}

function buildAppearanceVars(site: SiteStateData, theme: 'light' | 'dark'): React.CSSProperties {
  const palette = theme === 'dark' ? site.appearance.dark : site.appearance.light;
  let displayFont = "'Cormorant Garamond', 'Noto Serif Bengali', Georgia, serif";
  let sansFont = "'Hanken Grotesk', 'Noto Sans Bengali', system-ui, sans-serif";

  if (site.appearance.fontPreset === 'classic') {
    displayFont = "Georgia, 'Noto Serif Bengali', serif";
    sansFont = "system-ui, -apple-system, 'Noto Sans Bengali', sans-serif";
  } else if (site.appearance.fontPreset === 'modern') {
    displayFont = "'Plus Jakarta Sans', 'Hanken Grotesk', 'Noto Sans Bengali', system-ui, sans-serif";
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

function RouteChunkFallback({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="min-h-[100svh] flex flex-col items-center justify-center bg-[#110807] text-[#efe5ce] px-6">
      <img
        src="/logo.webp"
        alt="Matia Anchalik Rongali Bihu Sanmilani"
        width={48}
        height={48}
        className="w-12 h-12 object-contain mb-3 opacity-90"
      />
      <p className="font-mono text-xs tracking-widest uppercase text-[#d3a347]">{label}</p>
    </div>
  );
}

function PublicSiteView({
  site: rawSite,
  artists: rawArtists,
  reels,
  moments: rawMoments,
  committee,
  blocks,
  ticketTiers,
  onOpenAdmin,
  isPreview = false,
  heroImageReady = true,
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
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();

  useEffect(() => {
    setAnnouncementDismissed(false);
  }, [site.announcementBar.enabled, site.announcementBar.text.en, site.announcementBar.text.as]);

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
  const effectiveHasAnnouncement =
    site.announcementBar.enabled &&
    !announcementDismissed &&
    Boolean(site.announcementBar.text[lang] || site.announcementBar.text.en);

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
    <SmoothScrollProvider enabled={!isPreview && !prefersReduced}>
      <div
        lang={lang}
        style={appearanceStyle}
        className={`${theme === 'dark' ? 'dark' : ''} min-h-[100svh] flex flex-col bg-[var(--bg)] text-[var(--ink)] selection:bg-[var(--crimson)] selection:text-[#efe5ce]`}
      >
        {!prefersReduced && !isPreview && (
          <motion.div
            aria-hidden="true"
            style={{ scaleX: scrollYProgress, transformOrigin: '0% 50%' }}
            className="fixed top-0 left-0 right-0 h-[2px] bg-[var(--crimson)] z-50 pointer-events-none transform-gpu will-change-transform [contain:strict]"
          />
        )}

        <div className="paper-grain" aria-hidden="true" />

        <AnnouncementRibbon
          lang={lang}
          config={site.announcementBar}
          dismissed={announcementDismissed}
          onDismiss={() => setAnnouncementDismissed(true)}
        />

        <Navbar
          lang={lang}
          onToggleLang={handleToggleLang}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onOpenDonate={() => setDonateOpen(true)}
          site={site}
          customBlocksCount={blocks.length}
          hasAnnouncement={effectiveHasAnnouncement}
          isPreview={isPreview}
        />

        <main className={`flex-1 ${!showHero && !isPreview ? 'pt-[60px]' : ''}`}>
          {sortedSections.map((sec) => {
            if (sec.key === 'footer') {
              const showContactHero = isSectionEffectivelyVisible(site, 'footer', visibilityOpts);
              return (
                <React.Fragment key={sec.id}>
                  {showContactHero && features.showGamosaDividers && <GamosaWeaveDivider />}
                  <Suspense fallback={<div className="min-h-[260px] bg-[#110807]" />}>
                    <FooterSection
                      lang={lang}
                      theme={theme}
                      onToggleTheme={handleToggleTheme}
                      onOpenDonate={() => setDonateOpen(true)}
                      onOpenAdmin={onOpenAdmin}
                      site={site}
                      showContactHero={showContactHero}
                    />
                  </Suspense>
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
                    <HeroStage
                      lang={lang}
                      site={site}
                      artists={artists}
                      heroImageReady={isPreview || heroImageReady}
                    />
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
                  <Suspense key={sec.id} fallback={<div className="min-h-[420px]" />}>
                    <MomentsSection
                      lang={lang}
                      site={site}
                      moments={moments}
                      reels={reels}
                      showReels={showReels}
                      showMoments={showMoments}
                      chapterNum={num}
                    />
                  </Suspense>
                );
              }
              case 'tickets': {
                chapterCounter += 1;
                const num = formatChapterNum(chapterCounter);
                return (
                  <Suspense key={sec.id} fallback={<div className="min-h-[380px]" />}>
                    <TicketsSection
                      lang={lang}
                      site={site}
                      tiers={ticketTiers}
                      chapterNum={num}
                      isPreview={isPreview}
                    />
                  </Suspense>
                );
              }
              case 'custom_blocks':
                return (
                  <Suspense key={sec.id} fallback={<div className="min-h-[160px]" />}>
                    <CustomBlocksSection lang={lang} blocks={blocks} />
                  </Suspense>
                );
              case 'committee': {
                chapterCounter += 1;
                const num = formatChapterNum(chapterCounter);
                return (
                  <Suspense key={sec.id} fallback={<div className="min-h-[320px]" />}>
                    <CommitteeSection
                      lang={lang}
                      site={site}
                      committee={committee}
                      chapterNum={num}
                    />
                  </Suspense>
                );
              }
              case 'faq': {
                chapterCounter += 1;
                const num = formatChapterNum(chapterCounter);
                return (
                  <Suspense key={sec.id} fallback={<div className="min-h-[260px]" />}>
                    <FaqSection lang={lang} site={site} chapterNum={num} />
                  </Suspense>
                );
              }
              default:
                return null;
            }
          })}
        </main>

        {features.enableUpiDonations && donateOpen && (
          <Suspense fallback={null}>
            <UpiDonationModal
              open={donateOpen}
              onClose={() => setDonateOpen(false)}
              lang={lang}
              donation={site.donation}
            />
          </Suspense>
        )}

        <PromoPopupModal
          lang={lang}
          config={site.promoPopup}
          forcePreview={isPreview}
        />

        <PublicLiveVisitorBadge
          lang={lang}
          enabled={Boolean(features.showLiveVisitorBadge && !isPreview)}
        />
      </div>
    </SmoothScrollProvider>
  );
}

const ADMIN_ROUTE_PREFIXES = [
  '/admin',
  '/gate-scanner',
  '/scanner',
  '/login',
  '/cms',
  '/invite',
  '/accept-invite',
  '/reset-password',
];

function isAdminOrAuthRoute(loc: Pick<Location, 'pathname' | 'search' | 'hash'>): boolean {
  const normalizedPath = (loc.pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  const matchesPath = ADMIN_ROUTE_PREFIXES.some(
    (prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`)
  );
  if (matchesPath) return true;

  const normalizedHash = (loc.hash || '').toLowerCase();
  const hashRoute = normalizedHash.split('?')[0].replace(/^#\/?/, '/').replace(/\/+$/, '') || '/';
  const matchesHash = ADMIN_ROUTE_PREFIXES.some(
    (prefix) => hashRoute === prefix || hashRoute.startsWith(`${prefix}/`)
  );
  if (matchesHash) return true;

  const searchStr =
    loc.search || (normalizedHash.includes('?') ? normalizedHash.slice(normalizedHash.indexOf('?')) : '');
  if (searchStr) {
    const params = new URLSearchParams(searchStr);
    const mode = (params.get('mode') || '').toLowerCase();
    if (
      params.has('invite') ||
      params.has('inviteEmail') ||
      params.has('oobCode') ||
      params.get('admin') === '1' ||
      mode === 'resetpassword' ||
      mode === 'signin' ||
      mode === 'verifyemail'
    ) {
      return true;
    }
  }

  return false;
}

function extractTicketIdFromLocation(loc: Pick<Location, 'pathname' | 'hash'>): string | null {
  const pathMatch = (loc.pathname || '').match(/^\/ticket\/([A-Za-z0-9_-]{4,48})\/?$/i);
  if (pathMatch && pathMatch[1]) {
    return decodeURIComponent(pathMatch[1]).toUpperCase();
  }
  const cleanHash = (loc.hash || '').split('?')[0].replace(/^#/, '');
  const hashMatch = cleanHash.match(/^\/?ticket\/([A-Za-z0-9_-]{4,48})\/?$/i);
  if (hashMatch && hashMatch[1]) {
    return decodeURIComponent(hashMatch[1]).toUpperCase();
  }
  return null;
}

interface AppRouterProps {
  isAdminRoute: boolean;
  activeTicketId: string | null;
  navigateTo: (path: string) => void;
}

function AppRouter({ isAdminRoute, activeTicketId, navigateTo }: AppRouterProps) {
  const {
    publishedSite,
    publishedArtists,
    publishedReels,
    publishedMoments,
    publishedCommittee,
    publishedBlocks,
    publishedTicketTiers,
    siteResolved,
    workingDraft,
    allArtists,
    allReels,
    allMoments,
    allCommittee,
    allBlocks,
    allTicketTiers,
  } = useCms();

  const currentPublicPath = activeTicketId
    ? `/ticket/${activeTicketId}`
    : typeof window !== 'undefined'
      ? window.location.pathname || '/'
      : '/';

  useRegisterPublicVisitor(currentPublicPath, !isAdminRoute);

  if (activeTicketId) {
    return (
      <Suspense fallback={<RouteChunkFallback label="Loading E-Ticket Pass…" />}>
        <PublicTicketPassPage
          ticketId={activeTicketId}
          site={publishedSite}
          onBackToSite={() => navigateTo('/')}
        />
      </Suspense>
    );
  }

  if (isAdminRoute) {
    const previewArtists = allArtists.filter((a) => a.status !== 'archived' && a.visible);
    const previewReels = allReels.filter((r) => r.status !== 'archived' && r.visible);
    const previewMoments = allMoments.filter((m) => m.status !== 'archived' && m.visible);
    const previewCommittee = allCommittee.filter((c) => c.status !== 'archived' && c.visible);
    const previewBlocks = allBlocks.filter((b) => b.status !== 'archived' && b.visible);
    const previewTicketTiers = allTicketTiers.filter((t) => t.status !== 'archived' && t.visible);

    return (
      <Suspense fallback={<RouteChunkFallback label="Opening Sanmilani CMS…" />}>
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
              ticketTiers={previewTicketTiers.length > 0 ? previewTicketTiers : publishedTicketTiers}
              isPreview
            />
          )}
        />
      </Suspense>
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
      ticketTiers={publishedTicketTiers}
      heroImageReady={siteResolved}
      onOpenAdmin={() => navigateTo('/admin')}
    />
  );
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isAdminOrAuthRoute(window.location) : false
  );
  const [activeTicketId, setActiveTicketId] = useState<string | null>(() =>
    typeof window !== 'undefined' ? extractTicketIdFromLocation(window.location) : null
  );

  useEffect(() => {
    const syncRoute = () => {
      setIsAdminRoute(isAdminOrAuthRoute(window.location));
      setActiveTicketId(extractTicketIdFromLocation(window.location));
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const navigateTo = (path: string) => {
    const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (currentFull !== path) {
      window.history.pushState({}, '', path);
    }
    setIsAdminRoute(isAdminOrAuthRoute(window.location));
    setActiveTicketId(extractTicketIdFromLocation(window.location));
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <ErrorBoundary>
      <CmsProvider isAdminRoute={isAdminRoute}>
        <AppRouter
          isAdminRoute={isAdminRoute}
          activeTicketId={activeTicketId}
          navigateTo={navigateTo}
        />
      </CmsProvider>
    </ErrorBoundary>
  );
}
