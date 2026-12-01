import { useEffect, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { Language } from './data/festivalData';
import { GamosaWeaveDivider } from './components/AssameseAnimations';
import { Navbar } from './components/Navbar';
import { HeroStage } from './components/HeroStage';
import { StorySection } from './components/StorySection';
import { ArtistsSection } from './components/ArtistsSection';
import { MomentsSection } from './components/MomentsSection';
import { CommitteeSection } from './components/CommitteeSection';
import { FooterSection } from './components/FooterSection';
import { UpiDonationModal } from './components/UpiDonationModal';

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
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

  // Sync language attribute on <html> for Assamese typography rules
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Sync Tailwind v4 .dark class on <html> and persist preference
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem('marbs-theme', theme);
  }, [theme]);

  const handleToggleLang = () => setLang((prev) => (prev === 'en' ? 'as' : 'en'));
  const handleToggleTheme = () =>
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] selection:bg-[var(--crimson)] selection:text-[#efe5ce]">
      {/* Delicate archival reading progress thread */}
      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: readingBarScale, transformOrigin: '0% 50%' }}
          className="fixed top-0 left-0 right-0 h-[2px] bg-[var(--crimson)] z-50 pointer-events-none"
        />
      )}

      {/* Subtle Muga paper grain overlay */}
      <div className="paper-grain" aria-hidden="true" />

      {/* 3-Zone Top Navigation + Responsive Mobile Drawer */}
      <Navbar
        lang={lang}
        onToggleLang={handleToggleLang}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenDonate={() => setDonateOpen(true)}
      />

      {/* Full-Viewport Night Stage Hero */}
      <HeroStage lang={lang} />

      {/* Scroll-Woven Assamese Phulam Gamosa Divider */}
      <GamosaWeaveDivider />

      {/* Editorial Broadsheet Chapters */}
      <main>
        <StorySection lang={lang} />
        <ArtistsSection lang={lang} />
        <MomentsSection lang={lang} />
        <CommitteeSection lang={lang} />
      </main>

      {/* Closing Scroll-Woven Gamosa Band */}
      <GamosaWeaveDivider />

      {/* Night Stage Footer with Working Contact & Theme Controls */}
      <FooterSection
        lang={lang}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenDonate={() => setDonateOpen(true)}
      />

      {/* Working UPI Donation Modal with Live QR Code */}
      <UpiDonationModal
        open={donateOpen}
        onClose={() => setDonateOpen(false)}
        lang={lang}
      />
    </div>
  );
}
