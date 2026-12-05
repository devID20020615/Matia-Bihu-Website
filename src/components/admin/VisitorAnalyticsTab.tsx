import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownUp,
  BarChart3,
  Calendar,
  Download,
  Eye,
  Globe,
  Monitor,
  RefreshCw,
  Search,
  Share2,
  Smartphone,
  TrendingUp,
} from 'lucide-react';
import {
  LivePresenceSnapshot,
  TrafficAnalyticsData,
  fetchTrafficAnalyticsSnapshot,
  getAssamDateKeys,
} from '../../services/visitorAnalytics';
import { TrafficBucketRecord, TrafficReferrerSource } from '../../types/cms';

interface VisitorAnalyticsTabProps {
  livePresence: LivePresenceSnapshot;
  onToast: (msg: string) => void;
}

type TimeframeMode = 'days' | 'months' | 'years';
type DayRangeMode = '7d' | '30d' | 'all';
type SortMode = 'date_desc' | 'date_asc' | 'views_desc' | 'views_asc';
type ChartType = 'bar' | 'area';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const ALL_REFERRER_SOURCES: TrafficReferrerSource[] = [
  'WhatsApp',
  'Facebook',
  'Instagram',
  'Google Search',
  'Direct',
];

function formatPeriodLabel(periodKey: string, mode: TimeframeMode): string {
  if (mode === 'years') return periodKey;
  if (mode === 'months') {
    const [y, m] = periodKey.split('-');
    const monthIdx = Number(m) - 1;
    if (y && monthIdx >= 0 && monthIdx < 12) {
      return `${MONTH_NAMES[monthIdx]} ${y}`;
    }
    return periodKey;
  }
  const [y, m, d] = periodKey.split('-');
  const monthIdx = Number(m) - 1;
  if (y && d && monthIdx >= 0 && monthIdx < 12) {
    return `${Number(d)} ${MONTH_NAMES[monthIdx]} ${y}`;
  }
  return periodKey;
}

function formatShortChartAxisLabel(periodKey: string, mode: TimeframeMode): string {
  if (mode === 'years') return periodKey;
  if (mode === 'months') {
    const [y, m] = periodKey.split('-');
    const idx = Number(m) - 1;
    return idx >= 0 && idx < 12 ? `${MONTH_NAMES[idx]} '${y?.slice(2) || ''}` : periodKey;
  }
  const [, m, d] = periodKey.split('-');
  const idx = Number(m) - 1;
  return idx >= 0 && idx < 12 ? `${Number(d)} ${MONTH_NAMES[idx]}` : periodKey;
}

function buildRecentDayKeys(countDays: number): string[] {
  const keys: string[] = [];
  const now = new Date();
  for (let i = countDays - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86_400_000);
    keys.push(getAssamDateKeys(d).dateKey);
  }
  return keys;
}

function escapeCsvCell(value: string | number): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function friendlyPageLabel(path: string): string {
  if (path === '/' || !path) return 'Home · Festival Stage';
  if (path.toLowerCase().startsWith('/ticket/')) return `Pass · ${path.slice(8)}`;
  return path;
}

export function VisitorAnalyticsTab({ livePresence, onToast }: VisitorAnalyticsTabProps) {
  const [analytics, setAnalytics] = useState<TrafficAnalyticsData>({
    summary: { totalViews: 0 },
    daily: [],
    monthly: [],
    yearly: [],
    recentPageViews: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [timeframe, setTimeframe] = useState<TimeframeMode>('days');
  const [dayRange, setDayRange] = useState<DayRangeMode>('30d');
  const [monthMode, setMonthMode] = useState<'year_grid' | 'recorded'>('year_grid');
  const [sortBy, setSortBy] = useState<SortMode>('date_desc');
  const [searchQuery, setSearchQuery] = useState('');
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const loadAnalytics = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await fetchTrafficAnalyticsSnapshot();
      setAnalytics(data);
      if (isManual) onToast('Visitor analytics refreshed.');
    } catch (err) {
      if (isManual) {
        onToast(
          err instanceof Error
            ? `Failed to refresh analytics: ${err.message}`
            : 'Failed to load analytics.'
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [onToast]);

  useEffect(() => {
    void loadAnalytics(false);
  }, [loadAnalytics]);

  const { dateKey: todayKey, monthKey: thisMonthKey, yearKey: thisYearKey } = useMemo(
    () => getAssamDateKeys(),
    []
  );

  const kpi = useMemo(() => {
    const todayViews =
      analytics.daily.find((d) => d.periodKey === todayKey)?.count ?? 0;
    const monthViews =
      analytics.monthly.find((m) => m.periodKey === thisMonthKey)?.count ?? 0;
    const yearViews =
      analytics.yearly.find((y) => y.periodKey === thisYearKey)?.count ?? 0;
    const yearlySum = analytics.yearly.reduce((acc, y) => acc + y.count, 0);
    const totalViews = Math.max(analytics.summary.totalViews || 0, yearlySum);

    return { todayViews, monthViews, yearViews, totalViews };
  }, [analytics, todayKey, thisMonthKey, thisYearKey]);

  const baseRows = useMemo<TrafficBucketRecord[]>(() => {
    if (timeframe === 'days') {
      const map = new Map(analytics.daily.map((d) => [d.periodKey, d]));
      if (dayRange === '7d' || dayRange === '30d') {
        const keys = buildRecentDayKeys(dayRange === '7d' ? 7 : 30);
        return keys.map((k) => {
          const hit = map.get(k);
          return (
            hit || {
              id: k,
              periodKey: k,
              count: 0,
              mobile: 0,
              desktop: 0,
              dateKey: k,
            }
          );
        });
      }
      return analytics.daily;
    }

    if (timeframe === 'months') {
      const map = new Map(analytics.monthly.map((m) => [m.periodKey, m]));
      if (monthMode === 'year_grid') {
        return Array.from({ length: 12 }, (_, idx) => {
          const k = `${thisYearKey}-${String(idx + 1).padStart(2, '0')}`;
          const hit = map.get(k);
          return (
            hit || {
              id: k,
              periodKey: k,
              count: 0,
              mobile: 0,
              desktop: 0,
              monthKey: k,
            }
          );
        });
      }
      return analytics.monthly;
    }

    return analytics.yearly;
  }, [analytics, timeframe, dayRange, monthMode, thisYearKey]);

  const filteredAndSortedRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? baseRows.filter((row) => {
          const formatted = formatPeriodLabel(row.periodKey, timeframe).toLowerCase();
          return row.periodKey.toLowerCase().includes(q) || formatted.includes(q);
        })
      : [...baseRows];

    filtered.sort((a, b) => {
      if (sortBy === 'date_asc') return a.periodKey.localeCompare(b.periodKey);
      if (sortBy === 'date_desc') return b.periodKey.localeCompare(a.periodKey);
      if (sortBy === 'views_desc') {
        return b.count - a.count || b.periodKey.localeCompare(a.periodKey);
      }
      return a.count - b.count || b.periodKey.localeCompare(a.periodKey);
    });

    return filtered;
  }, [baseRows, searchQuery, timeframe, sortBy]);

  // Chart displays chronological order unless user explicitly sorted by views
  const chartRows = useMemo(() => {
    if (sortBy === 'views_desc' || sortBy === 'views_asc') {
      return filteredAndSortedRows;
    }
    return [...filteredAndSortedRows].sort((a, b) =>
      a.periodKey.localeCompare(b.periodKey)
    );
  }, [filteredAndSortedRows, sortBy]);

  const periodTotalSum = useMemo(
    () => filteredAndSortedRows.reduce((acc, r) => acc + r.count, 0),
    [filteredAndSortedRows]
  );

  const insights = useMemo(() => {
    const views = analytics.recentPageViews;
    const totalSample = views.length;

    const pageMap = new Map<string, number>();
    const refMap = new Map<TrafficReferrerSource, number>();
    for (const s of ALL_REFERRER_SOURCES) refMap.set(s, 0);

    let mobile = 0;
    let desktop = 0;

    for (const v of views) {
      pageMap.set(v.pagePath, (pageMap.get(v.pagePath) || 0) + 1);
      refMap.set(v.referrer, (refMap.get(v.referrer) || 0) + 1);
      if (v.deviceType === 'Mobile') mobile += 1;
      else desktop += 1;
    }

    const topPages = Array.from(pageMap.entries())
      .map(([path, count]) => ({
        path,
        count,
        pct: totalSample > 0 ? Math.round((count / totalSample) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const sources = ALL_REFERRER_SOURCES.map((source) => {
      const count = refMap.get(source) || 0;
      return {
        source,
        count,
        pct: totalSample > 0 ? Math.round((count / totalSample) * 100) : 0,
      };
    }).sort((a, b) => b.count - a.count);

    const mobilePct = totalSample > 0 ? Math.round((mobile / totalSample) * 100) : 0;
    const desktopPct = totalSample > 0 ? 100 - mobilePct : 0;

    return {
      totalSample,
      topPages,
      sources,
      mobile,
      desktop,
      mobilePct,
      desktopPct,
    };
  }, [analytics.recentPageViews]);

  const handleExportCsv = () => {
    if (filteredAndSortedRows.length === 0) {
      onToast('No traffic records in the current view to export.');
      return;
    }
    const headers = [
      'Period Key',
      'Period Label',
      'Total Views',
      'Mobile Views',
      'Desktop Views',
      'Share (%)',
    ];
    const lines = [headers.map(escapeCsvCell).join(',')];

    for (const row of filteredAndSortedRows) {
      const share =
        periodTotalSum > 0 ? ((row.count / periodTotalSum) * 100).toFixed(1) : '0.0';
      lines.push(
        [
          row.periodKey,
          formatPeriodLabel(row.periodKey, timeframe),
          row.count,
          row.mobile,
          row.desktop,
          `${share}%`,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `marbs-visitor-analytics-${timeframe}-${todayKey}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onToast(`Exported ${filteredAndSortedRows.length} rows to CSV.`);
  };

  // Interactive SVG Chart Geometry
  const svgW = 860;
  const svgH = 260;
  const padL = 46;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const innerW = svgW - padL - padR;
  const innerH = svgH - padT - padB;
  const maxVal = Math.max(4, ...chartRows.map((r) => r.count));
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxVal * t));

  const areaPoints = useMemo(() => {
    if (chartRows.length === 0) return '';
    return chartRows
      .map((row, idx) => {
        const x =
          chartRows.length === 1
            ? padL + innerW / 2
            : padL + (idx / (chartRows.length - 1)) * innerW;
        const y = padT + innerH - (row.count / maxVal) * innerH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [chartRows, innerW, innerH, maxVal]);

  const areaFillPath = useMemo(() => {
    if (chartRows.length === 0) return '';
    const coords = chartRows.map((row, idx) => {
      const x =
        chartRows.length === 1
          ? padL + innerW / 2
          : padL + (idx / (chartRows.length - 1)) * innerW;
      const y = padT + innerH - (row.count / maxVal) * innerH;
      return { x, y };
    });
    const first = coords[0];
    const last = coords[coords.length - 1];
    const lineSeg = coords.map((c) => `L ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    return `M ${first.x.toFixed(1)} ${(padT + innerH).toFixed(1)} ${lineSeg} L ${last.x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;
  }, [chartRows, innerW, innerH, maxVal]);

  const hoveredRow =
    hoveredIdx !== null && hoveredIdx >= 0 && hoveredIdx < chartRows.length
      ? chartRows[hoveredIdx]
      : null;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Visitor Analytics & Live Traffic</h2>
          <p className="text-xs text-[var(--adm-muted)]">
            Real-time active visitors, session-deduplicated views, device split, and traffic sources.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void loadAnalytics(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3.5 py-2 text-xs font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Top 5 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="col-span-2 md:col-span-1 rounded-xl border border-emerald-500/35 bg-[var(--adm-surface)] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
              Live Watching Now
            </span>
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            {livePresence.liveCount}
          </p>
          <p className="mt-1 truncate font-mono text-[10px] text-[var(--adm-muted)]">
            {livePresence.liveCount > 0
              ? `${livePresence.deviceBreakdown.mobile} Mobile · ${livePresence.deviceBreakdown.desktop} Desktop`
              : 'Waiting for active visitors'}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
              Today&apos;s Views
            </span>
            <Eye className="h-3.5 w-3.5 text-[var(--adm-muted)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {loading ? '—' : kpi.todayViews.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-[10px] text-[var(--adm-muted)]">{todayKey}</p>
        </div>

        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
              This Month
            </span>
            <Calendar className="h-3.5 w-3.5 text-[var(--adm-muted)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {loading ? '—' : kpi.monthViews.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-[10px] text-[var(--adm-muted)]">
            {formatPeriodLabel(thisMonthKey, 'months')}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
              This Year
            </span>
            <TrendingUp className="h-3.5 w-3.5 text-[var(--adm-muted)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {loading ? '—' : kpi.yearViews.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-[10px] text-[var(--adm-muted)]">{thisYearKey}</p>
        </div>

        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
              All-Time Total
            </span>
            <BarChart3 className="h-3.5 w-3.5 text-[var(--adm-muted)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {loading ? '—' : kpi.totalViews.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-[10px] text-[var(--adm-muted)]">
            Session-deduplicated
          </p>
        </div>
      </div>

      {/* Live Active Visitors Breakdown */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-500" />
            <h3 className="text-xs font-semibold uppercase tracking-wider">
              Live Active Pages
            </h3>
          </div>
          <span className="font-mono text-[11px] text-[var(--adm-muted)]">
            {livePresence.liveCount} active session{livePresence.liveCount === 1 ? '' : 's'}
          </span>
        </div>

        {livePresence.pageBreakdown.length === 0 ? (
          <p className="text-xs text-[var(--adm-muted)]">
            No visitors are currently browsing public pages. Open the live site in another tab to see real-time presence appear instantly.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {livePresence.pageBreakdown.map((item) => (
              <div
                key={item.path}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="font-medium">{friendlyPageLabel(item.path)}</span>
                <span className="rounded bg-[var(--adm-surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums">
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Interactive Chart & Controls */}
      <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Primary Timeframe Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-0.5">
              {(
                [
                  { id: 'days', label: 'By Days' },
                  { id: 'months', label: 'By Months' },
                  { id: 'years', label: 'By Years' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setTimeframe(tab.id);
                    setHoveredIdx(null);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    timeframe === tab.id
                      ? 'bg-[var(--adm-accent)] text-[var(--adm-accent-fg)]'
                      : 'text-[var(--adm-muted)] hover:text-[var(--adm-ink)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {timeframe === 'days' && (
              <div className="inline-flex rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-0.5">
                {(
                  [
                    { id: '7d', label: 'Last 7 Days' },
                    { id: '30d', label: 'Last 30 Days' },
                    { id: 'all', label: 'All Days' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setDayRange(r.id);
                      setHoveredIdx(null);
                    }}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      dayRange === r.id
                        ? 'bg-[var(--adm-surface)] text-[var(--adm-ink)] shadow-xs'
                        : 'text-[var(--adm-muted)] hover:text-[var(--adm-ink)]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}

            {timeframe === 'months' && (
              <div className="inline-flex rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-0.5">
                <button
                  type="button"
                  onClick={() => setMonthMode('year_grid')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    monthMode === 'year_grid'
                      ? 'bg-[var(--adm-surface)] text-[var(--adm-ink)] shadow-xs'
                      : 'text-[var(--adm-muted)]'
                  }`}
                >
                  {thisYearKey} (Jan–Dec)
                </button>
                <button
                  type="button"
                  onClick={() => setMonthMode('recorded')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    monthMode === 'recorded'
                      ? 'bg-[var(--adm-surface)] text-[var(--adm-ink)] shadow-xs'
                      : 'text-[var(--adm-muted)]'
                  }`}
                >
                  All Recorded
                </button>
              </div>
            )}
          </div>

          {/* Search, Sort & Chart Type Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--adm-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter date or month…"
                className="w-40 sm:w-44 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] pl-8 pr-2.5 py-1.5 text-xs outline-none focus:border-[var(--adm-ink)]"
              />
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2 py-1">
              <ArrowDownUp className="h-3.5 w-3.5 text-[var(--adm-muted)]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
                aria-label="Sort traffic periods"
                className="bg-transparent text-xs outline-none cursor-pointer"
              >
                <option value="date_desc">Date (Newest)</option>
                <option value="date_asc">Date (Oldest)</option>
                <option value="views_desc">Views (Highest)</option>
                <option value="views_asc">Views (Lowest)</option>
              </select>
            </div>

            <div className="inline-flex rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-0.5">
              <button
                type="button"
                onClick={() => setChartType('bar')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                  chartType === 'bar'
                    ? 'bg-[var(--adm-surface)] text-[var(--adm-ink)]'
                    : 'text-[var(--adm-muted)]'
                }`}
              >
                Bars
              </button>
              <button
                type="button"
                onClick={() => setChartType('area')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                  chartType === 'area'
                    ? 'bg-[var(--adm-surface)] text-[var(--adm-ink)]'
                    : 'text-[var(--adm-muted)]'
                }`}
              >
                Area
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Hover Info Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3.5 py-2 text-xs">
          {hoveredRow ? (
            <>
              <div className="flex items-center gap-2 font-medium">
                <span className="font-mono text-[11px] text-[var(--adm-muted)]">
                  {formatPeriodLabel(hoveredRow.periodKey, timeframe)}:
                </span>
                <span className="font-semibold tabular-nums">
                  {hoveredRow.count.toLocaleString()} views
                </span>
              </div>
              <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--adm-muted)]">
                <span>Mobile: {hoveredRow.mobile.toLocaleString()}</span>
                <span>Desktop: {hoveredRow.desktop.toLocaleString()}</span>
              </div>
            </>
          ) : (
            <>
              <span className="text-[var(--adm-muted)]">
                Hover or tap any {timeframe === 'days' ? 'day' : timeframe === 'months' ? 'month' : 'year'} in the chart to inspect Mobile vs. Desktop traffic.
              </span>
              <span className="font-mono text-[11px] text-[var(--adm-muted)] tabular-nums">
                Showing {chartRows.length} period{chartRows.length === 1 ? '' : 's'} · {periodTotalSum.toLocaleString()} views
              </span>
            </>
          )}
        </div>

        {/* SVG Chart Canvas */}
        {chartRows.length === 0 ? (
          <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-[var(--adm-border)] text-xs text-[var(--adm-muted)]">
            {loading ? 'Loading traffic series…' : 'No matching traffic periods recorded yet.'}
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full min-w-[540px] h-64 select-none"
              role="img"
              aria-label="Visitor traffic chart"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <defs>
                <linearGradient id="marbsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines & Y-Axis Ticks */}
              {yTicks.map((tickVal, idx) => {
                const y = padT + innerH - (tickVal / maxVal) * innerH;
                return (
                  <g key={`${tickVal}-${idx}`}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={svgW - padR}
                      y2={y}
                      stroke="var(--adm-border)"
                      strokeDasharray={idx === 0 ? undefined : '3 3'}
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="var(--adm-muted)"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {tickVal}
                    </text>
                  </g>
                );
              })}

              {chartType === 'area' && (
                <g className="text-[var(--adm-accent)]">
                  <path d={areaFillPath} fill="url(#marbsAreaGrad)" />
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={areaPoints}
                  />
                </g>
              )}

              {/* Bars or Interactive Area Points + X-Axis Labels */}
              {chartRows.map((row, idx) => {
                const slotW = innerW / chartRows.length;
                const barW = Math.min(34, Math.max(6, slotW * 0.62));
                const centerX =
                  chartType === 'area'
                    ? chartRows.length === 1
                      ? padL + innerW / 2
                      : padL + (idx / (chartRows.length - 1)) * innerW
                    : padL + idx * slotW + slotW / 2;
                const barH = Math.max(row.count > 0 ? 4 : 1.5, (row.count / maxVal) * innerH);
                const y = padT + innerH - barH;
                const isHovered = hoveredIdx === idx;
                const labelStep = Math.max(1, Math.ceil(chartRows.length / 10));
                const showXLabel =
                  idx === 0 || idx === chartRows.length - 1 || idx % labelStep === 0;

                return (
                  <g
                    key={row.periodKey}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onClick={() => setHoveredIdx(idx)}
                  >
                    {/* Transparent full-height hover zone */}
                    <rect
                      x={padL + idx * slotW}
                      y={padT}
                      width={slotW}
                      height={innerH + 20}
                      fill="transparent"
                    />

                    {chartType === 'bar' ? (
                      <rect
                        x={centerX - barW / 2}
                        y={y}
                        width={barW}
                        height={barH}
                        rx={3}
                        fill="var(--adm-accent)"
                        opacity={
                          row.count === 0 ? 0.16 : isHovered ? 1 : hoveredIdx !== null ? 0.45 : 0.86
                        }
                      />
                    ) : (
                      <circle
                        cx={centerX}
                        cy={padT + innerH - (row.count / maxVal) * innerH}
                        r={isHovered ? 5.5 : 3.2}
                        fill={isHovered ? 'var(--adm-accent)' : 'var(--adm-surface)'}
                        stroke="var(--adm-accent)"
                        strokeWidth="2"
                      />
                    )}

                    {showXLabel && (
                      <text
                        x={centerX}
                        y={svgH - 10}
                        textAnchor="middle"
                        fill={isHovered ? 'var(--adm-ink)' : 'var(--adm-muted)'}
                        fontSize="10"
                        fontWeight={isHovered ? '600' : '400'}
                        fontFamily="monospace"
                      >
                        {formatShortChartAxisLabel(row.periodKey, timeframe)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </section>

      {/* Detailed Period Table + Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Detailed Sortable Period Table */}
        <section className="lg:col-span-7 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--adm-border)] px-4 py-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider">
              {timeframe === 'days'
                ? 'Daily Traffic Breakdown'
                : timeframe === 'months'
                  ? 'Monthly Traffic Breakdown'
                  : 'Yearly Traffic Breakdown'}
            </h3>
            <span className="font-mono text-[11px] text-[var(--adm-muted)]">
              {filteredAndSortedRows.length} rows
            </span>
          </div>

          <div className="max-h-[420px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-[var(--adm-surface-2)] text-[10px] font-mono uppercase tracking-wider text-[var(--adm-muted)]">
                <tr>
                  <th className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setSortBy((prev) => (prev === 'date_desc' ? 'date_asc' : 'date_desc'))
                      }
                      className="inline-flex items-center gap-1 hover:text-[var(--adm-ink)] cursor-pointer"
                    >
                      Period <ArrowDownUp className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setSortBy((prev) => (prev === 'views_desc' ? 'views_asc' : 'views_desc'))
                      }
                      className="inline-flex items-center gap-1 hover:text-[var(--adm-ink)] cursor-pointer"
                    >
                      Total Views <ArrowDownUp className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right">Mobile</th>
                  <th className="px-3 py-2.5 text-right">Desktop</th>
                  <th className="px-4 py-2.5 text-right">% Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--adm-border)]">
                {filteredAndSortedRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[var(--adm-muted)]">
                      No matching traffic rows found.
                    </td>
                  </tr>
                ) : (
                  filteredAndSortedRows.map((row) => {
                    const share =
                      periodTotalSum > 0 ? (row.count / periodTotalSum) * 100 : 0;
                    return (
                      <tr
                        key={row.periodKey}
                        className="hover:bg-[var(--adm-surface-2)]/55 transition-colors"
                      >
                        <td className="px-4 py-2.5 font-medium whitespace-nowrap">
                          {formatPeriodLabel(row.periodKey, timeframe)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                          {row.count.toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-[11px] text-[var(--adm-muted)] tabular-nums">
                          {row.mobile.toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-[11px] text-[var(--adm-muted)] tabular-nums">
                          {row.desktop.toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <div className="hidden sm:block h-1.5 w-14 overflow-hidden rounded-full bg-[var(--adm-surface-2)]">
                              <div
                                className="h-full bg-[var(--adm-accent)]"
                                style={{ width: `${Math.min(100, share)}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] tabular-nums w-11 text-right">
                              {share.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Traffic Insights Column */}
        <div className="lg:col-span-5 space-y-4">
          {/* Device Split Card */}
          <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider">Device Split</h3>
              <span className="font-mono text-[10px] text-[var(--adm-muted)]">
                Last {insights.totalSample} sessions
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--adm-surface-2)] flex">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${insights.mobilePct}%` }}
              />
              <div
                className="h-full bg-[var(--adm-accent)] opacity-75 transition-all"
                style={{ width: `${insights.desktopPct}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2">
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-emerald-500" /> Mobile
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {insights.mobilePct}% ({insights.mobile})
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-2">
                <span className="inline-flex items-center gap-1.5">
                  <Monitor className="h-3.5 w-3.5 text-[var(--adm-muted)]" /> Desktop
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {insights.desktopPct}% ({insights.desktop})
                </span>
              </div>
            </div>
          </section>

          {/* Top Pages Visited Card */}
          <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Globe className="h-3.5 w-3.5 text-[var(--adm-muted)]" />
              <h3 className="text-xs font-semibold uppercase tracking-wider">Top Pages Visited</h3>
            </div>

            {insights.topPages.length === 0 ? (
              <p className="text-xs text-[var(--adm-muted)]">No page views logged yet.</p>
            ) : (
              <div className="space-y-2">
                {insights.topPages.map((pg) => (
                  <div key={pg.path} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{friendlyPageLabel(pg.path)}</span>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--adm-muted)]">
                        {pg.count} ({pg.pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--adm-surface-2)]">
                      <div
                        className="h-full bg-[var(--adm-accent)]"
                        style={{ width: `${pg.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Traffic Sources Card */}
          <section className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Share2 className="h-3.5 w-3.5 text-[var(--adm-muted)]" />
              <h3 className="text-xs font-semibold uppercase tracking-wider">Traffic Sources</h3>
            </div>

            <div className="space-y-2">
              {insights.sources.map((src) => (
                <div
                  key={src.source}
                  className="flex items-center justify-between rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-3 py-1.5 text-xs"
                >
                  <span className="font-medium">{src.source}</span>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--adm-muted)]">
                    {src.count.toLocaleString()} ({src.pct}%)
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
