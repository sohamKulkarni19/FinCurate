import Link from 'next/link';
import { format } from 'date-fns';
import { getSchemeDetails } from '@/app/actions/schemes';
import { calculateCAGR, calculateMaxDrawdown } from '@/domain/math';
import BackButton from '@/components/BackButton';
import {
  DynamicFundChart,
  DynamicRollingSipAnalysis,
  DynamicRollingLumpsumAnalysis,
} from '@/components/DynamicFundPanels';
import RefreshDataButton from '@/components/RefreshDataButton';
import ShortlistButton from '@/components/ShortlistButton';
import { formatCapturePct, formatNum, formatPct } from '@/lib/formatters';

type Props = {
  params: Promise<{ id: string }>;
};

export default async function FundPage(props: Props) {
  const params = await props.params;
  const schemeCode = parseInt(params.id, 10);

  if (!Number.isInteger(schemeCode) || schemeCode <= 0) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">Invalid Fund Code</h1>
        <p className="text-sm text-zinc-400">
          The requested mutual fund scheme code is not valid.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-teal-500/15 border border-teal-500/40 text-teal-200 text-sm font-medium hover:bg-teal-500/25 transition-colors"
        >
          Back to Fund Screener
        </Link>
      </div>
    );
  }

  let scheme = null;
  let loadError = false;
  try {
    scheme = await getSchemeDetails(schemeCode);
  } catch (error) {
    console.error('Failed to load scheme details:', error);
    loadError = true;
  }

  if (loadError || !scheme || scheme.navs.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">
          {loadError ? 'Unable to Load Fund' : 'Fund Data Unavailable'}
        </h1>
        <p className="text-sm text-zinc-400">
          {loadError
            ? 'There was a problem loading historical NAV data for this scheme. Please try again later.'
            : `No historical NAV observations were found for scheme code ${schemeCode}.`}
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-teal-500/15 border border-teal-500/40 text-teal-200 text-sm font-medium hover:bg-teal-500/25 transition-colors"
        >
          Back to Fund Screener
        </Link>
      </div>
    );
  }

  const sortedNavs = [...scheme.navs].sort((a, b) => a.navDate.getTime() - b.navDate.getTime());
  const firstNav = sortedNavs[0];
  const latestNav = sortedNavs[sortedNavs.length - 1];

  const cagr = calculateCAGR(
    { date: firstNav.navDate, nav: firstNav.nav },
    { date: latestNav.navDate, nav: latestNav.nav }
  );

  const maxDrawdown = calculateMaxDrawdown(
    sortedNavs.map((n) => ({ date: n.navDate, nav: n.nav }))
  );

  return (
    <div className="max-w-6xl mx-auto pt-2 sm:pt-6 pb-16 space-y-8">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
          <BackButton />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-white leading-snug break-words">
              {scheme.name}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-2 text-xs sm:text-sm text-zinc-400">
              <span className="tabular-nums">Code: {scheme.schemeCode}</span>
              {scheme.category && (
                <span className="px-2.5 py-0.5 bg-zinc-800 text-teal-300 rounded-md">
                  {scheme.category}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 w-full md:w-auto">
          <ShortlistButton schemeCode={scheme.schemeCode} name={scheme.name} />
          <RefreshDataButton schemeCode={schemeCode} lastSyncedAt={scheme.lastSyncedAt} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 p-5 sm:p-6 rounded-2xl shadow-lg">
          <h2 className="text-zinc-400 text-sm font-medium">Latest NAV</h2>
          <p className="text-2xl sm:text-3xl font-bold text-white mt-2 tabular-nums">
            ₹{latestNav.nav.toFixed(2)}
          </p>
          <p className="text-xs text-zinc-400 mt-1">As of {format(latestNav.navDate, 'dd MMM yyyy')}</p>
        </div>

        <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 p-5 sm:p-6 rounded-2xl shadow-lg">
          <h2 className="text-zinc-400 text-sm font-medium">Since Inception CAGR</h2>
          <p className="text-2xl sm:text-3xl font-bold text-teal-400 mt-2 tabular-nums">
            {(cagr * 100).toFixed(2)}%
          </p>
          <p className="text-xs text-zinc-400 mt-1">From {format(firstNav.navDate, 'dd MMM yyyy')}</p>
        </div>

        <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 p-5 sm:p-6 rounded-2xl shadow-lg">
          <h2 className="text-zinc-400 text-sm font-medium">Max Drawdown</h2>
          <p className="text-2xl sm:text-3xl font-bold text-rose-400 mt-2 tabular-nums">
            {(maxDrawdown * 100).toFixed(2)}%
          </p>
          <p className="text-xs text-zinc-400 mt-1">Maximum historical peak-to-trough decline</p>
        </div>
      </div>

      {/* Risk & Benchmark Ratios */}
      <section className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 p-5 sm:p-6 rounded-2xl shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <h2 className="text-lg sm:text-xl font-bold text-white">Risk &amp; Benchmark Analytics</h2>
          <span className="text-xs text-zinc-400">Benchmark: Nifty 50 (^NSEI) · Risk-free: 6% p.a. · Informational only</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-6">
          <div>
            <h3 className="text-zinc-400 text-xs">Sharpe Ratio</h3>
            <p className="text-lg font-semibold text-zinc-200 tabular-nums mt-1">
              {formatNum(scheme.sharpeRatio)}
            </p>
          </div>
          <div>
            <h3 className="text-zinc-400 text-xs">Sortino Ratio</h3>
            <p className="text-lg font-semibold text-zinc-200 tabular-nums mt-1">
              {formatNum(scheme.sortinoRatio)}
            </p>
          </div>
          <div>
            <h3 className="text-zinc-400 text-xs">Beta</h3>
            <p className="text-lg font-semibold text-zinc-200 tabular-nums mt-1">
              {formatNum(scheme.beta)}
            </p>
          </div>
          <div>
            <h3 className="text-zinc-400 text-xs">Alpha</h3>
            <p className="text-lg font-semibold text-zinc-200 tabular-nums mt-1">
              {formatPct(scheme.alpha)}
            </p>
          </div>
          <div>
            <h3 className="text-zinc-400 text-xs">Upside Capture</h3>
            <p className="text-lg font-semibold text-zinc-200 tabular-nums mt-1">
              {formatCapturePct(scheme.upsideCapture, 2)}
            </p>
          </div>
          <div>
            <h3 className="text-zinc-400 text-xs">Downside Capture</h3>
            <p className="text-lg font-semibold text-zinc-200 tabular-nums mt-1">
              {formatCapturePct(scheme.downsideCapture, 2)}
            </p>
          </div>
          <div>
            <h3 className="text-zinc-400 text-xs">Information Ratio</h3>
            <p className="text-lg font-semibold text-zinc-200 tabular-nums mt-1">
              {formatNum(scheme.informationRatio)}
            </p>
          </div>
        </div>
      </section>

      <section className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 p-5 sm:p-6 rounded-2xl shadow-lg">
        <h2 className="text-lg sm:text-xl font-bold text-white mb-6">Historical NAV</h2>
        <DynamicFundChart data={sortedNavs.map((n) => ({ date: n.navDate.toISOString(), nav: n.nav }))} />
      </section>

      <section className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 p-5 sm:p-6 rounded-2xl shadow-lg">
        <h2 className="text-lg sm:text-xl font-bold text-white mb-2">Rolling SIP Returns (XIRR)</h2>
        <p className="text-zinc-400 text-sm mb-6">
          Calculate the actual annualized returns (XIRR) for a fixed monthly investment over rolling durations.
        </p>

        <DynamicRollingSipAnalysis
          navs={sortedNavs.map((n) => ({ date: n.navDate.toISOString(), nav: n.nav }))}
        />
      </section>

      <section className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 p-5 sm:p-6 rounded-2xl shadow-lg">
        <h2 className="text-lg sm:text-xl font-bold text-white mb-2">Rolling Lumpsum Returns (CAGR)</h2>
        <p className="text-zinc-400 text-sm mb-6">
          Calculate the annualized returns (CAGR) for a one-time investment over rolling durations.
        </p>

        <DynamicRollingLumpsumAnalysis
          navs={sortedNavs.map((n) => ({ date: n.navDate.toISOString(), nav: n.nav }))}
        />
      </section>

      <p className="text-xs text-zinc-400 text-center">
        Benchmark: Nifty 50 (^NSEI) · Risk-free rate: 6% p.a. · Historical analytics are provided for educational and informational purposes only and do not constitute investment advice.
      </p>
    </div>
  );
}
