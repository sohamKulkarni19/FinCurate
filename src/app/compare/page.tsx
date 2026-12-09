'use client';

import { useEffect, useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useShortlistStore } from '@/store/useShortlistStore';
import { getMultipleSchemesDetails } from '@/app/actions/schemes';
import {
  normalizeNavsForComparison,
  calculateCAGR,
  calculateMaxDrawdown,
} from '@/domain/math';
import { computeCompareRollingSip } from '@/domain/rolling';
import { Loader2, AlertCircle, RotateCcw, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import AutoAnalysis from '@/components/AutoAnalysis';
import SearchAutocomplete from '@/components/SearchAutocomplete';
import ShortlistButton from '@/components/ShortlistButton';
import { useIsMounted } from '@/hooks/useIsMounted';
import { COMPARE_SERIES_COLORS } from '@/lib/chartTheme';
import {
  formatPct,
  formatPctPoints,
  formatCapturePct,
  formatNum,
  returnColorClass,
  parseSchemeMeta,
} from '@/lib/formatters';

const CompareGrowthChart = dynamic(
  () => import('@/components/CompareCharts').then((m) => m.CompareGrowthChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-[260px] sm:h-[400px] w-full rounded-xl bg-zinc-900/70 border border-zinc-800/70 animate-pulse" />
    ),
  }
);

const CompareRollingSipChart = dynamic(
  () => import('@/components/CompareCharts').then((m) => m.CompareRollingSipChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-[260px] sm:h-[380px] w-full rounded-xl bg-zinc-900/70 border border-zinc-800/70 animate-pulse" />
    ),
  }
);

const ROLLING_DURATIONS = [1, 3, 5, 10] as const;

type SchemeDetail = Awaited<ReturnType<typeof getMultipleSchemesDetails>>[number];

export default function ComparePage() {
  const mounted = useIsMounted();
  const shortlist = useShortlistStore((state) => state.shortlist);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [fundsData, setFundsData] = useState<SchemeDetail[]>([]);
  const [rollingDuration, setRollingDuration] = useState<number>(3);

  useEffect(() => {
    if (!mounted) return;
    let isActive = true;

    async function fetchData() {
      if (shortlist.length < 2) {
        if (isActive) {
          setFundsData([]);
          setErrorMsg(null);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      try {
        const schemeCodes = shortlist.map((f) => f.schemeCode);
        const data = await getMultipleSchemesDetails(schemeCodes);
        if (isActive) {
          setFundsData(data);
        }
      } catch (error) {
        console.error('Failed to fetch compare data', error);
        if (isActive) {
          setErrorMsg('Unable to load comparison data right now. Please try again.');
        }
      } finally {
        if (isActive) setLoading(false);
      }
    }

    fetchData();
    return () => {
      isActive = false;
    };
  }, [mounted, shortlist, reloadTick]);

  const formattedFunds = useMemo(() => {
    return fundsData.map((f) => ({
      schemeCode: f.schemeCode,
      name: f.name,
      navs: [...f.navs]
        .sort((a, b) => a.navDate.getTime() - b.navDate.getTime())
        .map((n) => ({
          date: n.navDate,
          nav: n.nav,
        })),
    }));
  }, [fundsData]);

  const chartData = useMemo(() => {
    return normalizeNavsForComparison(formattedFunds, 10000);
  }, [formattedFunds]);

  const rollingChartData = useMemo(
    () => computeCompareRollingSip(formattedFunds, rollingDuration),
    [formattedFunds, rollingDuration]
  );

  const rollingComparisonStat = useMemo(() => {
    if (rollingChartData.length === 0 || formattedFunds.length < 2) return null;

    const f1 = formattedFunds[0].name;
    const f2 = formattedFunds[1].name;

    let f1HigherCount = 0;
    let totalValid = 0;

    for (const pt of rollingChartData) {
      const v1 = pt[f1];
      const v2 = pt[f2];
      if (typeof v1 === 'number' && typeof v2 === 'number') {
        totalValid++;
        if (v1 > v2) f1HigherCount++;
      }
    }

    if (totalValid === 0) return null;

    const higherPct = (f1HigherCount / totalValid) * 100;

    if (Math.round(higherPct) === 50) {
      return { equal: true as const, f1, f2 };
    }

    const higher = higherPct > 50 ? f1 : f2;
    const lower = higherPct > 50 ? f2 : f1;
    const rate = higherPct > 50 ? higherPct : 100 - higherPct;

    return { equal: false as const, higher, lower, rate: rate.toFixed(0) };
  }, [rollingChartData, formattedFunds]);

  const metrics = useMemo(() => {
    return fundsData
      .map((f, index) => {
        const sortedNavs = [...f.navs].sort((a, b) => a.navDate.getTime() - b.navDate.getTime());
        if (sortedNavs.length === 0) return null;

        const firstNav = sortedNavs[0];
        const latestNav = sortedNavs[sortedNavs.length - 1];

        const cagr = calculateCAGR(
          { date: firstNav.navDate, nav: firstNav.nav },
          { date: latestNav.navDate, nav: latestNav.nav }
        );

        const maxDrawdown = calculateMaxDrawdown(
          sortedNavs.map((n) => ({ date: n.navDate, nav: n.nav }))
        );

        return {
          ...f,
          color: COMPARE_SERIES_COLORS[index % COMPARE_SERIES_COLORS.length],
          latestNav: latestNav.nav,
          cagr: cagr * 100,
          maxDrawdown: maxDrawdown * 100,
          inceptionDate: firstNav.navDate,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [fundsData]);

  if (!mounted || loading) {
    return (
      <div className="flex h-[70vh] items-center justify-center" role="status" aria-label="Loading comparison">
        <Loader2 className="w-10 h-10 text-teal-400 animate-spin" />
      </div>
    );
  }

  if (shortlist.length < 2) {
    return (
      <div className="flex flex-col min-h-[70vh] items-center justify-center text-center px-1 sm:px-4">
        <div className="w-16 h-16 bg-zinc-900 border border-zinc-800 rounded-full flex items-center justify-center mb-5">
          <svg className="w-8 h-8 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            />
          </svg>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white mb-3">
          {shortlist.length === 0 ? 'Shortlist Empty' : 'Add One More Fund'}
        </h1>
        <p className="text-sm sm:text-base text-zinc-400 max-w-md mb-6">
          Select at least two mutual funds from the screener or search below to compare returns and risk ratios side by side.
        </p>
        <div className="w-full max-w-md mx-auto relative z-30">
          <SearchAutocomplete />
        </div>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 bg-zinc-800 text-zinc-200 text-sm font-medium rounded-xl hover:bg-zinc-700 transition-colors"
        >
          Go to Fund Screener
        </Link>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-2 sm:px-4">
        <div role="alert" className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-center space-y-4">
          <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
          <p className="text-sm sm:text-base text-rose-200">{errorMsg}</p>
          <button
            type="button"
            onClick={() => setReloadTick((t) => t + 1)}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-100 hover:bg-rose-500/30 text-sm font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1440px] mx-auto pt-2 sm:pt-6 px-0 sm:px-4 pb-16">
      <header className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Compare Funds</h1>
        <p className="text-sm text-zinc-400 mt-1.5">
          Side-by-side historical performance and risk comparison. Benchmark: Nifty 50 · Informational only, not investment advice.
        </p>
      </header>

      {/* Main Chart */}
      <section className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 p-4 sm:p-6 rounded-2xl shadow-lg mb-6 sm:mb-8">
        <h2 className="text-lg sm:text-xl font-bold text-white mb-1.5">Growth of ₹10,000</h2>
        <p className="text-zinc-400 text-sm mb-5 sm:mb-6">
          Simulated investment from the latest common inception date.
        </p>

        <CompareGrowthChart chartData={chartData} funds={fundsData} colors={COMPARE_SERIES_COLORS} />
      </section>

      {/* Rolling SIP Chart */}
      <section className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 p-4 sm:p-6 rounded-2xl shadow-lg mb-6 sm:mb-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-5 sm:mb-6">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white mb-1.5">Rolling SIP Returns (XIRR)</h2>
            <p className="text-zinc-400 text-sm">
              Comparing systematic investment performance over rolling {rollingDuration}-year windows.
            </p>
          </div>
          <div className="grid grid-cols-4 sm:flex sm:flex-wrap bg-zinc-900 border border-zinc-700/80 rounded-xl p-1 gap-1 w-full sm:w-auto shrink-0">
            {ROLLING_DURATIONS.map((years) => (
              <button
                key={years}
                type="button"
                aria-pressed={rollingDuration === years}
                onClick={() => setRollingDuration(years)}
                className={`min-h-[44px] md:min-h-[36px] [@media(pointer:coarse)]:min-h-[44px] px-3 sm:px-3.5 py-1 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  rollingDuration === years
                    ? 'bg-teal-500 text-zinc-950 font-semibold'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {years}Y
              </button>
            ))}
          </div>
        </div>

        {rollingComparisonStat && (
          <div className="mb-5 sm:mb-6 p-4 bg-teal-500/10 border border-teal-500/30 rounded-xl">
            <p className="text-teal-300 text-sm font-medium leading-relaxed">
              {rollingComparisonStat.equal ? (
                <>
                  <strong className="text-white font-semibold">{rollingComparisonStat.f1}</strong> and{' '}
                  <strong className="text-white font-semibold">{rollingComparisonStat.f2}</strong> recorded
                  similar rolling XIRR across {rollingDuration}-year windows.
                </>
              ) : (
                <>
                  <strong className="text-white font-semibold">{rollingComparisonStat.higher}</strong> recorded higher
                  rolling XIRR than <strong className="text-white font-semibold">{rollingComparisonStat.lower}</strong> in{' '}
                  <strong className="text-white font-semibold">{rollingComparisonStat.rate}%</strong> of {rollingDuration}-year
                  rolling windows.
                </>
              )}
            </p>
          </div>
        )}

        {rollingChartData.length === 0 ? (
          <div className="h-[260px] sm:h-[380px] flex items-center justify-center text-sm text-zinc-400 text-center px-4">
            Not enough common historical data for a {rollingDuration}-year rolling analysis across all funds.
          </div>
        ) : (
          <CompareRollingSipChart
            rollingChartData={rollingChartData}
            funds={formattedFunds.map((f, idx) => ({ schemeCode: fundsData[idx]?.schemeCode ?? idx, name: f.name }))}
            colors={COMPARE_SERIES_COLORS}
          />
        )}
      </section>

      {/* Mobile Comparison Cards (< md / 320px-767px) */}
      <section className="md:hidden space-y-3 mb-8">
        <div>
          <h2 className="text-lg font-bold text-white">Comprehensive Metric Comparison</h2>
          <p className="text-xs text-zinc-400 mt-1">
            Side-by-side risk, return, and benchmark capture comparison.
          </p>
        </div>

        {metrics.map((m) => {
          const meta = parseSchemeMeta(m.name);
          return (
            <article
              key={m.schemeCode}
              className="rounded-2xl border border-zinc-800/85 bg-zinc-950/80 p-4 shadow-lg space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/fund/${m.schemeCode}`}
                    className="flex items-start gap-2.5 group"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
                      style={{ backgroundColor: m.color }}
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-sm text-white group-hover:text-teal-400 transition-colors leading-snug line-clamp-2">
                      {m.name}
                    </span>
                  </Link>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5 pl-5">
                    {meta.plan && (
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                          meta.plan === 'Direct'
                            ? 'bg-teal-500/10 border-teal-500/30 text-teal-300'
                            : 'bg-zinc-800/80 border-zinc-700 text-zinc-300'
                        }`}
                      >
                        {meta.plan}
                      </span>
                    )}
                    {meta.option && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-zinc-800/80 border border-zinc-700 text-zinc-300">
                        {meta.option}
                      </span>
                    )}
                    {m.category && (
                      <span className="text-xs text-zinc-400 truncate max-w-full">
                        {m.category}
                      </span>
                    )}
                  </div>
                </div>
                <ShortlistButton schemeCode={m.schemeCode} name={m.name} compact />
              </div>

              {/* Returns Strip */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-zinc-900/80 border border-zinc-800/80 px-2.5 py-2">
                  <div className="text-[11px] text-zinc-400">1Y Ret</div>
                  <div className={`text-sm font-semibold tabular-nums mt-0.5 ${returnColorClass(m.return1Y)}`}>
                    {formatPct(m.return1Y, true)}
                  </div>
                </div>
                <div className="rounded-xl bg-zinc-900/80 border border-zinc-800/80 px-2.5 py-2">
                  <div className="text-[11px] text-zinc-400">3Y Ret</div>
                  <div className={`text-sm font-semibold tabular-nums mt-0.5 ${returnColorClass(m.return3Y)}`}>
                    {formatPct(m.return3Y, true)}
                  </div>
                </div>
                <div className="rounded-xl bg-zinc-900/80 border border-zinc-800/80 px-2.5 py-2">
                  <div className="text-[11px] text-zinc-400">5Y Ret</div>
                  <div className={`text-sm font-semibold tabular-nums mt-0.5 ${returnColorClass(m.return5Y)}`}>
                    {formatPct(m.return5Y, true)}
                  </div>
                </div>
              </div>

              {/* Inception CAGR & Max Drawdown */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-zinc-900/60 border border-zinc-800/70 px-3 py-2 flex items-center justify-between">
                  <span className="text-xs text-zinc-400">Inception CAGR</span>
                  <span className="text-xs font-semibold text-teal-400 tabular-nums">
                    {formatPctPoints(m.cagr)}
                  </span>
                </div>
                <div className="rounded-xl bg-zinc-900/60 border border-zinc-800/70 px-3 py-2 flex items-center justify-between">
                  <span className="text-xs text-zinc-400">Max DD</span>
                  <span className="text-xs font-semibold text-rose-400 tabular-nums">
                    {formatPctPoints(m.maxDrawdown)}
                  </span>
                </div>
              </div>

              {/* Risk Ratios */}
              <div className="grid grid-cols-3 gap-2 text-xs pt-0.5">
                <div>
                  <span className="text-zinc-400 block text-[11px]">Sharpe</span>
                  <span className="text-zinc-200 font-medium tabular-nums">{formatNum(m.sharpeRatio)}</span>
                </div>
                <div>
                  <span className="text-zinc-400 block text-[11px]">Sortino</span>
                  <span className="text-zinc-200 font-medium tabular-nums">{formatNum(m.sortinoRatio)}</span>
                </div>
                <div>
                  <span className="text-zinc-400 block text-[11px]">Alpha</span>
                  <span className={`font-medium tabular-nums ${returnColorClass(m.alpha)}`}>
                    {formatPct(m.alpha, true)}
                  </span>
                </div>
              </div>

              {/* Secondary Capture & Beta Disclosure */}
              <details className="group border-t border-zinc-800/70 pt-1">
                <summary className="flex items-center justify-between text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer list-none min-h-[44px]">
                  <span>More risk &amp; capture ratios</span>
                  <ChevronDown className="w-4 h-4 transition-transform motion-reduce:transition-none group-open:rotate-180" />
                </summary>
                <div className="grid grid-cols-2 gap-2 pb-1 text-xs">
                  <div className="flex justify-between bg-zinc-900/50 rounded-lg px-2.5 py-2">
                    <span className="text-zinc-400">Beta</span>
                    <span className="text-zinc-200 tabular-nums">{formatNum(m.beta)}</span>
                  </div>
                  <div className="flex justify-between bg-zinc-900/50 rounded-lg px-2.5 py-2">
                    <span className="text-zinc-400">Info Ratio</span>
                    <span className="text-zinc-200 tabular-nums">{formatNum(m.informationRatio)}</span>
                  </div>
                  <div className="flex justify-between bg-zinc-900/50 rounded-lg px-2.5 py-2">
                    <span className="text-zinc-400">Up Capture</span>
                    <span className="text-zinc-200 tabular-nums">
                      {formatCapturePct(m.upsideCapture)}
                    </span>
                  </div>
                  <div className="flex justify-between bg-zinc-900/50 rounded-lg px-2.5 py-2">
                    <span className="text-zinc-400">Down Capture</span>
                    <span className="text-zinc-200 tabular-nums">
                      {formatCapturePct(m.downsideCapture)}
                    </span>
                  </div>
                </div>
              </details>
            </article>
          );
        })}
      </section>

      {/* Desktop & Tablet Metrics Table (>= md / >= 768px) */}
      <section className="hidden md:block bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 rounded-2xl shadow-xl overflow-hidden mb-8">
        <div className="p-6 border-b border-zinc-800">
          <h2 className="text-xl font-bold text-white">Comprehensive Metric Comparison</h2>
          <p className="text-xs text-zinc-400 mt-1">
            Side-by-side risk, return, and benchmark capture comparison.
          </p>
        </div>
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-900 text-zinc-300 text-xs uppercase tracking-wider border-b border-zinc-800 select-none">
                <th className="sticky left-0 bg-zinc-900 z-20 py-3.5 px-4 min-w-[240px] max-w-[300px] font-semibold border-r border-zinc-800">
                  Fund Name
                </th>
                <th className="py-3.5 px-3 text-right font-semibold whitespace-nowrap">1Y Ret</th>
                <th className="py-3.5 px-3 text-right font-semibold whitespace-nowrap">3Y Ret</th>
                <th className="py-3.5 px-3 text-right font-semibold whitespace-nowrap">5Y Ret</th>
                <th className="py-3.5 px-3 text-right font-semibold whitespace-nowrap border-l border-zinc-800/40">Sharpe</th>
                <th className="py-3.5 px-3 text-right font-semibold whitespace-nowrap">Sortino</th>
                <th className="py-3.5 px-3 text-right font-semibold whitespace-nowrap">Beta</th>
                <th className="py-3.5 px-3 text-right font-semibold whitespace-nowrap">Alpha</th>
                <th className="py-3.5 px-3 text-right font-semibold whitespace-nowrap border-l border-zinc-800/40">Up Cap</th>
                <th className="py-3.5 px-3 text-right font-semibold whitespace-nowrap">Down Cap</th>
                <th className="py-3.5 px-3 text-right font-semibold whitespace-nowrap">Info Ratio</th>
                <th className="py-3.5 px-3 text-right font-semibold whitespace-nowrap border-l border-zinc-800/40">Max DD</th>
                <th className="py-3.5 px-3 text-right font-semibold whitespace-nowrap">Inception CAGR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50 text-[13px]">
              {metrics.map((m) => {
                const meta = parseSchemeMeta(m.name);
                return (
                  <tr key={m.schemeCode} className="hover:bg-zinc-900/70 transition-colors group">
                    <td className="sticky left-0 bg-zinc-950 group-hover:bg-zinc-900 z-10 py-3 px-4 border-r border-zinc-800 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/fund/${m.schemeCode}`} className="flex items-start space-x-2.5 min-w-0 flex-1">
                          <div className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: m.color }} />
                          <div className="min-w-0">
                            <span className="text-white font-medium group-hover:text-teal-400 transition-colors line-clamp-2">
                              {m.name}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              {meta.plan && (
                                <span
                                  className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${
                                    meta.plan === 'Direct'
                                      ? 'bg-teal-500/10 border-teal-500/30 text-teal-300'
                                      : 'bg-zinc-800 border-zinc-700 text-zinc-300'
                                  }`}
                                >
                                  {meta.plan}
                                </span>
                              )}
                              {meta.option && (
                                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300">
                                  {meta.option}
                                </span>
                              )}
                              {m.category && (
                                <span className="text-[11px] text-zinc-400 truncate max-w-[160px]">
                                  {m.category}
                                </span>
                              )}
                            </div>
                          </div>
                        </Link>
                        <ShortlistButton schemeCode={m.schemeCode} name={m.name} compact />
                      </div>
                    </td>
                    <td className={`py-3 px-3 text-right font-medium tabular-nums ${returnColorClass(m.return1Y)}`}>
                      {formatPct(m.return1Y, true)}
                    </td>
                    <td className={`py-3 px-3 text-right font-medium tabular-nums ${returnColorClass(m.return3Y)}`}>
                      {formatPct(m.return3Y, true)}
                    </td>
                    <td className={`py-3 px-3 text-right font-medium tabular-nums ${returnColorClass(m.return5Y)}`}>
                      {formatPct(m.return5Y, true)}
                    </td>
                    <td className="py-3 px-3 text-right text-zinc-200 tabular-nums border-l border-zinc-800/40">
                      {formatNum(m.sharpeRatio)}
                    </td>
                    <td className="py-3 px-3 text-right text-zinc-200 tabular-nums">
                      {formatNum(m.sortinoRatio)}
                    </td>
                    <td className="py-3 px-3 text-right text-zinc-200 tabular-nums">
                      {formatNum(m.beta)}
                    </td>
                    <td className={`py-3 px-3 text-right font-medium tabular-nums ${returnColorClass(m.alpha)}`}>
                      {formatPct(m.alpha, true)}
                    </td>
                    <td className="py-3 px-3 text-right text-zinc-200 tabular-nums border-l border-zinc-800/40">
                      {formatCapturePct(m.upsideCapture)}
                    </td>
                    <td className="py-3 px-3 text-right text-zinc-200 tabular-nums">
                      {formatCapturePct(m.downsideCapture)}
                    </td>
                    <td className="py-3 px-3 text-right text-zinc-200 tabular-nums">
                      {formatNum(m.informationRatio)}
                    </td>
                    <td className="py-3 px-3 text-right font-medium text-rose-400 tabular-nums border-l border-zinc-800/40">
                      {formatPctPoints(m.maxDrawdown)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-teal-400 tabular-nums">
                      {formatPctPoints(m.cagr)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <AutoAnalysis funds={metrics} />

      <p className="text-xs text-zinc-400 text-center mt-8">
        Benchmark: Nifty 50 (^NSEI) · Risk-free rate: 6% p.a. · Historical analytics are for educational and informational purposes only and do not constitute investment advice.
      </p>
    </div>
  );
}
