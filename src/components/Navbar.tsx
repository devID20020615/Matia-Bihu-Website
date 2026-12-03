import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { Language, UI_COPY } from '../data/festivalData';
import { SiteStateData } from '../types/cms';

interface NavbarProps {
  lang: Language;
  onToggleLang: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenDonate: () => void;
  site: SiteStateData;
  hasAnnouncement?: boolean;
  isPreview?: boolean;
}

export function Navbar({
  lang,
  onToggleLang,
  theme,
  onToggleTheme,
  onOpenDonate,
  site,
  hasAnnouncement = false,
  isPreview = false,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navLinks = site.navigation.filter((n) => n.visible);
  const { features } = site.appearance;

  useEffect(() => {
    if (isPreview) return;
    const onScroll = () => {
      setScrolled(window.scrollY > window.innerHeight * 0.78);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isPreview]);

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
        className={`${isPreview ? 'sticky' : 'fixed'} ${
          hasAnnouncement && !scrolled ? 'top-[34px]' : 'top-0'
        } left-0 right-0 z-40 transition-all duration-300 ${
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
              src={site.logoUrl || '/logo.png'}
              alt="Matia Anchalik Rongali Bihu Sanmilani logo"
              onError={(e) => {
                if (!e.currentTarget.src.endsWith('/logo.png')) {
                  e.currentTarget.src = '/logo.png';
                }
              }}
              className={`h-9 w-auto object-contain shrink-0 transition-[filter] duration-300 ${
                !scrolled || theme === 'dark'
                  ? 'drop-shadow-[0_0_6px_rgba(239,229,206,0.48)]'
                  : 'drop-shadow-[0_1px_2px_rgba(28,16,12,0.16)]'
              }`}
            />
            <span>{site.brand[lang] || site.brand.en}</span>
          </a>

          {/* Zone 2: Dynamic CMS navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 font-kicker"
          >
            {navLinks.map((item) => {
              const isExternal = /^https?:\/\//i.test(item.href);
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  className="relative py-1 whitespace-nowrap shrink-0 transition-opacity hover:opacity-70 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-full after:bg-[var(--crimson)] after:scale-x-0 after:origin-left after:transition-transform after:duration-200 hover:after:scale-x-100"
                >
                  {item.label[lang] || item.label.en}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Language Toggle & Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            {features.enableLanguageToggle && (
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
            )}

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
                      src={site.logoUrl || '/logo.png'}
                      alt="Matia Anchalik Rongali Bihu Sanmilani logo"
                      onError={(e) => {
                        if (!e.currentTarget.src.endsWith('/logo.png')) {
                          e.currentTarget.src = '/logo.png';
                        }
                      }}
                      className={`h-9 w-auto object-contain shrink-0 ${
                        theme === 'dark'
                          ? 'drop-shadow-[0_0_6px_rgba(239,229,206,0.45)]'
                          : ''
                      }`}
                    />
                    <span className="font-kicker text-[var(--crimson)]">
                      {site.brand[lang] || site.brand.en}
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
                  {navLinks.map((item, index) => (
                    <a
                      key={item.id}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className="flex items-baseline justify-between py-3.5 border-b border-[var(--line)] font-editorial text-3xl hover:text-[var(--crimson)] transition-colors"
                    >
                      <span>{item.label[lang] || item.label.en}</span>
                      <span className="font-kicker text-[var(--mute)] tabular-nums">
                        0{index + 1}
                      </span>
                    </a>
                  ))}
                </nav>
              </div>

              <div className="space-y-4 pt-6 border-t border-[var(--line)]">
                {features.enableUpiDonations && (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenDonate();
                    }}
                    className="w-full py-3 px-4 bg-[var(--crimson)] text-[#efe5ce] font-kicker text-center cursor-pointer hover:opacity-90 transition-opacity"
                  >
                    {site.donation.ctaLabel[lang] || UI_COPY.footer.donate[lang]}
                  </button>
                )}

                <div className="flex items-center justify-between pt-2">
                  {features.enableThemeToggle && (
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
                  )}

                  {features.enableLanguageToggle && (
                    <button
                      type="button"
                      onClick={onToggleLang}
                      className="font-kicker text-[var(--crimson)] py-2 cursor-pointer"
                    >
                      {UI_COPY.nav.langButton[lang]}
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
