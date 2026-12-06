import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { Language, UI_COPY } from '../data/festivalData';
import { SiteStateData, getEffectiveNavigationLinks } from '../types/cms';
import { useSmoothScroll } from '../context/SmoothScrollContext';

import type { CalendarYear } from '../data/assameseCalendarData';

interface NavbarProps {
  lang: Language;
  onToggleLang: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenDonate: () => void;
  site: SiteStateData;
  customBlocksCount?: number;
  hasAnnouncement?: boolean;
  isPreview?: boolean;
  onNavigate?: (path: string) => void;
  solidHeader?: boolean;
  activeCalendarYear?: CalendarYear | null;
}

const CALENDAR_MENU_OPTIONS: ReadonlyArray<{
  year: CalendarYear;
  path: string;
  labelEn: string;
  labelAs: string;
  bhaskarabdaAs: string;
}> = [
  {
    year: 2026,
    path: '/calendar/2026',
    labelEn: '2026 Calendar',
    labelAs: '২০২৬ কেলেণ্ডাৰ',
    bhaskarabdaAs: 'ভাস্কৰাব্দ ১৪৩২–১৪৩৩',
  },
  {
    year: 2027,
    path: '/calendar/2027',
    labelEn: '2027 Calendar',
    labelAs: '২০২৭ কেলেণ্ডাৰ',
    bhaskarabdaAs: 'ভাস্কৰাব্দ ১৪৩৩–১৪৩৪',
  },
];

export function Navbar({
  lang,
  onToggleLang,
  theme,
  onToggleTheme,
  onOpenDonate,
  site,
  customBlocksCount,
  hasAnnouncement = false,
  isPreview = false,
  onNavigate,
  solidHeader = false,
  activeCalendarYear = null,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(solidHeader);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [calendarMenuOpen, setCalendarMenuOpen] = useState(false);
  const [mobileCalendarOpen, setMobileCalendarOpen] = useState(Boolean(activeCalendarYear));
  const scrolledRef = useRef(solidHeader);
  const calendarMenuRef = useRef<HTMLDivElement | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);
  const { scrollToTarget } = useSmoothScroll();

  const isSolid = solidHeader || scrolled;

  // Single source of truth: filters out any navigation link whose target section is hidden in CMS
  const navLinks = useMemo(
    () => getEffectiveNavigationLinks(site, { customBlocksCount }),
    [site, customBlocksCount]
  );
  const { features } = site.appearance;

  useEffect(() => {
    if (isPreview || solidHeader) {
      scrolledRef.current = solidHeader;
      setScrolled(solidHeader);
      return;
    }
    let rafId = 0;

    const evaluateScroll = () => {
      rafId = 0;
      const threshold = Math.min(window.innerHeight * 0.78, 520);
      const nextScrolled = window.scrollY > threshold;
      if (nextScrolled !== scrolledRef.current) {
        scrolledRef.current = nextScrolled;
        setScrolled(nextScrolled);
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(evaluateScroll);
      }
    };

    evaluateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isPreview, solidHeader]);

  useEffect(() => {
    if (!calendarMenuOpen) return;
    const onOutsideClick = (e: MouseEvent) => {
      if (calendarMenuRef.current && !calendarMenuRef.current.contains(e.target as Node)) {
        setCalendarMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCalendarMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutsideClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [calendarMenuOpen]);

  useEffect(() => {
    return () => {
      if (hoverCloseTimerRef.current) {
        window.clearTimeout(hoverCloseTimerRef.current);
      }
    };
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

  const handleOpenCalendarHover = () => {
    if (hoverCloseTimerRef.current) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
    setCalendarMenuOpen(true);
  };

  const handleCloseCalendarHover = () => {
    if (hoverCloseTimerRef.current) {
      window.clearTimeout(hoverCloseTimerRef.current);
    }
    hoverCloseTimerRef.current = window.setTimeout(() => {
      setCalendarMenuOpen(false);
    }, 150);
  };

  const handleCalendarRouteClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    path: string,
    closeDrawer = false
  ) => {
    setCalendarMenuOpen(false);
    if (closeDrawer) {
      setDrawerOpen(false);
    }
    if (isPreview) {
      e.preventDefault();
      return;
    }
    if (onNavigate) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string, closeDrawer = false) => {
    if (closeDrawer) {
      setDrawerOpen(false);
    }
    const trimmed = href.trim();
    if (trimmed.startsWith('#') || trimmed.startsWith('/#')) {
      e.preventDefault();
      if (activeCalendarYear && onNavigate) {
        const cleanHash = trimmed.startsWith('/#') ? trimmed.slice(1) : trimmed;
        onNavigate(cleanHash === '#hero' ? '/' : `/${cleanHash}`);
        return;
      }
      scrollToTarget(trimmed, { offset: -60 });
    }
  };

  return (
    <>
      <header
        className={`${isPreview ? 'sticky' : 'fixed'} top-0 left-0 right-0 z-40 transform-gpu will-change-transform [backface-visibility:hidden] transition-[transform,background-color,color,border-color] duration-300 ${
          hasAnnouncement && !isSolid ? 'translate-y-[34px]' : 'translate-y-0'
        } ${
          isSolid
            ? 'bg-[var(--bg)]/94 text-[var(--ink)] border-b border-[var(--line)] backdrop-blur-md'
            : 'bg-gradient-to-b from-[#110807]/80 to-transparent text-[#efe5ce]'
        }`}
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="max-w-[1440px] mx-auto px-[4vw] h-[60px] flex items-center justify-between gap-2.5 sm:gap-5 md:gap-8">
          {/* Zone 1: Official Crest + Single-line Brand Wordmark */}
          <a
            href={activeCalendarYear ? '/' : '#hero'}
            onClick={(e) => handleAnchorClick(e, '#hero')}
            className="inline-flex items-center gap-2 sm:gap-2.5 font-kicker whitespace-nowrap min-w-0 shrink hover:opacity-80 transition-opacity"
          >
            <img
              src={site.logoUrl || '/logo.png'}
              alt="Matia Anchalik Rongali Bihu Sanmilani logo"
              width={36}
              height={36}
              decoding="async"
              onError={(e) => {
                if (!e.currentTarget.src.endsWith('/logo.png')) {
                  e.currentTarget.src = '/logo.png';
                }
              }}
              className={`h-8 sm:h-9 w-8 sm:w-9 object-contain shrink-0 transition-[filter] duration-300 ${
                !isSolid || theme === 'dark'
                  ? 'drop-shadow-[0_0_6px_rgba(239,229,206,0.48)]'
                  : 'drop-shadow-[0_1px_2px_rgba(28,16,12,0.16)]'
              }`}
            />
            <span className="truncate max-w-[146px] min-[375px]:max-w-[195px] sm:max-w-none">
              {site.brand[lang] || site.brand.en}
            </span>
          </a>

          {/* Zone 2: Dynamic CMS navigation links + Clean Text-Only Assamese Calendar dropdown */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 lg:gap-8 font-kicker"
          >
            {navLinks.map((item) => {
              const isExternal = /^https?:\/\//i.test(item.href);
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  onClick={!isExternal ? (e) => handleAnchorClick(e, item.href) : undefined}
                  className="relative py-1 whitespace-nowrap shrink-0 transition-opacity hover:opacity-70 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-full after:bg-[var(--crimson)] after:scale-x-0 after:origin-left after:transition-transform after:duration-200 hover:after:scale-x-100"
                >
                  {item.label[lang] || item.label.en}
                </a>
              );
            })}

            {/* Strictly Text-Only Assamese Calendar Navigation Trigger (Zero Icons) */}
            <div
              ref={calendarMenuRef}
              className="relative"
              onMouseEnter={handleOpenCalendarHover}
              onMouseLeave={handleCloseCalendarHover}
            >
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={calendarMenuOpen}
                onClick={() => setCalendarMenuOpen((prev) => !prev)}
                className={`font-kicker relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-70 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-full after:bg-[var(--crimson)] after:origin-left after:transition-transform after:duration-200 ${
                  activeCalendarYear || calendarMenuOpen
                    ? 'after:scale-x-100'
                    : 'after:scale-x-0 hover:after:scale-x-100'
                }`}
              >
                <span lang={lang === 'as' ? 'as' : undefined} className="not-italic">
                  {lang === 'as' ? 'অসমীয়া কেলেণ্ডাৰ' : 'Assamese Calendar'}
                </span>
              </button>

              <AnimatePresence>
                {calendarMenuOpen && (
                  <motion.div
                    role="menu"
                    aria-label="Assamese Calendar editions"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute right-0 top-full pt-3 w-[280px] z-50"
                  >
                    <div className="bg-[var(--bg)] text-[var(--ink)] border border-[var(--line-strong)] shadow-[0_14px_34px_rgba(12,6,5,0.22)]">
                      <div className="px-4 py-2.5 border-b border-[var(--line)] bg-[var(--surface)]/75">
                        <p className="text-[10px] tracking-[0.18em] uppercase text-[var(--crimson)] font-semibold">
                          {lang === 'as' ? (
                            <span lang="as" className="not-italic tracking-normal text-xs">
                              অসমীয়া পঞ্জিকা · নিৰ্বাচন কৰক
                            </span>
                          ) : (
                            'Official Assamese Panjika'
                          )}
                        </p>
                      </div>

                      <div className="divide-y divide-[var(--line)]">
                        {CALENDAR_MENU_OPTIONS.map((opt) => {
                          const isActive = activeCalendarYear === opt.year;
                          return (
                            <a
                              key={opt.year}
                              role="menuitem"
                              href={opt.path}
                              onClick={(e) => handleCalendarRouteClick(e, opt.path)}
                              className={`block px-4 py-3.5 transition-colors ${
                                isActive
                                  ? 'bg-[var(--surface)] text-[var(--crimson)]'
                                  : 'hover:bg-[var(--surface)]/75 text-[var(--ink)]'
                              }`}
                            >
                              <span
                                lang={lang === 'as' ? 'as' : undefined}
                                className="not-italic block text-sm font-semibold tracking-normal normal-case"
                              >
                                {lang === 'as' ? opt.labelAs : opt.labelEn}
                              </span>
                              <span
                                lang="as"
                                className="not-italic block text-xs text-[var(--mute)] tracking-normal normal-case mt-0.5"
                              >
                                {opt.bhaskarabdaAs}
                              </span>
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* Zone 3: Language Toggle & Mobile Menu Trigger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {features.enableLanguageToggle && (
              <button
                type="button"
                onClick={onToggleLang}
                className={`px-2.5 sm:px-3.5 py-1.5 text-xs font-medium tracking-wider border transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                  isSolid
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
            className="fixed inset-0 z-[90] md:hidden bg-[#0c0605]/75 backdrop-blur-sm flex justify-end"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-[86vw] max-w-sm h-[100dvh] max-h-[100dvh] bg-[var(--bg)] text-[var(--ink)] border-l border-[var(--line)] flex flex-col overflow-hidden px-5 sm:px-7"
              style={{
                paddingTop: 'calc(20px + env(safe-area-inset-top, 0px))',
              }}
            >
              <div className="shrink-0 flex items-center justify-between gap-2 pb-5 border-b border-[var(--line)]">
                <div className="inline-flex items-center gap-2 min-w-0">
                  <img
                    src={site.logoUrl || '/logo.png'}
                    alt="Matia Anchalik Rongali Bihu Sanmilani logo"
                    decoding="async"
                    onError={(e) => {
                      if (!e.currentTarget.src.endsWith('/logo.png')) {
                        e.currentTarget.src = '/logo.png';
                      }
                    }}
                    className={`h-8 sm:h-9 w-auto object-contain shrink-0 ${
                      theme === 'dark'
                        ? 'drop-shadow-[0_0_6px_rgba(239,229,206,0.45)]'
                        : ''
                    }`}
                  />
                  <span className="font-kicker text-[var(--crimson)] truncate">
                    {site.brand[lang] || site.brand.en}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="inline-flex items-center justify-center w-10 h-10 -mr-2 shrink-0 cursor-pointer"
                  aria-label={UI_COPY.nav.closeMenu[lang]}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-5 sm:py-7">
                <nav aria-label="Mobile menu links" className="flex flex-col gap-1">
                  {navLinks.map((item, index) => {
                    const isExternal = /^https?:\/\//i.test(item.href);
                    return (
                      <a
                        key={item.id}
                        href={item.href}
                        target={isExternal ? '_blank' : undefined}
                        rel={isExternal ? 'noopener noreferrer' : undefined}
                        onClick={(e) =>
                          !isExternal
                            ? handleAnchorClick(e, item.href, true)
                            : setDrawerOpen(false)
                        }
                        className="flex items-baseline justify-between gap-3 py-3 sm:py-3.5 border-b border-[var(--line)] font-editorial text-2xl sm:text-3xl hover:text-[var(--crimson)] transition-colors"
                      >
                        <span className="break-words">{item.label[lang] || item.label.en}</span>
                        <span className="font-kicker text-[var(--mute)] tabular-nums shrink-0">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                      </a>
                    );
                  })}

                  {/* Mobile Tap Accordion for Official Assamese Calendar */}
                  <div className="border-b border-[var(--line)]">
                    <button
                      type="button"
                      aria-expanded={mobileCalendarOpen}
                      onClick={() => setMobileCalendarOpen((prev) => !prev)}
                      className={`w-full flex items-baseline justify-between gap-3 py-3 sm:py-3.5 font-editorial text-2xl sm:text-3xl text-left transition-colors cursor-pointer ${
                        activeCalendarYear || mobileCalendarOpen
                          ? 'text-[var(--crimson)]'
                          : 'hover:text-[var(--crimson)]'
                      }`}
                    >
                      <span lang={lang === 'as' ? 'as' : undefined} className="not-italic break-words">
                        {lang === 'as' ? 'অসমীয়া কেলেণ্ডাৰ' : 'Assamese Calendar'}
                      </span>
                      <span className="font-kicker text-[var(--mute)] tabular-nums shrink-0">
                        {String(navLinks.length + 1).padStart(2, '0')}
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {mobileCalendarOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="pb-3 pl-3 space-y-2 border-l border-[var(--line-strong)] ml-1 mb-2">
                            {CALENDAR_MENU_OPTIONS.map((opt) => {
                              const isActive = activeCalendarYear === opt.year;
                              return (
                                <a
                                  key={opt.year}
                                  href={opt.path}
                                  onClick={(e) => handleCalendarRouteClick(e, opt.path, true)}
                                  className={`block py-2 px-3 transition-colors ${
                                    isActive
                                      ? 'bg-[var(--surface)] text-[var(--crimson)]'
                                      : 'hover:bg-[var(--surface)]/70 text-[var(--ink)]'
                                  }`}
                                >
                                  <span
                                    lang={lang === 'as' ? 'as' : undefined}
                                    className="not-italic block text-base font-semibold"
                                  >
                                    {lang === 'as' ? opt.labelAs : opt.labelEn}
                                  </span>
                                  <span
                                    lang="as"
                                    className="not-italic block text-xs text-[var(--mute)] mt-0.5"
                                  >
                                    {opt.bhaskarabdaAs}
                                  </span>
                                </a>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </nav>
              </div>

              <div
                className="shrink-0 space-y-4 pt-4 pb-6 border-t border-[var(--line)] bg-[var(--bg)]"
                style={{
                  paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))',
                }}
              >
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

                <div className="flex items-center justify-between pt-1">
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
