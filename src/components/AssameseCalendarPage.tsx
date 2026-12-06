import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Grid3x3,
  LayoutGrid,
  Loader2,
  Check,
} from 'lucide-react';
import { Language } from '../data/festivalData';
import {
  AssameseDayCell,
  CalendarMonthData,
  CalendarYear,
  GREGORIAN_MONTHS,
  WEEKDAYS,
  getCalendarYearData,
  getTodayIsoLocal,
  toAssameseDigits,
} from '../data/assameseCalendarData';
import { SiteStateData } from '../types/cms';
import { Navbar } from './Navbar';
import { GamosaWeaveDivider } from './AssameseAnimations';
import { downloadOfficialCalendarPdf } from '../utils/calendarPdfGenerator';

const FooterSection = lazy(() =>
  import('./FooterSection').then((m) => ({ default: m.FooterSection }))
);
const UpiDonationModal = lazy(() =>
  import('./UpiDonationModal').then((m) => ({ default: m.UpiDonationModal }))
);

interface AssameseCalendarPageProps {
  year: CalendarYear;
  lang: Language;
  onToggleLang: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  site: SiteStateData;
  customBlocksCount: number;
  appearanceStyle: React.CSSProperties;
  onNavigate: (path: string) => void;
  onOpenAdmin?: () => void;
}

type ViewMode = 'month' | 'wall';

function getInitialMonthAndDay(year: CalendarYear, todayIso: string): { monthIndex: number; isoDate: string } {
  const todayYear = Number(todayIso.slice(0, 4));
  if (todayYear === year) {
    const monthIndex = Math.max(0, Math.min(11, Number(todayIso.slice(5, 7)) - 1));
    return { monthIndex, isoDate: todayIso };
  }
  // Default to April (Bohag / Rongali Bihu month) for upcoming/archive calendar years
  return { monthIndex: 3, isoDate: `${year}-04-15` };
}

function TithiSymbol({ type }: { type: 'purnima' | 'amavasya' | 'ekadashi' }) {
  if (type === 'purnima') {
    return (
      <span
        title="Purnima / পূৰ্ণিমা"
        className="inline-block w-2.5 h-2.5 rounded-full bg-[var(--gold)] border border-[var(--crimson)] shrink-0"
        aria-label="Purnima"
      />
    );
  }
  if (type === 'amavasya') {
    return (
      <span
        title="Amavasya / অমাৱস্যা"
        className="inline-block w-2.5 h-2.5 rounded-full border-[1.5px] border-[var(--ink)] shrink-0"
        aria-label="Amavasya"
      />
    );
  }
  return (
    <span
      title="Ekadashi / একাদশী"
      className="inline-block w-2 h-2 rotate-45 bg-[var(--crimson)] shrink-0"
      aria-label="Ekadashi"
    />
  );
}

export function AssameseCalendarPage({
  year,
  lang,
  onToggleLang,
  theme,
  onToggleTheme,
  site,
  customBlocksCount,
  appearanceStyle,
  onNavigate,
  onOpenAdmin,
}: AssameseCalendarPageProps) {
  const todayIso = useMemo(() => getTodayIsoLocal(), []);
  const yearData = useMemo(() => getCalendarYearData(year), [year]);

  const initial = useMemo(() => getInitialMonthAndDay(year, todayIso), [year, todayIso]);
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [activeMonthIndex, setActiveMonthIndex] = useState<number>(initial.monthIndex);
  const [selectedIso, setSelectedIso] = useState<string>(initial.isoDate);
  const [donateOpen, setDonateOpen] = useState(false);
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'generating' | 'done' | 'error'>('idle');

  // Re-sync active month/date when switching between 2026 and 2027
  useEffect(() => {
    const next = getInitialMonthAndDay(year, todayIso);
    setActiveMonthIndex(next.monthIndex);
    setSelectedIso(next.isoDate);
    setPdfStatus('idle');
  }, [year, todayIso]);

  const activeMonth: CalendarMonthData = yearData.months[activeMonthIndex];

  const selectedDay: AssameseDayCell = useMemo(() => {
    const found = activeMonth.days.find((d) => d.isoDate === selectedIso);
    return found || activeMonth.days[0];
  }, [activeMonth, selectedIso]);

  const monthHighlights = useMemo(() => {
    return activeMonth.days.filter(
      (d) =>
        d.isSankranti ||
        d.events.length > 0 ||
        d.tithi?.type === 'purnima' ||
        d.tithi?.type === 'amavasya' ||
        d.isoDate === `${year}-04-14`
    );
  }, [activeMonth, year]);

  const handleSelectMonth = (idx: number, focusIso?: string) => {
    const clamped = Math.max(0, Math.min(11, idx));
    setActiveMonthIndex(clamped);
    const targetMonth = yearData.months[clamped];
    if (focusIso && targetMonth.days.some((d) => d.isoDate === focusIso)) {
      setSelectedIso(focusIso);
    } else if (todayIso.startsWith(`${year}-${String(clamped + 1).padStart(2, '0')}`)) {
      setSelectedIso(todayIso);
    } else if (clamped === 3) {
      setSelectedIso(`${year}-04-15`);
    } else if (targetMonth.sankrantiDay) {
      setSelectedIso(targetMonth.sankrantiDay.isoDate);
    } else {
      setSelectedIso(targetMonth.days[0].isoDate);
    }
  };

  const handleJumpToRongaliBihu = () => {
    setViewMode('month');
    handleSelectMonth(3, `${year}-04-14`);
  };

  const handleJumpToToday = () => {
    const todayYear = Number(todayIso.slice(0, 4));
    if (todayYear === 2026 || todayYear === 2027) {
      if (todayYear !== year) {
        onNavigate(`/calendar/${todayYear}`);
      } else {
        const mIdx = Number(todayIso.slice(5, 7)) - 1;
        setViewMode('month');
        handleSelectMonth(mIdx, todayIso);
      }
    }
  };

  const handleDownloadPdf = async () => {
    if (pdfStatus === 'generating') return;
    setPdfStatus('generating');
    try {
      await downloadOfficialCalendarPdf(year, lang, site.logoUrl);
      setPdfStatus('done');
      window.setTimeout(() => setPdfStatus('idle'), 2800);
    } catch {
      setPdfStatus('error');
      window.setTimeout(() => setPdfStatus('idle'), 3500);
    }
  };

  const isTodayInRange = todayIso.startsWith('2026-') || todayIso.startsWith('2027-');
  const { features } = site.appearance;

  return (
    <div
      lang={lang}
      style={appearanceStyle}
      className={`${theme === 'dark' ? 'dark' : ''} min-h-[100svh] flex flex-col bg-[var(--bg)] text-[var(--ink)] selection:bg-[var(--crimson)] selection:text-[#efe5ce]`}
    >
      <div className="paper-grain" aria-hidden="true" />

      <Navbar
        lang={lang}
        onToggleLang={onToggleLang}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onOpenDonate={() => setDonateOpen(true)}
        site={site}
        customBlocksCount={customBlocksCount}
        onNavigate={onNavigate}
        solidHeader
        activeCalendarYear={year}
      />

      <main className="flex-1 pt-[60px]">
        {/* Official Committee Masthead */}
        <section className="relative border-b border-[var(--line)] bg-[var(--surface)]/55">
          <div className="max-w-[1440px] mx-auto px-[4vw] pt-7 pb-8 sm:pt-10 sm:pb-10">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="inline-flex items-center gap-2 font-kicker text-[var(--mute)] hover:text-[var(--crimson)] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{lang === 'as' ? 'মূল পৃষ্ঠালৈ ঘূৰি যাওক' : 'Back to Sanmilani Home'}</span>
              </button>

              <p className="font-kicker text-[var(--mute)] tabular-nums">
                {lang === 'as' ? (
                  <span lang="as" className="not-italic">
                    মাটিয়া, গোৱালপাৰা, অসম · ভাস্কৰাব্দ {yearData.bhaskarabdaAs}
                  </span>
                ) : (
                  <>
                    Matia, Goalpara, Assam · Bhaskarabda{' '}
                    <span lang="as" className="not-italic">
                      {yearData.bhaskarabdaAs}
                    </span>
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-10">
              <div className="flex items-start sm:items-center gap-4 sm:gap-6">
                <img
                  src={site.logoUrl || '/logo.webp'}
                  alt="Matia Anchalik Rongali Bihu Sanmilani official logo"
                  width={84}
                  height={84}
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith('/logo.png')) {
                      e.currentTarget.src = '/logo.png';
                    }
                  }}
                  className={`w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0 ${
                    theme === 'dark'
                      ? 'drop-shadow-[0_0_8px_rgba(239,229,206,0.35)]'
                      : 'drop-shadow-[0_2px_4px_rgba(28,16,12,0.14)]'
                  }`}
                />
                <div>
                  <p className="font-kicker text-[var(--crimson)] mb-1.5">
                    {lang === 'as' ? (
                      <span lang="as" className="not-italic">
                        মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনী
                      </span>
                    ) : (
                      'Matia Anchalik Rongali Bihu Sanmilani'
                    )}
                  </p>
                  <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl leading-[1.08] tracking-tight text-[var(--ink)]">
                    <span lang="as" className="not-italic">
                      অসমীয়া কেলেণ্ডাৰ
                    </span>{' '}
                    <span className="text-[var(--mute)] font-light">/</span>{' '}
                    <span>Assamese Panjika</span>
                  </h1>
                  <p className="mt-2 text-sm sm:text-base text-[var(--mute)] flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-semibold text-[var(--ink)] tabular-nums">{year}</span>
                    <span aria-hidden="true">·</span>
                    <span lang="as" className="not-italic text-[var(--crimson)] font-medium">
                      ভাস্কৰাব্দ {yearData.bhaskarabdaAs}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {lang === 'as' ? (
                        <span lang="as" className="not-italic">
                          মাটিয়া, গোৱালপাৰা, অসম
                        </span>
                      ) : (
                        'Matia, Goalpara, Assam'
                      )}
                    </span>
                  </p>
                </div>
              </div>

              {/* Primary Official PDF Download Action */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={pdfStatus === 'generating'}
                  className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 bg-[var(--crimson)] text-[#efe5ce] hover:opacity-92 disabled:opacity-70 transition-opacity font-kicker tracking-[0.14em] cursor-pointer"
                >
                  {pdfStatus === 'generating' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {lang === 'as' ? (
                          <span lang="as" className="not-italic">
                            পিডিএফ প্ৰস্তুত হৈ আছে…
                          </span>
                        ) : (
                          'Preparing Official A4 PDF…'
                        )}
                      </span>
                    </>
                  ) : pdfStatus === 'done' ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>
                        {lang === 'as' ? (
                          <span lang="as" className="not-italic">
                            ডাউনলোড সম্পূৰ্ণ ({toAssameseDigits(year)})
                          </span>
                        ) : (
                          `Downloaded ${year} Calendar PDF`
                        )}
                      </span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>
                        {lang === 'as' ? (
                          <span lang="as" className="not-italic">
                            {toAssameseDigits(year)} কেলেণ্ডাৰ পিডিএফ ডাউনলোড
                          </span>
                        ) : (
                          `Download ${year} Official PDF`
                        )}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {pdfStatus === 'error' && (
              <p className="mt-3 text-xs text-[var(--crimson)]">
                {lang === 'as'
                  ? 'পিডিএফ প্ৰস্তুত কৰোতে সমস্যা হৈছে। অনুগ্ৰহ কৰি পুনৰ চেষ্টা কৰক।'
                  : 'Could not generate PDF in this browser. Please try again.'}
              </p>
            )}
          </div>
        </section>

        {features.showGamosaDividers && <GamosaWeaveDivider />}

        {/* Operational Controls Bar */}
        <section className="border-b border-[var(--line)] bg-[var(--bg)]">
          <div className="max-w-[1440px] mx-auto px-[4vw] py-4 flex flex-wrap items-center justify-between gap-3">
            {/* Year Switcher */}
            <div className="flex items-center border border-[var(--line-strong)]">
              {([2026, 2027] as CalendarYear[]).map((yr) => {
                const isSelected = yr === year;
                const bhaskar = yr === 2026 ? '১৪৩২–১৪৩৩' : '১৪৩৩–১৪৩৪';
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => {
                      if (!isSelected) onNavigate(`/calendar/${yr}`);
                    }}
                    className={`px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--ink)] text-[var(--bg)]'
                        : 'text-[var(--ink)] hover:bg-[var(--surface)]'
                    }`}
                  >
                    <span className="tabular-nums font-semibold">{yr}</span>
                    <span
                      lang="as"
                      className={`not-italic ml-1.5 text-[11px] sm:text-xs ${
                        isSelected ? 'opacity-80' : 'text-[var(--mute)]'
                      }`}
                    >
                      ({bhaskar})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right controls: Quick Jumps + View Mode */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              {isTodayInRange && (
                <button
                  type="button"
                  onClick={handleJumpToToday}
                  className="px-3 py-2 text-xs font-kicker border border-[var(--line)] hover:border-[var(--line-strong)] text-[var(--ink)] transition-colors cursor-pointer"
                >
                  {lang === 'as' ? (
                    <span lang="as" className="not-italic">
                      আজি
                    </span>
                  ) : (
                    'Today'
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleJumpToRongaliBihu}
                className="px-3 py-2 text-xs font-kicker border border-[var(--gold)]/70 bg-[var(--gold)]/12 text-[var(--ink)] hover:bg-[var(--gold)]/22 transition-colors cursor-pointer"
              >
                {lang === 'as' ? (
                  <span lang="as" className="not-italic">
                    ৰঙালী বিহু (১৪–২০ এপ্ৰিল)
                  </span>
                ) : (
                  'Rongali Bihu (Apr 14–20)'
                )}
              </button>

              <div className="flex items-center border border-[var(--line-strong)]" role="tablist" aria-label="Calendar view mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'month'}
                  onClick={() => setViewMode('month')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-kicker transition-colors cursor-pointer ${
                    viewMode === 'month'
                      ? 'bg-[var(--crimson)] text-[#efe5ce]'
                      : 'text-[var(--ink)] hover:bg-[var(--surface)]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'as' ? (
                      <span lang="as" className="not-italic">
                        মাহেকীয়া
                      </span>
                    ) : (
                      'Month View'
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'wall'}
                  onClick={() => setViewMode('wall')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-kicker transition-colors cursor-pointer ${
                    viewMode === 'wall'
                      ? 'bg-[var(--crimson)] text-[#efe5ce]'
                      : 'text-[var(--ink)] hover:bg-[var(--surface)]'
                  }`}
                >
                  <Grid3x3 className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'as' ? (
                      <span lang="as" className="not-italic">
                        ১২-মাহৰ কেলেণ্ডাৰ
                      </span>
                    ) : (
                      '12-Month Wall'
                    )}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Main Calendar Content */}
        <section className="max-w-[1440px] mx-auto px-[4vw] py-8 sm:py-10">
          {viewMode === 'month' ? (
            <div className="space-y-6">
              {/* 12-Month Quick Index Bar */}
              <div
                className="flex items-center gap-1 overflow-x-auto pb-2 border-b border-[var(--line)] scrollbar-none"
                role="tablist"
                aria-label="Select month"
              >
                {GREGORIAN_MONTHS.map((m, idx) => {
                  const isActive = idx === activeMonthIndex;
                  const isBihuMonth = idx === 3;
                  return (
                    <button
                      key={m.en}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectMonth(idx)}
                      className={`relative px-3 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? 'text-[var(--crimson)] font-semibold'
                          : 'text-[var(--mute)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <span lang={lang === 'as' ? 'as' : undefined} className="not-italic">
                        {lang === 'as' ? m.as : m.shortEn}
                      </span>
                      {isBihuMonth && (
                        <span
                          className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--gold)] ml-1.5 align-middle"
                          title="Rongali Bihu"
                        />
                      )}
                      {isActive && (
                        <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--crimson)]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* 12-Column Editorial Split: Interactive Grid + Curatorial Day Ledger */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left 8 columns: Month Grid */}
                <div className="lg:col-span-8 space-y-4">
                  {/* Month Header with Prev/Next */}
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <div className="flex items-baseline gap-3 flex-wrap">
                        <h2 className="font-editorial text-3xl sm:text-4xl text-[var(--ink)] leading-none">
                          <span lang={lang === 'as' ? 'as' : undefined} className="not-italic">
                            {lang === 'as' ? activeMonth.nameAs : activeMonth.nameEn}
                          </span>{' '}
                          <span className="tabular-nums text-[var(--mute)] font-normal">
                            {lang === 'as' ? (
                              <span lang="as" className="not-italic">
                                {toAssameseDigits(year)}
                              </span>
                            ) : (
                              year
                            )}
                          </span>
                        </h2>
                        <span
                          lang="as"
                          className="not-italic text-base sm:text-lg font-semibold text-[var(--crimson)]"
                        >
                          {activeMonth.assameseSpanAs} · {activeMonth.bhaskarabdaSpanAs}
                        </span>
                      </div>

                      {activeMonth.sankrantiDay && (
                        <p className="mt-1.5 text-xs sm:text-sm text-[var(--mute)]">
                          {lang === 'as' ? (
                            <span lang="as" className="not-italic">
                              সংক্ৰান্তি:{' '}
                              <strong className="text-[var(--ink)]">
                                {toAssameseDigits(activeMonth.sankrantiDay.day)} {activeMonth.nameAs}
                              </strong>{' '}
                              — ১ {activeMonth.sankrantiDay.assameseMonthAs} আৰম্ভ
                            </span>
                          ) : (
                            <>
                              Sankranti transition:{' '}
                              <strong className="text-[var(--ink)]">
                                {activeMonth.sankrantiDay.day} {activeMonth.shortEn}
                              </strong>{' '}
                              —{' '}
                              <span lang="as" className="not-italic text-[var(--crimson)] font-medium">
                                ১ {activeMonth.sankrantiDay.assameseMonthAs}
                              </span>{' '}
                              ({activeMonth.sankrantiDay.assameseMonthEn})
                            </>
                          )}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSelectMonth(activeMonthIndex - 1)}
                        disabled={activeMonthIndex === 0}
                        aria-label="Previous month"
                        className="w-9 h-9 inline-flex items-center justify-center border border-[var(--line-strong)] disabled:opacity-35 hover:bg-[var(--surface)] transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectMonth(activeMonthIndex + 1)}
                        disabled={activeMonthIndex === 11}
                        aria-label="Next month"
                        className="w-9 h-9 inline-flex items-center justify-center border border-[var(--line-strong)] disabled:opacity-35 hover:bg-[var(--surface)] transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Special April 14-20 Matia Anchalik Rongali Bihu Sanmilani Ceremonial Note */}
                  {activeMonthIndex === 3 && (
                    <div className="px-4 py-3 border border-[var(--gold)]/70 bg-[var(--gold)]/12 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-kicker text-[var(--crimson)]">
                          {lang === 'as' ? (
                            <span lang="as" className="not-italic">
                              ১৪–২০ এপ্ৰিল {toAssameseDigits(year)} · ব’হাগ বিহু সপ্তাহ
                            </span>
                          ) : (
                            `April 14–20, ${year} · Highlighted Festival Week`
                          )}
                        </p>
                        <p className="text-sm sm:text-base font-medium text-[var(--ink)] mt-0.5">
                          {lang === 'as' ? (
                            <span lang="as" className="not-italic">
                              মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনী · মাটিয়া, গোৱালপাৰা, অসম
                            </span>
                          ) : (
                            <>
                              Matia Anchalik Rongali Bihu Sanmilani{' '}
                              <span lang="as" className="not-italic text-[var(--crimson)]">
                                (১ ব'হাগ — নৱবৰ্ষ {yearData.months[3].days[14].bhaskarabdaYearAs})
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 7-Column Calendar Matrix */}
                  <div className="border-t border-l border-[var(--line-strong)] bg-[var(--bg)]">
                    {/* Weekday Row */}
                    <div className="grid grid-cols-7 bg-[var(--surface)]/80">
                      {WEEKDAYS.map((wd, i) => (
                        <div
                          key={wd.en}
                          className={`py-2.5 px-1 sm:px-2 text-center border-r border-b border-[var(--line)] text-[11px] sm:text-xs font-kicker ${
                            i === 0 ? 'text-[var(--crimson)] font-semibold' : 'text-[var(--mute)]'
                          }`}
                        >
                          <span lang={lang === 'as' ? 'as' : undefined} className="not-italic">
                            {lang === 'as' ? wd.shortAs : wd.shortEn}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Day Cells */}
                    <div className="grid grid-cols-7">
                      {Array.from({ length: activeMonth.firstWeekday }).map((_, emptyIdx) => (
                        <div
                          key={`empty-${emptyIdx}`}
                          className="min-h-[82px] sm:min-h-[106px] md:min-h-[116px] border-r border-b border-[var(--line)] bg-[var(--surface)]/25"
                          aria-hidden="true"
                        />
                      ))}

                      {activeMonth.days.map((cell) => {
                        const isToday = cell.isoDate === todayIso;
                        const isSelected = cell.isoDate === selectedDay.isoDate;
                        const isRedDate = cell.dayOfWeek === 0 || cell.isHoliday;
                        const primaryEvent = cell.events[0];

                        return (
                          <button
                            key={cell.isoDate}
                            type="button"
                            onClick={() => setSelectedIso(cell.isoDate)}
                            aria-pressed={isSelected}
                            className={`relative min-h-[82px] sm:min-h-[106px] md:min-h-[116px] p-1.5 sm:p-2.5 border-r border-b border-[var(--line)] text-left flex flex-col justify-between transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--crimson)] ${
                              cell.isRongaliBihuSanmilani
                                ? 'bg-[var(--gold)]/16 hover:bg-[var(--gold)]/24'
                                : cell.isSankranti
                                  ? 'bg-[var(--crimson)]/[0.06] hover:bg-[var(--crimson)]/[0.11]'
                                  : 'hover:bg-[var(--surface)]/65'
                            } ${
                              isSelected
                                ? 'ring-[1.5px] ring-inset ring-[var(--crimson)] bg-[var(--surface)]/80'
                                : ''
                            }`}
                          >
                            {/* Sankranti or Sanmilani top hairline */}
                            {(cell.isSankranti || cell.isRongaliBihuSanmilani) && (
                              <span
                                aria-hidden="true"
                                className={`absolute top-0 left-0 right-0 h-[2.5px] ${
                                  cell.isSankranti ? 'bg-[var(--crimson)]' : 'bg-[var(--gold)]'
                                }`}
                              />
                            )}

                            {/* Top row: English date + Tithi marker */}
                            <div className="flex items-start justify-between gap-1 w-full">
                              <span
                                className={`inline-flex items-center justify-center tabular-nums text-sm sm:text-lg font-semibold leading-none ${
                                  isToday
                                    ? 'bg-[var(--crimson)] text-[#efe5ce] px-1.5 py-1 -ml-0.5 -mt-0.5'
                                    : isRedDate
                                      ? 'text-[var(--crimson)]'
                                      : 'text-[var(--ink)]'
                                }`}
                              >
                                {cell.day}
                              </span>

                              {cell.tithi && <TithiSymbol type={cell.tithi.type} />}
                            </div>

                            {/* Middle: Upright Assamese Date (+ Month on Sankranti or 1st) */}
                            <div className="mt-1">
                              <span
                                lang="as"
                                className={`not-italic block leading-tight ${
                                  cell.isSankranti
                                    ? 'text-[11px] sm:text-xs font-semibold text-[var(--crimson)]'
                                    : 'text-[11px] sm:text-xs text-[var(--mute)]'
                                }`}
                              >
                                {cell.isSankranti || cell.day === 1
                                  ? `${cell.assameseDayAs} ${cell.assameseMonthAs}`
                                  : cell.assameseDayAs}
                              </span>
                            </div>

                            {/* Bottom: Primary Festival or Tithi label */}
                            <div className="mt-auto pt-1 w-full min-h-[16px]">
                              {primaryEvent ? (
                                <span
                                  lang={lang === 'as' ? 'as' : undefined}
                                  className={`not-italic block text-[9.5px] sm:text-[11px] leading-tight line-clamp-2 ${
                                    primaryEvent.category === 'bihu' || cell.isRongaliBihuSanmilani
                                      ? 'font-semibold text-[var(--crimson)]'
                                      : 'text-[var(--ink)]/90'
                                  }`}
                                >
                                  {lang === 'as' ? primaryEvent.nameAs : primaryEvent.nameEn}
                                </span>
                              ) : cell.isRongaliBihuSanmilani ? (
                                <span
                                  lang={lang === 'as' ? 'as' : undefined}
                                  className="not-italic block text-[9.5px] sm:text-[10.5px] leading-tight text-[var(--crimson)] font-medium line-clamp-1"
                                >
                                  {lang === 'as' ? 'বিহু সন্মিলনী' : 'Bihu Sanmilani'}
                                </span>
                              ) : cell.tithi ? (
                                <span
                                  lang="as"
                                  className="not-italic block text-[9.5px] sm:text-[10.5px] leading-tight text-[var(--mute)] truncate"
                                >
                                  {cell.tithi.labelAs}
                                </span>
                              ) : null}
                            </div>
                          </button>
                        );
                      })}

                      {/* Trailing filler cells to close the last week row cleanly */}
                      {(() => {
                        const totalSlots = activeMonth.firstWeekday + activeMonth.days.length;
                        const remainder = totalSlots % 7;
                        const trailing = remainder === 0 ? 0 : 7 - remainder;
                        return Array.from({ length: trailing }).map((_, idx) => (
                          <div
                            key={`trail-${idx}`}
                            className="min-h-[82px] sm:min-h-[106px] md:min-h-[116px] border-r border-b border-[var(--line)] bg-[var(--surface)]/25"
                            aria-hidden="true"
                          />
                        ));
                      })()}
                    </div>
                  </div>

                  {/* Subtle Legend Strip */}
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[var(--mute)]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 bg-[var(--gold)]/30 border border-[var(--gold)]" />
                      <span>
                        {lang === 'as' ? (
                          <span lang="as" className="not-italic">
                            ১৪–২০ এপ্ৰিল: মাটিয়া ৰঙালী বিহু সন্মিলনী
                          </span>
                        ) : (
                          'Apr 14–20: Matia Rongali Bihu Sanmilani'
                        )}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-0.5 bg-[var(--crimson)]" />
                      <span lang="as" className="not-italic">
                        সংক্ৰান্তি (১ তাৰিখ)
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <TithiSymbol type="purnima" />
                      <span lang="as" className="not-italic">
                        পূৰ্ণিমা
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <TithiSymbol type="amavasya" />
                      <span lang="as" className="not-italic">
                        অমাৱস্যা
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <TithiSymbol type="ekadashi" />
                      <span lang="as" className="not-italic">
                        একাদশী
                      </span>
                    </span>
                  </div>
                </div>

                {/* Right 4 columns: Selected Day Ledger & Monthly Cultural Index */}
                <aside className="lg:col-span-4 space-y-6">
                  {/* Selected Day Inspection Card */}
                  <div className="border border-[var(--line-strong)] bg-[var(--surface)]/55 p-5 sm:p-6">
                    <p className="font-kicker text-[var(--crimson)] mb-2">
                      {selectedDay.isoDate === todayIso
                        ? lang === 'as'
                          ? 'আজিৰ তাৰিখ · নিৰ্বাচিত দিন'
                          : 'Today · Selected Date'
                        : lang === 'as'
                          ? 'নিৰ্বাচিত তাৰিখ'
                          : 'Selected Date'}
                    </p>

                    <h3 className="font-editorial text-2xl sm:text-3xl text-[var(--ink)] leading-tight tabular-nums">
                      {lang === 'as' ? (
                        <span lang="as" className="not-italic">
                          {WEEKDAYS[selectedDay.dayOfWeek].as}, {toAssameseDigits(selectedDay.day)}{' '}
                          {activeMonth.nameAs} {toAssameseDigits(year)}
                        </span>
                      ) : (
                        `${WEEKDAYS[selectedDay.dayOfWeek].en}, ${selectedDay.day} ${activeMonth.nameEn} ${year}`
                      )}
                    </h3>

                    <div className="mt-3 pt-3 border-t border-[var(--line)]">
                      <p className="text-xs font-kicker text-[var(--mute)] mb-1">
                        {lang === 'as' ? 'অসমীয়া তাৰিখ' : 'Assamese Panjika Date'}
                      </p>
                      <p lang="as" className="not-italic text-xl sm:text-2xl font-semibold text-[var(--crimson)]">
                        {selectedDay.assameseDayAs} {selectedDay.assameseMonthAs},{' '}
                        {selectedDay.bhaskarabdaYearAs} ভাস্কৰাব্দ
                      </p>
                      <p className="text-xs text-[var(--mute)] mt-0.5">
                        {selectedDay.assameseDay} {selectedDay.assameseMonthEn}, Bhaskarabda{' '}
                        {selectedDay.bhaskarabdaYear}
                      </p>
                    </div>

                    {selectedDay.isRongaliBihuSanmilani && (
                      <div className="mt-4 p-3 border border-[var(--gold)] bg-[var(--gold)]/15">
                        <p className="font-kicker text-[var(--crimson)] text-[11px]">
                          {lang === 'as' ? (
                            <span lang="as" className="not-italic">
                              বিশেষ উৎসৱ সপ্তাহ (১৪–২০ এপ্ৰিল)
                            </span>
                          ) : (
                            'Festival Week Highlight (Apr 14–20)'
                          )}
                        </p>
                        <p className="text-sm font-medium text-[var(--ink)] mt-1">
                          {lang === 'as' ? (
                            <span lang="as" className="not-italic">
                              মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনী · মাটিয়া, গোৱালপাৰা, অসম
                            </span>
                          ) : (
                            'Matia Anchalik Rongali Bihu Sanmilani · Matia, Goalpara, Assam'
                          )}
                        </p>
                      </div>
                    )}

                    {/* Tithi & Sankranti details */}
                    {(selectedDay.isSankranti || selectedDay.tithi) && (
                      <div className="mt-4 pt-3 border-t border-[var(--line)] space-y-2 text-sm">
                        {selectedDay.isSankranti && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[var(--mute)]">
                              {lang === 'as' ? 'সংক্ৰান্তি' : 'Sankranti'}
                            </span>
                            <span lang="as" className="not-italic font-semibold text-[var(--crimson)]">
                              ১ {selectedDay.assameseMonthAs} আৰম্ভ
                            </span>
                          </div>
                        )}
                        {selectedDay.tithi && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[var(--mute)] inline-flex items-center gap-1.5">
                              <TithiSymbol type={selectedDay.tithi.type} />
                              <span>{lang === 'as' ? 'তিথি' : 'Tithi'}</span>
                            </span>
                            <span className="font-medium text-[var(--ink)] text-right">
                              <span lang="as" className="not-italic">
                                {selectedDay.tithi.labelAs}
                              </span>
                              {lang === 'en' && (
                                <span className="text-xs text-[var(--mute)] ml-1.5">
                                  ({selectedDay.tithi.labelEn})
                                </span>
                              )}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Events for Selected Day */}
                    <div className="mt-4 pt-3 border-t border-[var(--line)]">
                      <p className="text-xs font-kicker text-[var(--mute)] mb-2">
                        {lang === 'as' ? 'উৎসৱ আৰু বন্ধৰ দিন' : 'Festivals & Observances'}
                      </p>
                      {selectedDay.events.length > 0 ? (
                        <ul className="space-y-2">
                          {selectedDay.events.map((ev, idx) => (
                            <li key={idx} className="text-sm text-[var(--ink)]">
                              <p className="font-semibold">
                                {lang === 'as' ? (
                                  <span lang="as" className="not-italic">
                                    {ev.nameAs}
                                  </span>
                                ) : (
                                  ev.nameEn
                                )}
                              </p>
                              {lang === 'en' && (
                                <p lang="as" className="not-italic text-xs text-[var(--mute)]">
                                  {ev.nameAs}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-[var(--mute)]">
                          {lang === 'as'
                            ? 'এই দিনটোত কোনো বিশেষ চৰকাৰী বন্ধ নাই।'
                            : 'No major public holiday listed for this date.'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Month Highlights Index */}
                  <div className="border border-[var(--line)] p-5 sm:p-6">
                    <h3 className="font-kicker text-[var(--crimson)] pb-3 border-b border-[var(--line)]">
                      {lang === 'as' ? (
                        <span lang="as" className="not-italic">
                          {activeMonth.nameAs} মাহৰ উল্লেখযোগ্য দিনসমূহ
                        </span>
                      ) : (
                        `${activeMonth.nameEn} Highlights & Tithis`
                      )}
                    </h3>

                    <div className="divide-y divide-[var(--line)] mt-1">
                      {monthHighlights.map((d) => {
                        const isActiveRow = d.isoDate === selectedDay.isoDate;
                        const labels: string[] = [];
                        if (d.isSankranti) {
                          labels.push(`১ ${d.assameseMonthAs} (Sankranti)`);
                        }
                        d.events.forEach((ev) => {
                          labels.push(lang === 'as' ? ev.nameAs : ev.nameEn);
                        });
                        if (d.tithi && (d.tithi.type === 'purnima' || d.tithi.type === 'amavasya')) {
                          const tLabel = lang === 'as' ? d.tithi.labelAs : `${d.tithi.labelEn} (${d.tithi.labelAs})`;
                          if (!labels.some((l) => l.toLowerCase().includes(d.tithi!.labelEn.toLowerCase()))) {
                            labels.push(tLabel);
                          }
                        }
                        if (d.isoDate === `${year}-04-14`) {
                          labels.push(
                            lang === 'as'
                              ? 'মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনী সপ্তাহ (১৪–২০ এপ্ৰিল)'
                              : 'Matia Anchalik Rongali Bihu Sanmilani (Apr 14–20)'
                          );
                        }

                        return (
                          <button
                            key={d.isoDate}
                            type="button"
                            onClick={() => setSelectedIso(d.isoDate)}
                            className={`w-full py-2.5 px-2 -mx-2 text-left flex items-baseline gap-3 transition-colors cursor-pointer ${
                              isActiveRow ? 'bg-[var(--surface)]' : 'hover:bg-[var(--surface)]/55'
                            }`}
                          >
                            <span className="tabular-nums text-xs font-semibold text-[var(--crimson)] w-12 shrink-0">
                              {d.day} {activeMonth.shortEn}
                            </span>
                            <span
                              lang="as"
                              className="not-italic text-xs text-[var(--mute)] w-16 shrink-0"
                            >
                              {d.assameseDayAs} {d.assameseMonthAs}
                            </span>
                            <span lang={lang === 'as' ? 'as' : undefined} className="not-italic text-xs sm:text-sm text-[var(--ink)] flex-1">
                              {labels.join(' · ')}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          ) : (
            /* Full 12-Month Wall Calendar View */
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--line)]">
                <div>
                  <p className="font-kicker text-[var(--crimson)]">
                    {lang === 'as' ? (
                      <span lang="as" className="not-italic">
                        সম্পূৰ্ণ ১২-মাহৰ দেৱাল কেলেণ্ডাৰ · {toAssameseDigits(year)}
                      </span>
                    ) : (
                      `Complete 12-Month Wall Calendar · ${year}`
                    )}
                  </p>
                  <p className="text-sm text-[var(--mute)] mt-1">
                    {lang === 'as'
                      ? 'যিকোনো মাহ বা তাৰিখত ক্লিক কৰি বিস্তৃত বিৱৰণ চাওক।'
                      : 'Select any month or date below to inspect its Assamese tithi and festival details.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--mute)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 bg-[var(--gold)]/30 border border-[var(--gold)]" />
                    <span>Apr 14–20 · Rongali Bihu Sanmilani</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <TithiSymbol type="purnima" />
                    <span lang="as" className="not-italic">পূৰ্ণিমা</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <TithiSymbol type="amavasya" />
                    <span lang="as" className="not-italic">অমাৱস্যা</span>
                  </span>
                </div>
              </div>

              {/* 3x4 Desktop Wall Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {yearData.months.map((month) => (
                  <article
                    key={month.monthIndex}
                    className="border border-[var(--line-strong)] bg-[var(--bg)] flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode('month');
                        handleSelectMonth(month.monthIndex);
                      }}
                      className="w-full px-4 py-3 bg-[var(--surface)]/85 border-b border-[var(--crimson)] flex items-baseline justify-between gap-2 text-left hover:bg-[var(--surface)] transition-colors cursor-pointer"
                    >
                      <span className="font-editorial text-xl font-semibold text-[var(--ink)]">
                        <span lang={lang === 'as' ? 'as' : undefined} className="not-italic">
                          {lang === 'as' ? month.nameAs : month.nameEn}
                        </span>
                      </span>
                      <span lang="as" className="not-italic text-xs font-semibold text-[var(--crimson)]">
                        {month.assameseSpanAs} · {month.bhaskarabdaSpanAs}
                      </span>
                    </button>

                    {/* Mini Weekday Header */}
                    <div className="grid grid-cols-7 border-b border-[var(--line)] bg-[var(--surface)]/35">
                      {WEEKDAYS.map((wd, i) => (
                        <div
                          key={wd.en}
                          className={`py-1.5 text-center text-[10px] font-kicker ${
                            i === 0 ? 'text-[var(--crimson)] font-semibold' : 'text-[var(--mute)]'
                          }`}
                        >
                          <span lang={lang === 'as' ? 'as' : undefined} className="not-italic">
                            {lang === 'as' ? wd.shortAs : wd.narrowEn}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Mini Month Grid */}
                    <div className="grid grid-cols-7 flex-1">
                      {Array.from({ length: month.firstWeekday }).map((_, i) => (
                        <div
                          key={`w-empty-${i}`}
                          className="h-11 border-r border-b border-[var(--line)]/60 bg-[var(--surface)]/15"
                          aria-hidden="true"
                        />
                      ))}

                      {month.days.map((cell) => {
                        const isToday = cell.isoDate === todayIso;
                        const isRed = cell.dayOfWeek === 0 || cell.isHoliday;
                        return (
                          <button
                            key={cell.isoDate}
                            type="button"
                            onClick={() => {
                              setViewMode('month');
                              handleSelectMonth(month.monthIndex, cell.isoDate);
                            }}
                            title={`${cell.day} ${month.nameEn} · ${cell.assameseDayAs} ${cell.assameseMonthAs}${
                              cell.events[0] ? ` · ${cell.events[0].nameEn}` : ''
                            }`}
                            className={`relative h-11 px-1 py-0.5 border-r border-b border-[var(--line)]/60 flex flex-col justify-between text-left transition-colors cursor-pointer ${
                              cell.isRongaliBihuSanmilani
                                ? 'bg-[var(--gold)]/20 hover:bg-[var(--gold)]/30'
                                : cell.isSankranti
                                  ? 'bg-[var(--crimson)]/[0.07] hover:bg-[var(--crimson)]/[0.14]'
                                  : 'hover:bg-[var(--surface)]/70'
                            } ${isToday ? 'ring-1 ring-inset ring-[var(--crimson)]' : ''}`}
                          >
                            {cell.isSankranti && (
                              <span
                                aria-hidden="true"
                                className="absolute top-0 left-0 right-0 h-[2px] bg-[var(--crimson)]"
                              />
                            )}
                            <div className="flex items-center justify-between w-full">
                              <span
                                className={`tabular-nums text-[12px] font-semibold leading-none ${
                                  isToday
                                    ? 'bg-[var(--crimson)] text-[#efe5ce] px-1 py-0.5'
                                    : isRed
                                      ? 'text-[var(--crimson)]'
                                      : 'text-[var(--ink)]'
                                }`}
                              >
                                {cell.day}
                              </span>
                              {cell.tithi?.type === 'purnima' && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold)] border border-[var(--crimson)]" />
                              )}
                              {cell.tithi?.type === 'amavasya' && (
                                <span className="w-1.5 h-1.5 rounded-full border border-[var(--ink)]" />
                              )}
                            </div>
                            <span
                              lang="as"
                              className={`not-italic text-[10px] leading-none self-end ${
                                cell.isSankranti
                                  ? 'text-[var(--crimson)] font-bold'
                                  : 'text-[var(--mute)]'
                              }`}
                            >
                              {cell.assameseDayAs}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Compact Month Footer */}
                    <div className="px-3 py-2 bg-[var(--surface)]/45 text-[11px] text-[var(--mute)] border-t border-[var(--line)] truncate">
                      {month.sankrantiDay && (
                        <span className="text-[var(--crimson)] font-medium mr-2">
                          {month.sankrantiDay.day} {month.shortEn}:{' '}
                          <span lang="as" className="not-italic">
                            ১ {month.sankrantiDay.assameseMonthAs}
                          </span>
                        </span>
                      )}
                      {month.monthIndex === 3 && (
                        <span className="text-[var(--ink)] font-medium">
                          · Apr 14–20: Matia Rongali Bihu Sanmilani
                        </span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* Annual Key Assam Festivals & Cultural Observances Directory */}
          <div className="mt-14 pt-10 border-t border-[var(--line-strong)]">
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
              <div>
                <p className="font-kicker text-[var(--crimson)]">
                  {lang === 'as' ? (
                    <span lang="as" className="not-italic">
                      অসমৰ মুখ্য উৎসৱ আৰু সাংস্কৃতিক দিৱসসমূহ · {toAssameseDigits(year)}
                    </span>
                  ) : (
                    `Major Assam Festivals & Cultural Observances · ${year}`
                  )}
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl text-[var(--ink)] mt-1">
                  {lang === 'as' ? (
                    <span lang="as" className="not-italic">
                      বাৰ্ষিক পঞ্জিকা সূচী (ভাস্কৰাব্দ {yearData.bhaskarabdaAs})
                    </span>
                  ) : (
                    <>
                      Annual Panjika Directory ·{' '}
                      <span lang="as" className="not-italic">
                        ভাস্কৰাব্দ {yearData.bhaskarabdaAs}
                      </span>
                    </>
                  )}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
              {yearData.keyFestivals.map((fest) => (
                <button
                  key={fest.isoDate}
                  type="button"
                  onClick={() => {
                    setViewMode('month');
                    handleSelectMonth(fest.monthIndex, fest.isoDate);
                    window.scrollTo({ top: 180, behavior: 'smooth' });
                  }}
                  className="py-3.5 px-2 flex items-baseline justify-between gap-4 text-left hover:bg-[var(--surface)]/55 transition-colors cursor-pointer"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="tabular-nums text-xs sm:text-sm font-semibold text-[var(--crimson)] w-16 shrink-0">
                      {fest.dateShortEn}
                    </span>
                    <span className="text-sm sm:text-base text-[var(--ink)] font-medium truncate">
                      {lang === 'as' ? (
                        <span lang="as" className="not-italic">
                          {fest.nameAs}
                        </span>
                      ) : (
                        fest.nameEn
                      )}
                    </span>
                  </div>
                  <span lang="as" className="not-italic text-xs sm:text-sm text-[var(--mute)] shrink-0">
                    {fest.assameseDateAs}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {features.showGamosaDividers && <GamosaWeaveDivider />}

        <Suspense fallback={<div className="min-h-[240px] bg-[#110807]" />}>
          <FooterSection
            lang={lang}
            theme={theme}
            onToggleTheme={onToggleTheme}
            onOpenDonate={() => setDonateOpen(true)}
            onOpenAdmin={onOpenAdmin}
            site={site}
            showContactHero={false}
          />
        </Suspense>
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
    </div>
  );
}
