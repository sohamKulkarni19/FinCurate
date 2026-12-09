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
import { formatCapturePct, formatNum, formatPct, parseSchemeMeta } from '@/lib/formatters';

type Props = {
  params: Promise<{ id: string }>;
};

export default async function FundPage(props: Props) {
  const params = await props.params;
  const schemeCode = parseInt(params.id, 10);

  if (!Number.isInteger(schemeCode) || schemeCode <= 0) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-4">
        <h1 className="text-2xl font-semibold text-[#f2f1ec]">Invalid Fund Code</h1>
        <p className="text-sm text-[#a2a6b0]">
          The requested mutual fund scheme code is not valid.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#191c21] border border-[#2ea89c] text-[#f2f1ec] text-sm font-medium hover:bg-[#121417] transition-colors"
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
        <h1 className="text-2xl font-semibold text-[#f2f1ec]">
          {loadError ? 'Unable to Load Fund' : 'Fund Data Unavailable'}
        </h1>
        <p className="text-sm text-[#a2a6b0]">
          {loadError
            ? 'There was a problem loading historical NAV data for this scheme. Please try again later.'
            : `No historical NAV observations were found for scheme code ${schemeCode}.`}
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#191c21] border border-[#2ea89c] text-[#f2f1ec] text-sm font-medium hover:bg-[#121417] transition-colors"
        >
          Back to Fund Screener
        </Link>
      </div>
    );
  }

  const sortedNavs = [...scheme.navs].sort((a, b) => a.navDate.getTime() - b.navDate.getTime());
  const firstNav = sortedNavs[0];
  const latestNav = sortedNavs[sortedNavs.length - 1];
  const meta = parseSchemeMeta(scheme.name);

  const cagr = calculateCAGR(
    { date: firstNav.navDate, nav: firstNav.nav },
    { date: latestNav.navDate, nav: latestNav.nav }
  );

  const maxDrawdown = calculateMaxDrawdown(
    sortedNavs.map((n) => ({ date: n.navDate, nav: n.nav }))
  );

  return (
    <div className="max-w-6xl mx-auto pb-16 space-y-6 sm:space-y-8">
      {/* Workbench Masthead */}
      <header className="pb-5 border-b border-[#23262d] flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
          <BackButton />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-semibold tracking-[-0.02em] text-[#f2f1ec] leading-snug break-words">
              {scheme.name}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-[#a2a6b0]">
              <span className="font-num px-2 py-0.5 rounded bg-[#121417] border border-[#23262d]">
                Code: {scheme.schemeCode}
              </span>
              {meta.plan && (
                <span
                  className={`px-2 py-0.5 rounded border font-medium ${
                    meta.plan === 'Direct'
                      ? 'bg-[#2ea89c]/10 border-[#2ea89c]/40 text-[#34b89a]'
                      : 'bg-[#121417] border-[#23262d] text-[#a2a6b0]'
                  }`}
                >
                  {meta.plan}
                </span>
              )}
              {meta.option && (
                <span className="px-2 py-0.5 rounded bg-[#121417] border border-[#23262d]">
                  {meta.option}
                </span>
              )}
              {scheme.category && (
                <span className="px-2 py-0.5 bg-[#121417] border border-[#23262d] text-[#a2a6b0] rounded">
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
      </header>

      {/* Joined 3-Column KPI Ledger Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 rounded-xl border border-[#23262d] bg-[#121417] divide-y md:divide-y-0 md:divide-x divide-[#23262d]">
        <div className="p-5 sm:p-6">
          <h2 className="text-[#8a8f9b] text-xs font-medium uppercase tracking-wider">Latest NAV</h2>
          <p className="text-2xl sm:text-3xl font-semibold text-[#f2f1ec] mt-2 font-num">
            ₹{latestNav.nav.toFixed(2)}
          </p>
          <p className="text-xs text-[#8a8f9b] mt-1 font-num">
            As of {format(latestNav.navDate, 'dd MMM yyyy')}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <h2 className="text-[#8a8f9b] text-xs font-medium uppercase tracking-wider">Since Inception CAGR</h2>
          <p className="text-2xl sm:text-3xl font-semibold text-[#34b89a] mt-2 font-num">
            {(cagr * 100).toFixed(2)}%
          </p>
          <p className="text-xs text-[#8a8f9b] mt-1 font-num">
            From {format(firstNav.navDate, 'dd MMM yyyy')}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <h2 className="text-[#8a8f9b] text-xs font-medium uppercase tracking-wider">Max Drawdown</h2>
          <p className="text-2xl sm:text-3xl font-semibold text-[#d96b78] mt-2 font-num">
            {(maxDrawdown * 100).toFixed(2)}%
          </p>
          <p className="text-xs text-[#8a8f9b] mt-1">Historical peak-to-trough decline</p>
        </div>
      </section>

      {/* Risk & Benchmark Analytics */}
      <section className="bg-[#121417] border border-[#23262d] p-5 sm:p-6 rounded-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-[#23262d]">
          <h2 className="text-base sm:text-lg font-semibold text-[#f2f1ec]">
            Risk &amp; Benchmark Analytics
          </h2>
          <span className="text-xs text-[#8a8f9b] font-num">
            Benchmark: Nifty 50 (^NSEI) · RF: 6.00% p.a. · Informational only
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: 'Sharpe Ratio', value: formatNum(scheme.sharpeRatio) },
            { label: 'Sortino Ratio', value: formatNum(scheme.sortinoRatio) },
            { label: 'Beta', value: formatNum(scheme.beta) },
            { label: 'Alpha', value: formatPct(scheme.alpha, true) },
            { label: 'Upside Capture', value: formatCapturePct(scheme.upsideCapture, 2) },
            { label: 'Downside Capture', value: formatCapturePct(scheme.downsideCapture, 2) },
            { label: 'Information Ratio', value: formatNum(scheme.informationRatio) },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-lg bg-[#0f1114] border border-[#23262d] px-3.5 py-3"
            >
              <h3 className="text-[#8a8f9b] text-xs">{item.label}</h3>
              <p className="text-base sm:text-lg font-semibold text-[#f2f1ec] font-num mt-1">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#121417] border border-[#23262d] p-5 sm:p-6 rounded-xl">
        <h2 className="text-base sm:text-lg font-semibold text-[#f2f1ec] mb-4">Historical NAV</h2>
        <DynamicFundChart data={sortedNavs.map((n) => ({ date: n.navDate.toISOString(), nav: n.nav }))} />
      </section>

      <section className="bg-[#121417] border border-[#23262d] p-5 sm:p-6 rounded-xl">
        <h2 className="text-base sm:text-lg font-semibold text-[#f2f1ec] mb-1">
          Rolling SIP Returns (XIRR)
        </h2>
        <p className="text-[#a2a6b0] text-sm mb-5">
          Annualized returns (XIRR) for a fixed monthly investment across rolling windows.
        </p>

        <DynamicRollingSipAnalysis
          navs={sortedNavs.map((n) => ({ date: n.navDate.toISOString(), nav: n.nav }))}
        />
      </section>

      <section className="bg-[#121417] border border-[#23262d] p-5 sm:p-6 rounded-xl">
        <h2 className="text-base sm:text-lg font-semibold text-[#f2f1ec] mb-1">
          Rolling Lumpsum Returns (CAGR)
        </h2>
        <p className="text-[#a2a6b0] text-sm mb-5">
          Annualized returns (CAGR) for a one-time investment across rolling windows.
        </p>

        <DynamicRollingLumpsumAnalysis
          navs={sortedNavs.map((n) => ({ date: n.navDate.toISOString(), nav: n.nav }))}
        />
      </section>

      <p className="text-xs text-[#8a8f9b] text-center">
        Benchmark: Nifty 50 (^NSEI) · Risk-free rate: 6% p.a. · Historical analytics are provided for educational and informational purposes only and do not constitute investment advice.
      </p>
    </div>
  );
}
