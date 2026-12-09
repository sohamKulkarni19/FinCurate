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
  isValidNumber,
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
      <div className="h-[260px] sm:h-[400px] w-full rounded-lg bg-[#0f1114] border border-[#23262d] animate-pulse" />
    ),
  }
);

const CompareRollingSipChart = dynamic(
  () => import('@/components/CompareCharts').then((m) => m.CompareRollingSipChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-[260px] sm:h-[380px] w-full rounded-lg bg-[#0f1114] border border-[#23262d] animate-pulse" />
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
        <Loader2 className="w-8 h-8 text-[#2ea89c] animate-spin" />
      </div>
    );
  }

  if (shortlist.length < 2) {
    return (
      <div className="flex flex-col min-h-[70vh] items-center justify-center text-center px-1 sm:px-4">
        <div className="w-14 h-14 instrument-panel rounded-xl flex items-center justify-center mb-5">
          <svg className="w-7 h-7 text-[#8a8f9b]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            />
          </svg>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#f2f1ec] mb-2.5">
          {shortlist.length === 0 ? 'Shortlist Empty' : 'Add One More Fund'}
        </h1>
        <p className="text-sm text-[#a2a6b0] max-w-md mb-6">
          Select at least two mutual funds from the screener or search below to compare returns and risk ratios side by side.
        </p>
        <div className="w-full max-w-md mx-auto relative z-30">
          <SearchAutocomplete />
        </div>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center min-h-[44px] px-5 py-2 anodized-active text-[#f2f1ec] text-sm font-medium rounded-lg hover:border-[#2ea89c] transition-colors"
        >
          Go to Fund Screener
        </Link>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-2 sm:px-4">
        <div role="alert" className="rounded-xl border border-[#d96b78]/50 bg-[#d96b78]/10 p-6 text-center space-y-4">
          <AlertCircle className="w-8 h-8 text-[#d96b78] mx-auto" />
          <p className="text-sm sm:text-base text-[#f2f1ec]">{errorMsg}</p>
          <button
            type="button"
            onClick={() => setReloadTick((t) => t + 1)}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#191c21] border border-[#d96b78]/50 text-[#f2f1ec] hover:border-[#d96b78] text-sm font-medium cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1440px] mx-auto pb-16">
      <header className="pb-5 mb-6 border-b border-[#232730] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#f2f1ec]">
            Compare Funds
          </h1>
          <p className="text-sm text-[#a2a6b0] mt-1.5">
            Side-by-side historical growth, rolling SIP XIRR, and risk-adjusted ratios.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#a2a6b0] shrink-0">
          <span className="px-2.5 py-1 rounded-md bg-[#13161b] border border-[#232730] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] font-num">
            Benchmark: Nifty 50
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#13161b] border border-[#232730] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] font-num">
            RF: 6.00% p.a.
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#13161b] border border-[#232730] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] text-[#8a8f9b]">
            Informational only
          </span>
        </div>
      </header>

      {/* Main Chart */}
      <section className="instrument-panel p-4 sm:p-6 rounded-xl mb-6 sm:mb-8">
        <h2 className="text-base sm:text-lg font-semibold text-[#f2f1ec] mb-1">Growth of ₹10,000</h2>
        <p className="text-[#a2a6b0] text-sm mb-5">
          Simulated investment from the latest common inception date.
        </p>

        <CompareGrowthChart chartData={chartData} funds={fundsData} colors={COMPARE_SERIES_COLORS} />
      </section>

      {/* Rolling SIP Chart */}
      <section className="instrument-panel p-4 sm:p-6 rounded-xl mb-6 sm:mb-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[#f2f1ec] mb-1">
              Rolling SIP Returns (XIRR)
            </h2>
            <p className="text-[#a2a6b0] text-sm">
              Systematic investment returns over rolling {rollingDuration}-year windows.
            </p>
          </div>
          <div className="grid grid-cols-4 sm:flex sm:flex-wrap bg-[#0c0e12] border border-[#232730] rounded-lg p-0.5 gap-0.5 w-full sm:w-auto shrink-0">
            {ROLLING_DURATIONS.map((years) => (
              <button
                key={years}
                type="button"
                aria-pressed={rollingDuration === years}
                onClick={() => setRollingDuration(years)}
                className={`min-h-[44px] md:min-h-[34px] [@media(pointer:coarse)]:min-h-[44px] px-3 py-1 rounded-md text-xs font-num font-medium transition-all cursor-pointer ${
                  rollingDuration === years
                    ? 'anodized-active border-[#2ea89c] text-[#f2f1ec]'
                    : 'text-[#a2a6b0] hover:text-[#f2f1ec] border border-transparent'
                }`}
              >
                {years}Y
              </button>
            ))}
          </div>
        </div>

        {rollingComparisonStat && (
          <div className="mb-5 p-3.5 bg-[#0f1114] border border-[#23262d] rounded-lg">
            <p className="text-[#a2a6b0] text-sm leading-relaxed">
              {rollingComparisonStat.equal ? (
                <>
                  <strong className="text-[#f2f1ec] font-medium">{rollingComparisonStat.f1}</strong> and{' '}
                  <strong className="text-[#f2f1ec] font-medium">{rollingComparisonStat.f2}</strong> recorded
                  similar rolling XIRR across {rollingDuration}-year windows.
                </>
              ) : (
                <>
                  <strong className="text-[#f2f1ec] font-medium">{rollingComparisonStat.higher}</strong> recorded higher
                  rolling XIRR than <strong className="text-[#f2f1ec] font-medium">{rollingComparisonStat.lower}</strong> in{' '}
                  <strong className="text-[#34b89a] font-num font-semibold">{rollingComparisonStat.rate}%</strong> of {rollingDuration}-year
                  rolling windows.
                </>
              )}
            </p>
          </div>
        )}

        {rollingChartData.length === 0 ? (
          <div className="h-[260px] sm:h-[380px] flex items-center justify-center text-sm text-[#a2a6b0] text-center px-4">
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
          <h2 className="text-base font-semibold text-[#f2f1ec]">Comprehensive Metric Comparison</h2>
          <p className="text-xs text-[#8a8f9b] mt-0.5">
            Side-by-side returns, risk ratios, and benchmark capture.
          </p>
        </div>

        {metrics.map((m) => {
          const meta = parseSchemeMeta(m.name);
          return (
            <article
              key={m.schemeCode}
              className="instrument-panel rounded-xl p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Link href={`/fund/${m.schemeCode}`} className="flex items-start gap-2.5 group">
                    <span
                      className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
                      style={{ backgroundColor: m.color }}
                      aria-hidden="true"
                    />
                    <span className="font-medium text-sm text-[#f2f1ec] group-hover:text-[#34b89a] transition-colors leading-snug line-clamp-2">
                      {m.name}
                    </span>
                  </Link>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5 pl-5">
                    {meta.plan && (
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded border ${
                          meta.plan === 'Direct'
                            ? 'bg-[#2ea89c]/10 border-[#2ea89c]/40 text-[#34b89a]'
                            : 'bg-[#0f1114] border-[#23262d] text-[#a2a6b0]'
                        }`}
                      >
                        {meta.plan}
                      </span>
                    )}
                    {meta.option && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#0f1114] border border-[#23262d] text-[#a2a6b0]">
                        {meta.option}
                      </span>
                    )}
                    {m.category && (
                      <span className="text-xs text-[#8a8f9b] truncate max-w-full">
                        {m.category}
                      </span>
                    )}
                  </div>
                </div>
                <ShortlistButton schemeCode={m.schemeCode} name={m.name} compact />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-[#0f1114] border border-[#23262d] px-2.5 py-2">
                  <div className="text-[11px] text-[#8a8f9b]">1Y Ret</div>
                  <div className={`text-sm font-semibold font-num mt-0.5 ${returnColorClass(m.return1Y)}`}>
                    {formatPct(m.return1Y, true)}
                  </div>
                </div>
                <div className="rounded-lg bg-[#0f1114] border border-[#23262d] px-2.5 py-2">
                  <div className="text-[11px] text-[#8a8f9b]">3Y Ret</div>
                  <div className={`text-sm font-semibold font-num mt-0.5 ${returnColorClass(m.return3Y)}`}>
                    {formatPct(m.return3Y, true)}
                  </div>
                </div>
                <div className="rounded-lg bg-[#0f1114] border border-[#23262d] px-2.5 py-2">
                  <div className="text-[11px] text-[#8a8f9b]">5Y Ret</div>
                  <div className={`text-sm font-semibold font-num mt-0.5 ${returnColorClass(m.return5Y)}`}>
                    {formatPct(m.return5Y, true)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-[#0f1114] border border-[#23262d] px-3 py-2 flex items-center justify-between">
                  <span className="text-xs text-[#8a8f9b]">Inception CAGR</span>
                  <span className="text-xs font-semibold text-[#34b89a] font-num">
                    {formatPctPoints(m.cagr)}
                  </span>
                </div>
                <div className="rounded-lg bg-[#0f1114] border border-[#23262d] px-3 py-2 flex items-center justify-between">
                  <span className="text-xs text-[#8a8f9b]">Max DD</span>
                  <span className="text-xs font-semibold text-[#d96b78] font-num">
                    {formatPctPoints(m.maxDrawdown)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs pt-0.5">
                <div>
                  <span className="text-[#8a8f9b] block text-[11px]">Sharpe</span>
                  <span className="text-[#f2f1ec] font-medium font-num">{formatNum(m.sharpeRatio)}</span>
                </div>
                <div>
                  <span className="text-[#8a8f9b] block text-[11px]">Sortino</span>
                  <span className="text-[#f2f1ec] font-medium font-num">{formatNum(m.sortinoRatio)}</span>
                </div>
                <div>
                  <span className="text-[#8a8f9b] block text-[11px]">Alpha</span>
                  <span className={`font-medium font-num ${returnColorClass(m.alpha)}`}>
                    {formatPct(m.alpha, true)}
                  </span>
                </div>
              </div>

              <details className="group border-t border-[#23262d] pt-1">
                <summary className="flex items-center justify-between text-xs text-[#a2a6b0] hover:text-[#f2f1ec] cursor-pointer list-none min-h-[44px]">
                  <span>More risk &amp; capture ratios</span>
                  <ChevronDown className="w-4 h-4 transition-transform motion-reduce:transition-none group-open:rotate-180" />
                </summary>
                <div className="grid grid-cols-2 gap-2 pb-1 text-xs">
                  <div className="flex justify-between bg-[#0f1114] border border-[#23262d] rounded-md px-2.5 py-2">
                    <span className="text-[#8a8f9b]">Beta</span>
                    <span className="text-[#f2f1ec] font-num">{formatNum(m.beta)}</span>
                  </div>
                  <div className="flex justify-between bg-[#0f1114] border border-[#23262d] rounded-md px-2.5 py-2">
                    <span className="text-[#8a8f9b]">Info Ratio</span>
                    <span className="text-[#f2f1ec] font-num">{formatNum(m.informationRatio)}</span>
                  </div>
                  <div className="bg-[#0c0e12] border border-[#232730] rounded-md px-2.5 py-2 space-y-1">
                    <div className="flex justify-between">
                      <span className="text-[#8a8f9b]">Up Capture</span>
                      <span className="text-[#f2f1ec] font-num">{formatCapturePct(m.upsideCapture)}</span>
                    </div>
                    {isValidNumber(m.upsideCapture) && (
                      <div className="h-1 w-full rounded-full bg-[#13161b] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#34b89a]"
                          style={{ width: `${Math.min(100, Math.max(0, (m.upsideCapture / 150) * 100))}%` }}
                        />
                      </div>
                    )}
                  </div>
                  <div className="bg-[#0c0e12] border border-[#232730] rounded-md px-2.5 py-2 space-y-1">
                    <div className="flex justify-between">
                      <span className="text-[#8a8f9b]">Down Capture</span>
                      <span className="text-[#f2f1ec] font-num">{formatCapturePct(m.downsideCapture)}</span>
                    </div>
                    {isValidNumber(m.downsideCapture) && (
                      <div className="h-1 w-full rounded-full bg-[#13161b] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#d96b78]"
                          style={{ width: `${Math.min(100, Math.max(0, (m.downsideCapture / 150) * 100))}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </details>
            </article>
          );
        })}
      </section>

      {/* Desktop & Tablet Metrics Ledger (>= md / >= 768px) */}
      <section className="hidden md:block instrument-panel rounded-xl overflow-hidden mb-8">
        <div className="p-5 sm:p-6 border-b border-[#232730]">
          <h2 className="text-lg font-semibold text-[#f2f1ec]">Comprehensive Metric Comparison</h2>
          <p className="text-xs text-[#8a8f9b] mt-1">
            Side-by-side returns, risk ratios, and Nifty 50 benchmark capture.
          </p>
        </div>
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#0c0e12]">
              <tr className="text-[10px] font-semibold uppercase tracking-[0.09em] text-[#8a8f9b] border-b border-[#232730]">
                <th scope="colgroup" className="sticky left-0 bg-[#0c0e12] z-20 py-2 px-4 border-r border-[#232730]">
                  Scheme
                </th>
                <th scope="colgroup" colSpan={3} className="py-2 px-3 text-right border-l border-[#23262d]">
                  Returns
                </th>
                <th scope="colgroup" colSpan={4} className="py-2 px-3 text-right border-l border-[#23262d]">
                  Risk Ratios
                </th>
                <th scope="colgroup" colSpan={3} className="py-2 px-3 text-right border-l border-[#23262d]">
                  Nifty 50 Capture
                </th>
                <th scope="colgroup" colSpan={2} className="py-2 px-3 text-right border-l border-[#23262d]">
                  Since Inception
                </th>
              </tr>
              <tr className="text-[#a2a6b0] text-[11px] uppercase tracking-wider border-b border-[#23262d] select-none">
                <th scope="col" className="sticky left-0 bg-[#0c0e12] z-20 py-3 px-4 min-w-[240px] max-w-[300px] font-medium border-r border-[#232730]">
                  Fund Name
                </th>
                <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap border-l border-[#23262d]">1Y Ret</th>
                <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap">3Y Ret</th>
                <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap">5Y Ret</th>
                <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap border-l border-[#23262d]">Sharpe</th>
                <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap">Sortino</th>
                <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap">Beta</th>
                <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap">Alpha</th>
                <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap border-l border-[#23262d]">Up Cap</th>
                <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap">Down Cap</th>
                <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap">Info Ratio</th>
                <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap border-l border-[#23262d]">Max DD</th>
                <th scope="col" className="py-3 px-3 text-right font-medium whitespace-nowrap">Inception CAGR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#23262d] text-[13px]">
              {metrics.map((m) => {
                const meta = parseSchemeMeta(m.name);
                return (
                  <tr key={m.schemeCode} className="hover:bg-[#1b1f27] transition-colors group">
                    <td className="sticky left-0 bg-[#13161b] group-hover:bg-[#1b1f27] z-10 py-3 px-4 border-r border-[#232730] transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/fund/${m.schemeCode}`} className="flex items-start space-x-2.5 min-w-0 flex-1">
                          <div className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: m.color }} />
                          <div className="min-w-0">
                            <span className="text-[#f2f1ec] font-medium group-hover:text-[#34b89a] transition-colors line-clamp-2">
                              {m.name}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              {meta.plan && (
                                <span
                                  className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${
                                    meta.plan === 'Direct'
                                      ? 'bg-[#2ea89c]/10 border-[#2ea89c]/40 text-[#34b89a]'
                                      : 'bg-[#0f1114] border-[#23262d] text-[#a2a6b0]'
                                  }`}
                                >
                                  {meta.plan}
                                </span>
                              )}
                              {meta.option && (
                                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#0f1114] border border-[#23262d] text-[#a2a6b0]">
                                  {meta.option}
                                </span>
                              )}
                              {m.category && (
                                <span className="text-[11px] text-[#8a8f9b] truncate max-w-[160px]">
                                  {m.category}
                                </span>
                              )}
                            </div>
                          </div>
                        </Link>
                        <ShortlistButton schemeCode={m.schemeCode} name={m.name} compact />
                      </div>
                    </td>
                    <td className={`py-3 px-3 text-right font-medium font-num border-l border-[#23262d] ${returnColorClass(m.return1Y)}`}>
                      {formatPct(m.return1Y, true)}
                    </td>
                    <td className={`py-3 px-3 text-right font-medium font-num ${returnColorClass(m.return3Y)}`}>
                      {formatPct(m.return3Y, true)}
                    </td>
                    <td className={`py-3 px-3 text-right font-medium font-num ${returnColorClass(m.return5Y)}`}>
                      {formatPct(m.return5Y, true)}
                    </td>
                    <td className="py-3 px-3 text-right text-[#f2f1ec] font-num border-l border-[#23262d]">
                      {formatNum(m.sharpeRatio)}
                    </td>
                    <td className="py-3 px-3 text-right text-[#f2f1ec] font-num">
                      {formatNum(m.sortinoRatio)}
                    </td>
                    <td className="py-3 px-3 text-right text-[#f2f1ec] font-num">
                      {formatNum(m.beta)}
                    </td>
                    <td className={`py-3 px-3 text-right font-medium font-num ${returnColorClass(m.alpha)}`}>
                      {formatPct(m.alpha, true)}
                    </td>
                    <td className="py-3 px-3 text-right text-[#f2f1ec] font-num border-l border-[#232730]">
                      <div>{formatCapturePct(m.upsideCapture)}</div>
                      {isValidNumber(m.upsideCapture) && (
                        <div className="w-14 h-1 rounded-full bg-[#0c0e12] border border-[#232730]/80 overflow-hidden ml-auto mt-1">
                          <div
                            className="h-full rounded-full bg-[#34b89a]"
                            style={{ width: `${Math.min(100, Math.max(0, (m.upsideCapture / 150) * 100))}%` }}
                          />
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right text-[#f2f1ec] font-num">
                      <div>{formatCapturePct(m.downsideCapture)}</div>
                      {isValidNumber(m.downsideCapture) && (
                        <div className="w-14 h-1 rounded-full bg-[#0c0e12] border border-[#232730]/80 overflow-hidden ml-auto mt-1">
                          <div
                            className="h-full rounded-full bg-[#d96b78]"
                            style={{ width: `${Math.min(100, Math.max(0, (m.downsideCapture / 150) * 100))}%` }}
                          />
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right text-[#f2f1ec] font-num">
                      {formatNum(m.informationRatio)}
                    </td>
                    <td className="py-3 px-3 text-right font-medium text-[#d96b78] font-num border-l border-[#23262d]">
                      {formatPctPoints(m.maxDrawdown)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-[#34b89a] font-num">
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

      <p className="text-xs text-[#8a8f9b] text-center mt-8">
        Benchmark: Nifty 50 (^NSEI) · Risk-free rate: 6% p.a. · Historical analytics are for educational and informational purposes only and do not constitute investment advice.
      </p>
    </div>
  );
}
