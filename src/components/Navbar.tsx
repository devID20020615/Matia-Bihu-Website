import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { IMAGES, Language, UI_COPY } from '../data/festivalData';

interface NavbarProps {
  lang: Language;
  onToggleLang: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenDonate: () => void;
}

const NAV_LINKS = [
  { href: '#about', key: 'story' as const },
  { href: '#artists', key: 'artists' as const },
  { href: '#moments', key: 'moments' as const },
  { href: '#team', key: 'committee' as const },
  { href: '#contact', key: 'contact' as const },
];

export function Navbar({
  lang,
  onToggleLang,
  theme,
  onToggleTheme,
  onOpenDonate,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > window.innerHeight * 0.78);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-300 ${
          scrolled
            ? 'bg-[var(--bg)]/94 text-[var(--ink)] border-b border-[var(--line)] backdrop-blur-md'
            : 'bg-gradient-to-b from-[#110807]/75 to-transparent text-[#efe5ce]'
        }`}
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="max-w-[1440px] mx-auto px-[4vw] h-[60px] flex items-center justify-between gap-8">
          {/* Zone 1: Official Crest + Single-line Brand Wordmark */}
          <a
            href="#hero"
            className="inline-flex items-center gap-2.5 font-kicker whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
          >
            <img
              src={IMAGES.officialLogo}
              alt="51st Matia Anchalik Rongali Bihu Sanmilani official crest"
              className={`h-9 w-auto object-contain shrink-0 transition-[filter] duration-300 ${
                !scrolled || theme === 'dark'
                  ? 'drop-shadow-[0_0_6px_rgba(239,229,206,0.48)]'
                  : 'drop-shadow-[0_1px_2px_rgba(28,16,12,0.16)]'
              }`}
            />
            <span>{UI_COPY.brand[lang]}</span>
          </a>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 font-kicker"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.key}
                href={item.href}
                className="relative py-1 whitespace-nowrap shrink-0 transition-opacity hover:opacity-70 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-full after:bg-[var(--crimson)] after:scale-x-0 after:origin-left after:transition-transform after:duration-200 hover:after:scale-x-100"
              >
                {UI_COPY.nav[item.key][lang]}
              </a>
            ))}
          </nav>

          {/* Zone 3: Single primary action (Language Toggle on desktop; compact menu + toggle on mobile) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className={`px-3.5 py-1.5 text-xs font-medium tracking-wider border transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                scrolled
                  ? 'border-[var(--line-strong)] hover:bg-[var(--crimson)] hover:border-[var(--crimson)] hover:text-[#efe5ce]'
                  : 'border-[#efe5ce]/45 hover:bg-[#d3a347] hover:border-[#d3a347] hover:text-[#110807]'
              }`}
              aria-label={lang === 'en' ? 'Switch to Assamese' : 'Switch to English'}
            >
              {UI_COPY.nav.langButton[lang]}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 -mr-2 cursor-pointer hover:opacity-75 transition-opacity"
              aria-label={UI_COPY.nav.openMenu[lang]}
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Responsive Mobile Navigation Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 md:hidden bg-[#0c0605]/75 backdrop-blur-sm flex justify-end"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-[84vw] max-w-sm h-full bg-[var(--bg)] text-[var(--ink)] border-l border-[var(--line)] flex flex-col justify-between p-7"
              style={{
                paddingTop: 'calc(24px + env(safe-area-inset-top, 0px))',
                paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
              }}
            >
              <div>
                <div className="flex items-center justify-between pb-6 border-b border-[var(--line)]">
                  <div className="inline-flex items-center gap-2.5">
                    <img
                      src={IMAGES.officialLogo}
                      alt="51st Matia Anchalik Rongali Bihu Sanmilani official crest"
                      className={`h-9 w-auto object-contain shrink-0 ${
                        theme === 'dark'
                          ? 'drop-shadow-[0_0_6px_rgba(239,229,206,0.45)]'
                          : ''
                      }`}
                    />
                    <span className="font-kicker text-[var(--crimson)]">
                      {UI_COPY.brand[lang]}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex items-center justify-center w-10 h-10 -mr-2 cursor-pointer"
                    aria-label={UI_COPY.nav.closeMenu[lang]}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="mt-8 flex flex-col gap-1">
                  {NAV_LINKS.map((item, index) => (
                    <a
                      key={item.key}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className="flex items-baseline justify-between py-3.5 border-b border-[var(--line)] font-editorial text-3xl hover:text-[var(--crimson)] transition-colors"
                    >
                      <span>{UI_COPY.nav[item.key][lang]}</span>
                      <span className="font-kicker text-[var(--mute)] tabular-nums">
                        0{index + 1}
                      </span>
                    </a>
                  ))}
                </nav>
              </div>

              <div className="space-y-4 pt-6 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenDonate();
                  }}
                  className="w-full py-3 px-4 bg-[var(--crimson)] text-[#efe5ce] font-kicker text-center cursor-pointer hover:opacity-90 transition-opacity"
                >
                  {UI_COPY.footer.donate[lang]}
                </button>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="inline-flex items-center gap-2 text-sm text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer py-2"
                  >
                    {theme === 'dark' ? (
                      <>
                        <Sun className="w-4 h-4 text-[var(--gold)]" />
                        <span>{UI_COPY.footer.lightMode[lang]}</span>
                      </>
                    ) : (
                      <>
                        <Moon className="w-4 h-4 text-[var(--crimson)]" />
                        <span>{UI_COPY.footer.darkMode[lang]}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onToggleLang}
                    className="font-kicker text-[var(--crimson)] py-2 cursor-pointer"
                  >
                    {UI_COPY.nav.langButton[lang]}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
