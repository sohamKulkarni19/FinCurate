'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { filterSchemes, FilterOptions } from '@/app/actions/filter';
import { useDebounce } from '@/hooks/useDebounce';
import ShortlistButton from '@/components/ShortlistButton';
import {
  formatCapturePct,
  formatPct,
  formatNum,
  returnColorClass,
  parseSchemeMeta,
} from '@/lib/formatters';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
  RotateCcw,
  Search,
  X,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';

const STORAGE_KEY = 'fincurate_active_filters';

const POPULAR_CATEGORIES = [
  { key: 'all', label: 'All Categories' },
  { key: 'equity', label: 'Equity' },
  { key: 'debt', label: 'Debt' },
  { key: 'hybrid', label: 'Hybrid' },
  { key: 'large_cap', label: 'Large Cap' },
  { key: 'mid_cap', label: 'Mid Cap' },
  { key: 'small_cap', label: 'Small Cap' },
  { key: 'flexi_cap', label: 'Flexi Cap' },
  { key: 'elss', label: 'ELSS' },
  { key: 'index_etf', label: 'Index / ETF' },
];

const EQUITY_OPTIONS = [
  { key: '', label: 'Select Equity Category...' },
  { key: 'equity', label: 'All Equity' },
  { key: 'large_cap', label: 'Large Cap Fund' },
  { key: 'mid_cap', label: 'Mid Cap Fund' },
  { key: 'small_cap', label: 'Small Cap Fund' },
  { key: 'flexi_cap', label: 'Flexi Cap Fund' },
  { key: 'large_mid_cap', label: 'Large & Mid Cap Fund' },
  { key: 'multi_cap', label: 'Multi Cap Fund' },
  { key: 'elss', label: 'ELSS (Tax Saver)' },
  { key: 'sectoral_thematic', label: 'Sectoral / Thematic' },
  { key: 'value_contra', label: 'Value / Contra Fund' },
  { key: 'focused', label: 'Focused Fund' },
  { key: 'dividend_yield', label: 'Dividend Yield Fund' },
];

const DEBT_OPTIONS = [
  { key: '', label: 'Select Debt Category...' },
  { key: 'debt', label: 'All Debt & Income' },
  { key: 'liquid', label: 'Liquid Fund' },
  { key: 'overnight', label: 'Overnight Fund' },
  { key: 'money_market', label: 'Money Market Fund' },
  { key: 'ultra_short', label: 'Ultra Short Duration' },
  { key: 'low_duration', label: 'Low Duration Fund' },
  { key: 'short_duration', label: 'Short Duration Fund' },
  { key: 'medium_duration', label: 'Medium Duration Fund' },
  { key: 'long_duration', label: 'Long Duration Fund' },
  { key: 'corporate_bond', label: 'Corporate Bond Fund' },
  { key: 'banking_psu', label: 'Banking & PSU Fund' },
  { key: 'gilt', label: 'Gilt Fund' },
  { key: 'dynamic_bond', label: 'Dynamic Bond' },
  { key: 'floater', label: 'Floater Fund' },
  { key: 'credit_risk', label: 'Credit Risk Fund' },
];

const HYBRID_OPTIONS = [
  { key: '', label: 'Select Hybrid Category...' },
  { key: 'hybrid', label: 'All Hybrid' },
  { key: 'aggressive_hybrid', label: 'Aggressive Hybrid Fund' },
  { key: 'conservative_hybrid', label: 'Conservative Hybrid Fund' },
  { key: 'balanced_advantage', label: 'Balanced Advantage / Dynamic' },
  { key: 'arbitrage', label: 'Arbitrage Fund' },
  { key: 'equity_savings', label: 'Equity Savings' },
  { key: 'multi_asset', label: 'Multi Asset Allocation' },
];

const OTHER_OPTIONS = [
  { key: '', label: 'Select Passive / Other...' },
  { key: 'index_etf', label: 'All Passive & Other' },
  { key: 'index_funds', label: 'Index Funds' },
  { key: 'etf', label: 'Exchange Traded Funds (ETFs)' },
  { key: 'fof', label: 'Fund of Funds (FoF)' },
  { key: 'solution_oriented', label: 'Solution Oriented (Retirement/Child)' },
];

const SORT_FIELDS: { key: NonNullable<FilterOptions['sortBy']>; label: string; tip?: string; defaultOrder?: 'asc' | 'desc' }[] = [
  { key: 'return1Y', label: '1Y Ret' },
  { key: 'return3Y', label: '3Y Ret' },
  { key: 'return5Y', label: '5Y Ret' },
  { key: 'sharpeRatio', label: 'Sharpe', tip: 'Excess return per unit of total volatility (risk-free 6%)' },
  { key: 'sortinoRatio', label: 'Sortino', tip: 'Excess return per unit of downside deviation' },
  { key: 'beta', label: 'Beta', tip: 'Sensitivity to Nifty 50 benchmark movements' },
  { key: 'alpha', label: 'Alpha', tip: 'Excess return over Nifty 50 benchmark' },
  { key: 'upsideCapture', label: 'Up Cap', tip: 'Percentage of Nifty 50 gains captured (higher is better)' },
  { key: 'downsideCapture', label: 'Down Cap', tip: 'Percentage of Nifty 50 losses captured (lower is better)', defaultOrder: 'asc' },
  { key: 'informationRatio', label: 'Info Ratio', tip: 'Active return per unit of tracking error vs Nifty 50' },
];

const ALL_CATEGORY_LABELS: Record<string, string> = Object.fromEntries([
  ...POPULAR_CATEGORIES.map((c) => [c.key, c.label]),
  ...EQUITY_OPTIONS.filter((c) => c.key).map((c) => [c.key, c.label]),
  ...DEBT_OPTIONS.filter((c) => c.key).map((c) => [c.key, c.label]),
  ...HYBRID_OPTIONS.filter((c) => c.key).map((c) => [c.key, c.label]),
  ...OTHER_OPTIONS.filter((c) => c.key).map((c) => [c.key, c.label]),
]);

/** Parse URL search params into FilterOptions */
function parseSearchParams(params: URLSearchParams): FilterOptions {
  const opts: FilterOptions = {
    page: parseInt(params.get('page') || '1', 10) || 1,
    pageSize: parseInt(params.get('pageSize') || '20', 10) || 20,
    sortBy: (params.get('sortBy') as FilterOptions['sortBy']) || 'return3Y',
    sortOrder: (params.get('sortOrder') as 'asc' | 'desc') || 'desc',
  };
  const q = params.get('q');
  if (q) opts.query = q;
  const plan = params.get('plan') as 'all' | 'direct' | 'regular' | null;
  if (plan && ['direct', 'regular'].includes(plan)) opts.plan = plan;
  const cat = params.get('category');
  if (cat && cat !== 'all') opts.category = cat;
  const minR1Y = params.get('minReturn1Y');
  if (minR1Y) opts.minReturn1Y = parseFloat(minR1Y);
  const minR3Y = params.get('minReturn3Y');
  if (minR3Y) opts.minReturn3Y = parseFloat(minR3Y);
  const minR5Y = params.get('minReturn5Y');
  if (minR5Y) opts.minReturn5Y = parseFloat(minR5Y);
  const minSharpe = params.get('minSharpe');
  if (minSharpe) opts.minSharpeRatio = parseFloat(minSharpe);
  const minSortino = params.get('minSortino');
  if (minSortino) opts.minSortinoRatio = parseFloat(minSortino);
  const minBeta = params.get('minBeta');
  if (minBeta) opts.minBeta = parseFloat(minBeta);
  const maxBeta = params.get('maxBeta');
  if (maxBeta) opts.maxBeta = parseFloat(maxBeta);
  return opts;
}

/** Convert FilterOptions into URLSearchParams string */
function toSearchString(opts: FilterOptions): string {
  const p = new URLSearchParams();
  if (opts.query) p.set('q', opts.query);
  if (opts.plan && opts.plan !== 'all') p.set('plan', opts.plan);
  if (opts.category && opts.category !== 'all') p.set('category', opts.category);
  if (opts.minReturn1Y !== undefined) p.set('minReturn1Y', String(opts.minReturn1Y));
  if (opts.minReturn3Y !== undefined) p.set('minReturn3Y', String(opts.minReturn3Y));
  if (opts.minReturn5Y !== undefined) p.set('minReturn5Y', String(opts.minReturn5Y));
  if (opts.minSharpeRatio !== undefined) p.set('minSharpe', String(opts.minSharpeRatio));
  if (opts.minSortinoRatio !== undefined) p.set('minSortino', String(opts.minSortinoRatio));
  if (opts.minBeta !== undefined) p.set('minBeta', String(opts.minBeta));
  if (opts.maxBeta !== undefined) p.set('maxBeta', String(opts.maxBeta));
  if (opts.page && opts.page !== 1) p.set('page', String(opts.page));
  if (opts.pageSize && opts.pageSize !== 20) p.set('pageSize', String(opts.pageSize));
  if (opts.sortBy && opts.sortBy !== 'return3Y') p.set('sortBy', opts.sortBy);
  if (opts.sortOrder && opts.sortOrder !== 'desc') p.set('sortOrder', opts.sortOrder);
  const str = p.toString();
  return str ? `?${str}` : '';
}

export default function FundTable() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const topRef = useRef<HTMLDivElement>(null);

  const options = useMemo(() => parseSearchParams(searchParams), [searchParams]);

  type SchemeRow = Awaited<ReturnType<typeof filterSchemes>>['schemes'][number];
  const [schemes, setSchemes] = useState<SchemeRow[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  const [searchInput, setSearchInput] = useState(() => searchParams.get('q') || '');
  const debouncedQuery = useDebounce(searchInput, 300);
  const lastSyncedUrlQueryRef = useRef<string>(searchParams.get('q') || '');

  // Sync only external URL 'q' changes (e.g. reset or browser back/forward) so typing is never wiped mid-debounce
  useEffect(() => {
    const urlQuery = searchParams.get('q') || '';
    if (urlQuery !== lastSyncedUrlQueryRef.current) {
      lastSyncedUrlQueryRef.current = urlQuery;
      setSearchInput(urlQuery);
    }
  }, [searchParams]);

  // Restore saved filters from sessionStorage once on initial mount if arriving at clean dashboard
  const hasRestoredRef = useRef(false);
  useEffect(() => {
    if (typeof window === 'undefined' || hasRestoredRef.current) return;
    hasRestoredRef.current = true;
    const currentQuery = searchParams.toString();
    if (!currentQuery) {
      const savedQuery = sessionStorage.getItem(STORAGE_KEY);
      if (savedQuery) {
        router.replace(`/${savedQuery}`, { scroll: false });
      }
    }
  }, [searchParams, router]);

  // Fetch schemes when options or manual retry change
  useEffect(() => {
    let isMounted = true;
    const fetchFunds = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const result = await filterSchemes(options);
        if (isMounted) {
          setSchemes(result.schemes);
          setTotalCount(result.total);
          setTotalPages(Math.max(1, Math.ceil(result.total / (options.pageSize || 20))));
        }
      } catch (error) {
        console.error('Failed to fetch schemes:', error);
        if (isMounted) {
          setErrorMsg('Unable to load mutual funds right now. Please try again.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchFunds();
    return () => {
      isMounted = false;
    };
  }, [options, reloadTick]);

  const updateOptions = useCallback(
    (updater: (prev: FilterOptions) => FilterOptions) => {
      const current = parseSearchParams(searchParams);
      const next = updater(current);
      const searchStr = toSearchString(next);
      if (typeof window !== 'undefined') {
        if (searchStr) {
          sessionStorage.setItem(STORAGE_KEY, searchStr);
        } else {
          sessionStorage.removeItem(STORAGE_KEY);
        }
      }
      router.replace(`/${searchStr}`, { scroll: false });
    },
    [searchParams, router]
  );

  // Push debounced query to URL
  useEffect(() => {
    const currentUrlQ = searchParams.get('q') || '';
    const cleanDebounced = debouncedQuery.trim();
    if (cleanDebounced !== currentUrlQ) {
      lastSyncedUrlQueryRef.current = cleanDebounced;
      updateOptions((p) => ({
        ...p,
        query: cleanDebounced || undefined,
        page: 1,
      }));
    }
  }, [debouncedQuery, searchParams, updateOptions]);

  const handleSort = (field: NonNullable<FilterOptions['sortBy']>) => {
    const meta = SORT_FIELDS.find((f) => f.key === field);
    const initialOrder = meta?.defaultOrder ?? 'desc';
    updateOptions((prev) => ({
      ...prev,
      sortBy: field,
      sortOrder:
        prev.sortBy === field
          ? prev.sortOrder === 'desc'
            ? 'asc'
            : 'desc'
          : initialOrder,
      page: 1,
    }));
  };

  const resetFilters = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(STORAGE_KEY);
    }
    lastSyncedUrlQueryRef.current = '';
    setSearchInput('');
    router.replace('/', { scroll: false });
  };

  const handlePageChange = (nextPage: number) => {
    updateOptions((p) => ({ ...p, page: nextPage }));
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const SortIcon = ({ field }: { field: FilterOptions['sortBy'] }) => {
    if (options.sortBy !== field) {
      return <ArrowUpDown className="w-3 h-3 text-zinc-400 inline ml-1 opacity-75 group-hover:opacity-100" />;
    }
    return options.sortOrder === 'desc' ? (
      <ArrowDown className="w-3 h-3 text-teal-400 inline ml-1" />
    ) : (
      <ArrowUp className="w-3 h-3 text-teal-400 inline ml-1" />
    );
  };

  const currentCategory = options.category || 'all';
  const currentPlan = options.plan || 'all';

  const isEquitySelected = EQUITY_OPTIONS.some((o) => o.key && o.key === currentCategory);
  const isDebtSelected = DEBT_OPTIONS.some((o) => o.key && o.key === currentCategory);
  const isHybridSelected = HYBRID_OPTIONS.some((o) => o.key && o.key === currentCategory);
  const isOtherSelected = OTHER_OPTIONS.some((o) => o.key && o.key === currentCategory);

  const activeChips = useMemo(() => {
    const chips: { id: string; label: string }[] = [];
    if (options.query) {
      chips.push({ id: 'query', label: `Search: "${options.query}"` });
    }
    if (options.plan && options.plan !== 'all') {
      chips.push({ id: 'plan', label: options.plan === 'direct' ? 'Direct Plan' : 'Regular Plan' });
    }
    if (options.category && options.category !== 'all') {
      chips.push({ id: 'category', label: ALL_CATEGORY_LABELS[options.category] || options.category });
    }
    if (options.minReturn1Y !== undefined) {
      chips.push({ id: 'minR1Y', label: `1Y > ${(options.minReturn1Y * 100).toFixed(0)}%` });
    }
    if (options.minReturn3Y !== undefined) {
      chips.push({ id: 'minR3Y', label: `3Y > ${(options.minReturn3Y * 100).toFixed(0)}%` });
    }
    if (options.minReturn5Y !== undefined) {
      chips.push({ id: 'minR5Y', label: `5Y > ${(options.minReturn5Y * 100).toFixed(0)}%` });
    }
    if (options.minSharpeRatio !== undefined) {
      chips.push({ id: 'minSharpe', label: `Sharpe > ${options.minSharpeRatio}` });
    }
    if (options.minSortinoRatio !== undefined) {
      chips.push({ id: 'minSortino', label: `Sortino > ${options.minSortinoRatio}` });
    }
    if (options.minBeta !== undefined || options.maxBeta !== undefined) {
      const betaLabel =
        options.maxBeta !== undefined ? `Beta < ${options.maxBeta}` : `Beta > ${options.minBeta}`;
      chips.push({ id: 'beta', label: betaLabel });
    }
    return chips;
  }, [options]);

  const handleClearChip = (id: string) => {
    switch (id) {
      case 'query':
        lastSyncedUrlQueryRef.current = '';
        setSearchInput('');
        updateOptions((p) => ({ ...p, query: undefined, page: 1 }));
        break;
      case 'plan':
        updateOptions((p) => ({ ...p, plan: undefined, page: 1 }));
        break;
      case 'category':
        updateOptions((p) => ({ ...p, category: undefined, page: 1 }));
        break;
      case 'minR1Y':
        updateOptions((p) => ({ ...p, minReturn1Y: undefined, page: 1 }));
        break;
      case 'minR3Y':
        updateOptions((p) => ({ ...p, minReturn3Y: undefined, page: 1 }));
        break;
      case 'minR5Y':
        updateOptions((p) => ({ ...p, minReturn5Y: undefined, page: 1 }));
        break;
      case 'minSharpe':
        updateOptions((p) => ({ ...p, minSharpeRatio: undefined, page: 1 }));
        break;
      case 'minSortino':
        updateOptions((p) => ({ ...p, minSortinoRatio: undefined, page: 1 }));
        break;
      case 'beta':
        updateOptions((p) => {
          const next = { ...p, page: 1 };
          delete next.minBeta;
          delete next.maxBeta;
          return next;
        });
        break;
    }
  };

  const hasActiveFilters = activeChips.length > 0;
  const page = options.page || 1;
  const pageSize = options.pageSize || 20;
  const rangeStart = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(totalCount, page * pageSize);

  return (
    <div ref={topRef} className="w-full scroll-mt-16">
      {/* Search & Filter Header Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 mb-3 sm:mb-4">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Search mutual funds by name or scheme code"
            placeholder="Search by fund name or code..."
            className="bg-zinc-900/90 text-zinc-100 rounded-xl pl-10 pr-11 py-2.5 min-h-[44px] border border-zinc-700/80 outline-none focus:border-teal-500 w-full placeholder-zinc-400 text-base sm:text-sm shadow-inner transition-colors"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          {searchInput.length > 0 && (
            <button
              type="button"
              onClick={() => {
                lastSyncedUrlQueryRef.current = '';
                setSearchInput('');
                updateOptions((p) => ({ ...p, query: undefined, page: 1 }));
              }}
              aria-label="Clear search"
              className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-zinc-400 hover:text-white rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Mobile Sort + Filter Buttons */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
          {/* Mobile Sort Selector (replaces column headers on < md) */}
          <div className="flex md:hidden items-center gap-1.5 flex-1 min-w-[180px]">
            <label htmlFor="mobile-sort-select" className="sr-only">
              Sort funds by
            </label>
            <select
              id="mobile-sort-select"
              value={options.sortBy || 'return3Y'}
              onChange={(e) => handleSort(e.target.value as NonNullable<FilterOptions['sortBy']>)}
              className="flex-1 min-h-[44px] bg-zinc-900/90 text-zinc-200 rounded-xl px-3 border border-zinc-700/80 text-base sm:text-xs font-medium outline-none focus:border-teal-500"
            >
              {SORT_FIELDS.map((field) => (
                <option key={field.key} value={field.key}>
                  Sort: {field.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                updateOptions((p) => ({
                  ...p,
                  sortOrder: p.sortOrder === 'desc' ? 'asc' : 'desc',
                  page: 1,
                }))
              }
              aria-label={`Toggle sort order, currently ${options.sortOrder === 'asc' ? 'ascending' : 'descending'}`}
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border border-zinc-700/80 bg-zinc-900/90 text-teal-400 hover:bg-zinc-800 transition-colors"
              title={options.sortOrder === 'asc' ? 'Ascending' : 'Descending'}
            >
              {options.sortOrder === 'asc' ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center justify-center space-x-1.5 min-h-[44px] sm:min-h-[38px] px-3 rounded-xl border border-zinc-700/80 bg-zinc-900/80 text-zinc-300 hover:bg-zinc-800 text-xs font-medium transition-colors shadow-sm cursor-pointer"
                title="Reset all filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              aria-expanded={showFilters}
              className={`inline-flex items-center justify-center space-x-2 min-h-[44px] sm:min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold tracking-wide transition-all shadow-sm cursor-pointer ${
                showFilters || hasActiveFilters
                  ? 'bg-teal-500/15 border-teal-500/60 text-teal-300 shadow-teal-500/5'
                  : 'bg-zinc-900/80 border-zinc-700/80 text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filters</span>
              {hasActiveFilters && (
                <span className="bg-teal-400 text-zinc-950 text-[11px] font-bold px-1.5 py-0.5 rounded-full leading-none tabular-nums">
                  {activeChips.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {searchInput.trim().length === 1 && (
        <p className="text-xs text-amber-300 mb-3">
          Type at least 2 characters to search by fund name or scheme code.
        </p>
      )}

      {/* Results Summary & Active Filter Chips */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 text-xs text-zinc-400">
        <span className="tabular-nums" aria-live="polite">
          {loading
            ? 'Updating matching funds...'
            : totalCount > 0
              ? `Showing ${rangeStart}-${rangeEnd} of ${totalCount.toLocaleString('en-IN')} funds`
              : '0 matching funds'}
        </span>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => handleClearChip(chip.id)}
                className="inline-flex items-center gap-1.5 min-h-[34px] sm:min-h-[28px] px-2.5 py-1 rounded-full bg-teal-500/15 border border-teal-500/40 text-teal-200 hover:bg-teal-500/25 transition-colors text-xs cursor-pointer"
                aria-label={`Remove filter ${chip.label}`}
              >
                <span>{chip.label}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Expanded Filters Panel */}
      {showFilters && (
        <div className="space-y-4 mb-5 p-3.5 sm:p-5 bg-zinc-900/85 rounded-2xl border border-zinc-800/90 shadow-2xl backdrop-blur-xl">
          {/* Top Row: Plan Selector & Popular Categories */}
          <div className="space-y-3 pb-3.5 border-b border-zinc-800/80">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-zinc-400 text-[11px] font-bold uppercase tracking-wider mr-1">Plan:</span>
              {(['all', 'direct', 'regular'] as const).map((planKey) => (
                <button
                  key={planKey}
                  type="button"
                  onClick={() =>
                    updateOptions((p) => ({
                      ...p,
                      plan: planKey === 'all' ? undefined : planKey,
                      page: 1,
                    }))
                  }
                  className={`min-h-[44px] sm:min-h-[32px] px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    currentPlan === planKey
                      ? 'bg-teal-500/20 border-teal-500/60 text-teal-200 shadow-sm'
                      : 'bg-zinc-800/60 border-zinc-700/60 text-zinc-300 hover:text-white hover:bg-zinc-700/40'
                  }`}
                >
                  {planKey === 'all' ? 'All Plans' : planKey === 'direct' ? 'Direct Plan' : 'Regular Plan'}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-zinc-400 text-[11px] font-bold uppercase tracking-wider mr-1">Popular:</span>
              {POPULAR_CATEGORIES.map((pop) => (
                <button
                  key={pop.key}
                  type="button"
                  onClick={() =>
                    updateOptions((p) => ({
                      ...p,
                      category: pop.key === 'all' ? undefined : pop.key,
                      page: 1,
                    }))
                  }
                  className={`min-h-[44px] sm:min-h-[32px] px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    currentCategory === pop.key
                      ? 'bg-teal-500/20 border-teal-500/60 text-teal-200 shadow-sm'
                      : 'bg-zinc-800/60 border-zinc-700/60 text-zinc-300 hover:text-white hover:bg-zinc-700/40'
                  }`}
                >
                  {pop.label}
                </button>
              ))}
            </div>
          </div>

          {/* Middle Row: Categorized Category Dropdowns */}
          <div>
            <p className="text-zinc-400 text-[11px] font-bold uppercase tracking-wider mb-2">
              Browse Categories
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="flex flex-col space-y-1">
                <label htmlFor="filter-cat-equity" className="text-zinc-300 text-xs font-medium">
                  Equity Categories
                </label>
                <select
                  id="filter-cat-equity"
                  className={`min-h-[44px] sm:min-h-[36px] bg-zinc-800/90 text-zinc-200 rounded-lg px-2.5 py-1.5 border outline-none text-base sm:text-xs transition-colors ${
                    isEquitySelected
                      ? 'border-teal-500/60 text-teal-200 bg-teal-500/10'
                      : 'border-zinc-700/80 hover:border-zinc-600'
                  }`}
                  value={isEquitySelected ? currentCategory : ''}
                  onChange={(e) =>
                    updateOptions((p) => ({
                      ...p,
                      category: e.target.value || undefined,
                      page: 1,
                    }))
                  }
                >
                  {EQUITY_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col space-y-1">
                <label htmlFor="filter-cat-debt" className="text-zinc-300 text-xs font-medium">
                  Debt &amp; Fixed Income
                </label>
                <select
                  id="filter-cat-debt"
                  className={`min-h-[44px] sm:min-h-[36px] bg-zinc-800/90 text-zinc-200 rounded-lg px-2.5 py-1.5 border outline-none text-base sm:text-xs transition-colors ${
                    isDebtSelected
                      ? 'border-teal-500/60 text-teal-200 bg-teal-500/10'
                      : 'border-zinc-700/80 hover:border-zinc-600'
                  }`}
                  value={isDebtSelected ? currentCategory : ''}
                  onChange={(e) =>
                    updateOptions((p) => ({
                      ...p,
                      category: e.target.value || undefined,
                      page: 1,
                    }))
                  }
                >
                  {DEBT_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col space-y-1">
                <label htmlFor="filter-cat-hybrid" className="text-zinc-300 text-xs font-medium">
                  Hybrid Categories
                </label>
                <select
                  id="filter-cat-hybrid"
                  className={`min-h-[44px] sm:min-h-[36px] bg-zinc-800/90 text-zinc-200 rounded-lg px-2.5 py-1.5 border outline-none text-base sm:text-xs transition-colors ${
                    isHybridSelected
                      ? 'border-teal-500/60 text-teal-200 bg-teal-500/10'
                      : 'border-zinc-700/80 hover:border-zinc-600'
                  }`}
                  value={isHybridSelected ? currentCategory : ''}
                  onChange={(e) =>
                    updateOptions((p) => ({
                      ...p,
                      category: e.target.value || undefined,
                      page: 1,
                    }))
                  }
                >
                  {HYBRID_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col space-y-1">
                <label htmlFor="filter-cat-other" className="text-zinc-300 text-xs font-medium">
                  Passive &amp; Others
                </label>
                <select
                  id="filter-cat-other"
                  className={`min-h-[44px] sm:min-h-[36px] bg-zinc-800/90 text-zinc-200 rounded-lg px-2.5 py-1.5 border outline-none text-base sm:text-xs transition-colors ${
                    isOtherSelected
                      ? 'border-teal-500/60 text-teal-200 bg-teal-500/10'
                      : 'border-zinc-700/80 hover:border-zinc-600'
                  }`}
                  value={isOtherSelected ? currentCategory : ''}
                  onChange={(e) =>
                    updateOptions((p) => ({
                      ...p,
                      category: e.target.value || undefined,
                      page: 1,
                    }))
                  }
                >
                  {OTHER_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Bottom Row: Return & Risk Metric Filters */}
          <div className="pt-3 border-t border-zinc-800/80">
            <p className="text-zinc-400 text-[11px] font-bold uppercase tracking-wider mb-2">
              Performance &amp; Risk Thresholds
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { id: 'filter-r1y', label: 'Min 1Y Return', val: options.minReturn1Y, key: 'minReturn1Y' as const },
                { id: 'filter-r3y', label: 'Min 3Y Return', val: options.minReturn3Y, key: 'minReturn3Y' as const },
                { id: 'filter-r5y', label: 'Min 5Y Return', val: options.minReturn5Y, key: 'minReturn5Y' as const },
              ].map((item) => (
                <div key={item.id} className="flex flex-col space-y-1">
                  <label htmlFor={item.id} className="text-zinc-300 text-xs">
                    {item.label}
                  </label>
                  <select
                    id={item.id}
                    className="min-h-[44px] sm:min-h-[36px] bg-zinc-800 text-zinc-100 rounded-lg px-2.5 py-1.5 border border-zinc-700/80 outline-none text-base sm:text-xs"
                    onChange={(e) =>
                      updateOptions((p) => ({
                        ...p,
                        [item.key]: e.target.value ? parseFloat(e.target.value) : undefined,
                        page: 1,
                      }))
                    }
                    value={item.val !== undefined ? item.val : ''}
                  >
                    <option value="">Any</option>
                    <option value="0">&gt; 0%</option>
                    <option value="0.05">&gt; 5%</option>
                    <option value="0.07">&gt; 7%</option>
                    <option value="0.10">&gt; 10%</option>
                    <option value="0.15">&gt; 15%</option>
                    <option value="0.20">&gt; 20%</option>
                    <option value="0.30">&gt; 30%</option>
                  </select>
                </div>
              ))}

              <div className="flex flex-col space-y-1">
                <label htmlFor="filter-sharpe" className="text-zinc-300 text-xs">
                  Min Sharpe
                </label>
                <select
                  id="filter-sharpe"
                  className="min-h-[44px] sm:min-h-[36px] bg-zinc-800 text-zinc-100 rounded-lg px-2.5 py-1.5 border border-zinc-700/80 outline-none text-base sm:text-xs"
                  onChange={(e) =>
                    updateOptions((p) => ({
                      ...p,
                      minSharpeRatio: e.target.value ? parseFloat(e.target.value) : undefined,
                      page: 1,
                    }))
                  }
                  value={options.minSharpeRatio !== undefined ? options.minSharpeRatio : ''}
                >
                  <option value="">Any</option>
                  <option value="0.5">&gt; 0.5</option>
                  <option value="1.0">&gt; 1.0</option>
                  <option value="1.5">&gt; 1.5</option>
                  <option value="2.0">&gt; 2.0</option>
                </select>
              </div>

              <div className="flex flex-col space-y-1">
                <label htmlFor="filter-sortino" className="text-zinc-300 text-xs">
                  Min Sortino
                </label>
                <select
                  id="filter-sortino"
                  className="min-h-[44px] sm:min-h-[36px] bg-zinc-800 text-zinc-100 rounded-lg px-2.5 py-1.5 border border-zinc-700/80 outline-none text-base sm:text-xs"
                  onChange={(e) =>
                    updateOptions((p) => ({
                      ...p,
                      minSortinoRatio: e.target.value ? parseFloat(e.target.value) : undefined,
                      page: 1,
                    }))
                  }
                  value={options.minSortinoRatio !== undefined ? options.minSortinoRatio : ''}
                >
                  <option value="">Any</option>
                  <option value="0.5">&gt; 0.5</option>
                  <option value="1.0">&gt; 1.0</option>
                  <option value="1.5">&gt; 1.5</option>
                  <option value="2.0">&gt; 2.0</option>
                </select>
              </div>

              <div className="flex flex-col space-y-1">
                <label htmlFor="filter-beta" className="text-zinc-300 text-xs">
                  Beta Filter
                </label>
                <select
                  id="filter-beta"
                  className="min-h-[44px] sm:min-h-[36px] bg-zinc-800 text-zinc-100 rounded-lg px-2.5 py-1.5 border border-zinc-700/80 outline-none text-base sm:text-xs"
                  onChange={(e) => {
                    const val = e.target.value;
                    updateOptions((p) => {
                      const updated: FilterOptions = { ...p, page: 1 };
                      delete updated.minBeta;
                      delete updated.maxBeta;
                      if (val === 'defensive') updated.maxBeta = 0.8;
                      if (val === 'low') updated.maxBeta = 1.0;
                      if (val === 'high') updated.minBeta = 1.0;
                      if (val === 'aggressive') updated.minBeta = 1.2;
                      return updated;
                    });
                  }}
                  value={
                    options.maxBeta === 0.8
                      ? 'defensive'
                      : options.maxBeta === 1.0
                        ? 'low'
                        : options.minBeta === 1.0
                          ? 'high'
                          : options.minBeta === 1.2
                            ? 'aggressive'
                            : ''
                  }
                >
                  <option value="">Any</option>
                  <option value="defensive">&lt; 0.8 (Defensive)</option>
                  <option value="low">&lt; 1.0 (Low Beta)</option>
                  <option value="high">&gt; 1.0 (High Beta)</option>
                  <option value="aggressive">&gt; 1.2 (Aggressive)</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error State Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="mb-4 p-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-sm text-rose-200">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setReloadTick((t) => t + 1)}
            className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[34px] px-4 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-100 hover:bg-rose-500/30 text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Mobile Card List (< md / < 768px) */}
      <div className="md:hidden space-y-3">
        {loading && schemes.length === 0 ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-zinc-800/80 bg-zinc-950/70 p-4 animate-pulse space-y-3"
            >
              <div className="h-4 bg-zinc-800 rounded w-3/4" />
              <div className="h-3 bg-zinc-800/70 rounded w-1/2" />
              <div className="grid grid-cols-3 gap-2 pt-2">
                <div className="h-10 bg-zinc-900 rounded-xl" />
                <div className="h-10 bg-zinc-900 rounded-xl" />
                <div className="h-10 bg-zinc-900 rounded-xl" />
              </div>
            </div>
          ))
        ) : !loading && schemes.length === 0 && !errorMsg ? (
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/70 p-8 text-center space-y-3">
            <p className="text-sm text-zinc-300">No funds found matching your criteria.</p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-teal-500/15 border border-teal-500/50 text-teal-200 text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset all filters</span>
              </button>
            )}
          </div>
        ) : (
          <div className={`space-y-3 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
            {schemes.map((scheme) => {
              const meta = parseSchemeMeta(scheme.name);
              return (
                <article
                  key={scheme.id}
                  className="rounded-2xl border border-zinc-800/85 bg-zinc-950/80 p-4 shadow-lg space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/fund/${scheme.schemeCode}`}
                        className="block font-semibold text-sm text-white hover:text-teal-400 active:text-teal-300 transition-colors leading-snug line-clamp-2"
                      >
                        {scheme.name}
                      </Link>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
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
                        {scheme.category && (
                          <span className="text-xs text-zinc-400 truncate max-w-full">
                            {scheme.category}
                          </span>
                        )}
                      </div>
                    </div>
                    <ShortlistButton schemeCode={scheme.schemeCode} name={scheme.name} compact />
                  </div>

                  {/* Primary Returns Grid */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-zinc-900/80 border border-zinc-800/80 px-2.5 py-2">
                      <div className="text-[11px] text-zinc-400">1Y Ret</div>
                      <div className={`text-sm font-semibold tabular-nums mt-0.5 ${returnColorClass(scheme.return1Y)}`}>
                        {formatPct(scheme.return1Y, true)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-zinc-900/80 border border-zinc-800/80 px-2.5 py-2">
                      <div className="text-[11px] text-zinc-400">3Y Ret</div>
                      <div className={`text-sm font-semibold tabular-nums mt-0.5 ${returnColorClass(scheme.return3Y)}`}>
                        {formatPct(scheme.return3Y, true)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-zinc-900/80 border border-zinc-800/80 px-2.5 py-2">
                      <div className="text-[11px] text-zinc-400">5Y Ret</div>
                      <div className={`text-sm font-semibold tabular-nums mt-0.5 ${returnColorClass(scheme.return5Y)}`}>
                        {formatPct(scheme.return5Y, true)}
                      </div>
                    </div>
                  </div>

                  {/* Secondary Risk Summary */}
                  <div className="grid grid-cols-3 gap-2 text-xs pt-0.5">
                    <div>
                      <span className="text-zinc-400 block text-[11px]">Sharpe</span>
                      <span className="text-zinc-200 font-medium tabular-nums">{formatNum(scheme.sharpeRatio)}</span>
                    </div>
                    <div>
                      <span className="text-zinc-400 block text-[11px]">Sortino</span>
                      <span className="text-zinc-200 font-medium tabular-nums">{formatNum(scheme.sortinoRatio)}</span>
                    </div>
                    <div>
                      <span className="text-zinc-400 block text-[11px]">Alpha</span>
                      <span className={`font-medium tabular-nums ${returnColorClass(scheme.alpha)}`}>
                        {formatPct(scheme.alpha, true)}
                      </span>
                    </div>
                  </div>

                  {/* Progressive Disclosure for Beta & Capture Ratios */}
                  <details className="group border-t border-zinc-800/70 pt-2">
                    <summary className="flex items-center justify-between text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer list-none min-h-[36px]">
                      <span>More risk &amp; capture ratios</span>
                      <ChevronDown className="w-4 h-4 transition-transform motion-reduce:transition-none group-open:rotate-180" />
                    </summary>
                    <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs">
                      <div className="flex justify-between bg-zinc-900/50 rounded-lg px-2.5 py-1.5">
                        <span className="text-zinc-400">Beta</span>
                        <span className="text-zinc-200 tabular-nums">{formatNum(scheme.beta)}</span>
                      </div>
                      <div className="flex justify-between bg-zinc-900/50 rounded-lg px-2.5 py-1.5">
                        <span className="text-zinc-400">Info Ratio</span>
                        <span className="text-zinc-200 tabular-nums">{formatNum(scheme.informationRatio)}</span>
                      </div>
                      <div className="flex justify-between bg-zinc-900/50 rounded-lg px-2.5 py-1.5">
                        <span className="text-zinc-400">Up Capture</span>
                        <span className="text-zinc-200 tabular-nums">
                          {formatCapturePct(scheme.upsideCapture)}
                        </span>
                      </div>
                      <div className="flex justify-between bg-zinc-900/50 rounded-lg px-2.5 py-1.5">
                        <span className="text-zinc-400">Down Capture</span>
                        <span className="text-zinc-200 tabular-nums">
                          {formatCapturePct(scheme.downsideCapture)}
                        </span>
                      </div>
                    </div>
                  </details>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Tablet & Desktop Table (>= md / >= 768px) */}
      <div className="hidden md:block relative rounded-t-2xl border border-zinc-800/80 bg-zinc-950/60 shadow-2xl backdrop-blur-md overflow-hidden">
        {loading && schemes.length > 0 && (
          <div className="absolute top-0 inset-x-0 h-0.5 bg-teal-500/20 overflow-hidden z-30">
            <div className="h-full w-1/3 bg-teal-400 animate-pulse" />
          </div>
        )}
        <div className="overflow-x-auto custom-scrollbar max-h-[75vh]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-20">
              <tr className="text-[11px] font-semibold text-zinc-300 uppercase tracking-wider bg-zinc-900 border-b border-zinc-800/90 select-none">
                <th className="sticky left-0 bg-zinc-900 z-30 py-3.5 px-4 min-w-[260px] max-w-[340px] border-r border-zinc-800/80">
                  Fund Name
                </th>

                {SORT_FIELDS.map((col, idx) => {
                  const isActive = options.sortBy === col.key;
                  const ariaSort = isActive
                    ? options.sortOrder === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none';
                  const groupBorder =
                    idx === 3 || idx === 7 ? 'border-l border-zinc-800/40' : '';

                  return (
                    <th
                      key={col.key}
                      aria-sort={ariaSort}
                      className={`py-2 px-2 text-right whitespace-nowrap ${groupBorder}`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        title={col.tip}
                        className="inline-flex items-center justify-end w-full py-1.5 px-1.5 rounded-md hover:text-white hover:bg-zinc-800/60 transition-colors cursor-pointer group uppercase"
                      >
                        <span>{col.label}</span>
                        <SortIcon field={col.key} />
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody
              className={`divide-y divide-zinc-800/50 text-[13px] transition-opacity ${
                loading && schemes.length > 0 ? 'opacity-60' : 'opacity-100'
              }`}
            >
              {loading && schemes.length === 0 ? (
                Array.from({ length: 8 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="sticky left-0 bg-zinc-950 z-10 py-3.5 px-4 border-r border-zinc-800/80">
                      <div className="h-4 bg-zinc-800 rounded w-4/5 mb-1.5" />
                      <div className="h-3 bg-zinc-800/70 rounded w-1/2" />
                    </td>
                    {Array.from({ length: 10 }).map((__, cIdx) => (
                      <td key={cIdx} className="py-3.5 px-3">
                        <div className="h-3.5 bg-zinc-800/80 rounded w-12 ml-auto" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : !loading && schemes.length === 0 && !errorMsg ? (
                <tr>
                  <td colSpan={11} className="py-14 text-center text-zinc-400 text-sm">
                    <p>No funds found matching your criteria. Try loosening the filters.</p>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500/15 border border-teal-500/50 text-teal-200 hover:bg-teal-500/25 text-xs font-semibold cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset all filters</span>
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                schemes.map((scheme) => {
                  const meta = parseSchemeMeta(scheme.name);
                  return (
                    <tr key={scheme.id} className="hover:bg-zinc-900/70 transition-colors group">
                      {/* Sticky Fund Name + Direct Shortlist */}
                      <td className="sticky left-0 bg-zinc-950 group-hover:bg-zinc-900 z-10 py-3 px-4 border-r border-zinc-800/80 transition-colors">
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/fund/${scheme.schemeCode}`}
                              title={scheme.name}
                              className="font-medium text-white hover:text-teal-400 group-hover:text-teal-300 transition-colors line-clamp-2 leading-snug block"
                            >
                              {scheme.name}
                            </Link>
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
                              {scheme.category && (
                                <span className="text-[11px] text-zinc-400 truncate max-w-[180px]">
                                  {scheme.category}
                                </span>
                              )}
                            </div>
                          </div>
                          <ShortlistButton schemeCode={scheme.schemeCode} name={scheme.name} compact />
                        </div>
                      </td>

                      {/* Returns */}
                      <td className={`py-3 px-3 text-right font-medium tabular-nums ${returnColorClass(scheme.return1Y)}`}>
                        {formatPct(scheme.return1Y, true)}
                      </td>
                      <td className={`py-3 px-3 text-right font-medium tabular-nums ${returnColorClass(scheme.return3Y)}`}>
                        {formatPct(scheme.return3Y, true)}
                      </td>
                      <td className={`py-3 px-3 text-right font-medium tabular-nums ${returnColorClass(scheme.return5Y)}`}>
                        {formatPct(scheme.return5Y, true)}
                      </td>

                      {/* Ratios */}
                      <td className="py-3 px-3 text-right text-zinc-200 tabular-nums border-l border-zinc-800/40">
                        {formatNum(scheme.sharpeRatio)}
                      </td>
                      <td className="py-3 px-3 text-right text-zinc-200 tabular-nums">
                        {formatNum(scheme.sortinoRatio)}
                      </td>
                      <td className="py-3 px-3 text-right text-zinc-200 tabular-nums">
                        {formatNum(scheme.beta)}
                      </td>
                      <td className={`py-3 px-3 text-right font-medium tabular-nums ${returnColorClass(scheme.alpha)}`}>
                        {formatPct(scheme.alpha, true)}
                      </td>

                      {/* Capture Ratios & IR */}
                      <td className="py-3 px-3 text-right text-zinc-200 tabular-nums border-l border-zinc-800/40">
                        {formatCapturePct(scheme.upsideCapture)}
                      </td>
                      <td className="py-3 px-3 text-right text-zinc-200 tabular-nums">
                        {formatCapturePct(scheme.downsideCapture)}
                      </td>
                      <td className="py-3 px-3 text-right text-zinc-200 tabular-nums">
                        {formatNum(scheme.informationRatio)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Shared Responsive Pagination Footer */}
      <div className="mt-3 md:mt-0 md:rounded-b-2xl md:border-x md:border-b rounded-2xl md:rounded-t-none border border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-zinc-900/70 text-xs">
        <div className="flex items-center justify-between w-full sm:w-auto gap-3">
          <button
            type="button"
            onClick={() => handlePageChange(Math.max(1, page - 1))}
            disabled={page <= 1}
            className="min-h-[44px] sm:min-h-[36px] px-4 py-1.5 bg-zinc-800/90 text-zinc-200 rounded-xl font-medium disabled:opacity-40 hover:bg-zinc-700 transition-colors shadow-sm cursor-pointer disabled:cursor-not-allowed"
          >
            Previous
          </button>

          <span className="text-zinc-300 font-medium tabular-nums">
            Page <span className="text-white font-semibold">{page}</span> of {totalPages}
          </span>

          <button
            type="button"
            onClick={() => handlePageChange(page + 1)}
            disabled={page >= totalPages}
            className="min-h-[44px] sm:min-h-[36px] px-4 py-1.5 bg-zinc-800/90 text-zinc-200 rounded-xl font-medium disabled:opacity-40 hover:bg-zinc-700 transition-colors shadow-sm cursor-pointer disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="page-size-select" className="text-zinc-400">
            Rows per page:
          </label>
          <select
            id="page-size-select"
            value={pageSize}
            onChange={(e) =>
              updateOptions((p) => ({
                ...p,
                pageSize: parseInt(e.target.value, 10) || 20,
                page: 1,
              }))
            }
            className="min-h-[44px] sm:min-h-[32px] bg-zinc-800 text-zinc-100 rounded-lg px-2.5 py-1 border border-zinc-700/80 outline-none text-base sm:text-xs"
          >
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>
    </div>
  );
}
