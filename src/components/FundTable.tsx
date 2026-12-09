'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { filterSchemes, FilterOptions } from '@/app/actions/filter';
import { useDebounce } from '@/hooks/useDebounce';
import ShortlistButton from '@/components/ShortlistButton';
import {
  isValidNumber,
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
  SlidersHorizontal,
  RotateCcw,
  Search,
  X,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';

const STORAGE_KEY = 'fincurate_active_filters';

const EQUITY_OPTIONS = [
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
] as const;

const DEBT_OPTIONS = [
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
] as const;

const HYBRID_OPTIONS = [
  { key: 'hybrid', label: 'All Hybrid' },
  { key: 'aggressive_hybrid', label: 'Aggressive Hybrid Fund' },
  { key: 'conservative_hybrid', label: 'Conservative Hybrid Fund' },
  { key: 'balanced_advantage', label: 'Balanced Advantage / Dynamic' },
  { key: 'arbitrage', label: 'Arbitrage Fund' },
  { key: 'equity_savings', label: 'Equity Savings' },
  { key: 'multi_asset', label: 'Multi Asset Allocation' },
] as const;

const OTHER_OPTIONS = [
  { key: 'index_etf', label: 'All Passive & Other' },
  { key: 'index_funds', label: 'Index Funds' },
  { key: 'etf', label: 'Exchange Traded Funds (ETFs)' },
  { key: 'fof', label: 'Fund of Funds (FoF)' },
  { key: 'solution_oriented', label: 'Solution Oriented (Retirement/Child)' },
] as const;

const ALL_CATEGORY_LABELS: Record<string, string> = Object.fromEntries([
  ...EQUITY_OPTIONS.map((c) => [c.key, c.label]),
  ...DEBT_OPTIONS.map((c) => [c.key, c.label]),
  ...HYBRID_OPTIONS.map((c) => [c.key, c.label]),
  ...OTHER_OPTIONS.map((c) => [c.key, c.label]),
]);

const QUICK_PRESETS: {
  id: string;
  label: string;
  plan?: 'direct' | 'regular';
  category?: string;
  sortBy?: FilterOptions['sortBy'];
  sortOrder?: 'asc' | 'desc';
}[] = [
  { id: 'all', label: 'All Schemes' },
  { id: 'direct_equity', label: 'Direct Equity', plan: 'direct', category: 'equity', sortBy: 'return3Y', sortOrder: 'desc' },
  { id: 'elss', label: 'ELSS Tax Saver', plan: 'direct', category: 'elss', sortBy: 'return3Y', sortOrder: 'desc' },
  { id: 'baf', label: 'Balanced Advantage', plan: 'direct', category: 'balanced_advantage', sortBy: 'sharpeRatio', sortOrder: 'desc' },
  { id: 'index', label: 'Index & ETF', plan: 'direct', category: 'index_etf', sortBy: 'return3Y', sortOrder: 'desc' },
  { id: 'debt', label: 'Debt & Liquid', plan: 'direct', category: 'debt', sortBy: 'return1Y', sortOrder: 'desc' },
];

const SORT_FIELDS: {
  key: NonNullable<FilterOptions['sortBy']>;
  label: string;
  tip?: string;
  defaultOrder?: 'asc' | 'desc';
}[] = [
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
  const [showRatioFilters, setShowRatioFilters] = useState(false);
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [storageReady, setStorageReady] = useState(false);

  const [searchInput, setSearchInput] = useState(() => searchParams.get('q') || '');
  const debouncedQuery = useDebounce(searchInput, 300);
  const lastSyncedUrlQueryRef = useRef<string>(searchParams.get('q') || '');

  useEffect(() => {
    const urlQuery = searchParams.get('q') || '';
    if (urlQuery !== lastSyncedUrlQueryRef.current) {
      lastSyncedUrlQueryRef.current = urlQuery;
      setSearchInput(urlQuery);
    }
  }, [searchParams]);

  // Restore saved filters once on mount before initial fetch so clean '/' avoids double-fetching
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
    setStorageReady(true);
  }, [searchParams, router]);

  useEffect(() => {
    if (!storageReady) return;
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
  }, [options, reloadTick, storageReady]);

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

  const applyPreset = (preset: (typeof QUICK_PRESETS)[number]) => {
    if (preset.id === 'all') {
      resetFilters();
      return;
    }
    updateOptions((p) => ({
      ...p,
      plan: preset.plan,
      category: preset.category,
      sortBy: preset.sortBy || 'return3Y',
      sortOrder: preset.sortOrder || 'desc',
      page: 1,
    }));
  };

  const handlePageChange = (nextPage: number) => {
    updateOptions((p) => ({ ...p, page: nextPage }));
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const SortIcon = ({ field }: { field: FilterOptions['sortBy'] }) => {
    if (options.sortBy !== field) {
      return <ArrowUpDown className="w-3 h-3 text-[#8a8f9b] inline ml-1 opacity-75 group-hover:opacity-100" />;
    }
    return options.sortOrder === 'desc' ? (
      <ArrowDown className="w-3 h-3 text-[#2ea89c] inline ml-1" />
    ) : (
      <ArrowUp className="w-3 h-3 text-[#2ea89c] inline ml-1" />
    );
  };

  const currentCategory = options.category || 'all';
  const currentPlan = options.plan || 'all';

  const ratioFilterCount = useMemo(() => {
    let count = 0;
    if (options.minReturn1Y !== undefined) count++;
    if (options.minReturn3Y !== undefined) count++;
    if (options.minReturn5Y !== undefined) count++;
    if (options.minSharpeRatio !== undefined) count++;
    if (options.minSortinoRatio !== undefined) count++;
    if (options.minBeta !== undefined || options.maxBeta !== undefined) count++;
    return count;
  }, [options]);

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
  const cellPad = density === 'compact' ? 'py-2 px-3' : 'py-3 px-3';
  const stickyPad = density === 'compact' ? 'py-2 px-4' : 'py-3 px-4';

  return (
    <div ref={topRef} className="w-full scroll-mt-16">
      {/* Quick Screen Presets */}
      <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-2 mb-3">
        {QUICK_PRESETS.map((preset) => {
          const isActive =
            preset.id === 'all'
              ? !hasActiveFilters
              : currentCategory === preset.category && currentPlan === (preset.plan || 'all');

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`min-h-[40px] sm:min-h-[32px] px-3 rounded-lg text-xs font-medium border whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                isActive
                  ? 'anodized-active border-[#2ea89c] text-[#f2f1ec]'
                  : 'bg-[#13161b] border-[#232730] text-[#a2a6b0] hover:text-[#f2f1ec] hover:border-[#343a47]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Distilled Control Ribbon */}
      <div className="instrument-panel p-2.5 sm:p-3 rounded-xl mb-4 space-y-2.5">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#8a8f9b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              aria-label="Search mutual funds by name or scheme code"
              placeholder="Search scheme name or AMFI code..."
              className="bg-[#121417] text-[#f2f1ec] rounded-lg pl-10 pr-11 py-2 min-h-[44px] lg:min-h-[38px] border border-[#23262d] outline-none focus:border-[#2ea89c] w-full placeholder-[#8a8f9b] text-base sm:text-sm transition-colors"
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
                className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-h-[38px] text-[#8a8f9b] hover:text-[#f2f1ec] rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Inline Plan Segmented Control */}
          <div
            role="group"
            aria-label="Filter by scheme plan"
            className="grid grid-cols-3 sm:inline-flex bg-[#0c0e12] border border-[#232730] rounded-lg p-0.5 shrink-0"
          >
            {(['all', 'direct', 'regular'] as const).map((planKey) => (
              <button
                key={planKey}
                type="button"
                aria-pressed={currentPlan === planKey}
                onClick={() =>
                  updateOptions((p) => ({
                    ...p,
                    plan: planKey === 'all' ? undefined : planKey,
                    page: 1,
                  }))
                }
                className={`min-h-[42px] lg:min-h-[34px] [@media(pointer:coarse)]:min-h-[44px] px-3 rounded-md text-xs font-medium transition-all cursor-pointer ${
                  currentPlan === planKey
                    ? 'anodized-active text-[#f2f1ec]'
                    : 'text-[#a2a6b0] hover:text-[#f2f1ec] border border-transparent'
                }`}
              >
                {planKey === 'all' ? 'All Plans' : planKey === 'direct' ? 'Direct' : 'Regular'}
              </button>
            ))}
          </div>

          {/* Single Grouped Category Selector */}
          <div className="sm:min-w-[210px] shrink-0">
            <label htmlFor="filter-cat-grouped" className="sr-only">
              Filter by fund category
            </label>
            <select
              id="filter-cat-grouped"
              value={currentCategory}
              onChange={(e) =>
                updateOptions((p) => ({
                  ...p,
                  category: e.target.value === 'all' ? undefined : e.target.value,
                  page: 1,
                }))
              }
              className={`w-full min-h-[44px] lg:min-h-[38px] rounded-lg px-3 border outline-none text-base sm:text-xs font-medium transition-colors ${
                currentCategory !== 'all'
                  ? 'bg-[#191c21] border-[#2ea89c] text-[#f2f1ec]'
                  : 'bg-[#121417] border-[#23262d] text-[#a2a6b0] hover:border-[#323640]'
              }`}
            >
              <option value="all">Category: All</option>
              <optgroup label="Equity">
                {EQUITY_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Debt & Fixed Income">
                {DEBT_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Hybrid">
                {HYBRID_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Passive & Others">
                {OTHER_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Mobile Sort + Ratio Filters + Reset */}
          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2 shrink-0">
            <div className="flex md:hidden items-center gap-1.5 flex-1 min-w-[170px]">
              <label htmlFor="mobile-sort-select" className="sr-only">
                Sort funds by
              </label>
              <select
                id="mobile-sort-select"
                value={options.sortBy || 'return3Y'}
                onChange={(e) => handleSort(e.target.value as NonNullable<FilterOptions['sortBy']>)}
                className="flex-1 min-h-[44px] bg-[#121417] text-[#f2f1ec] rounded-lg px-3 border border-[#23262d] text-base sm:text-xs font-medium outline-none focus:border-[#2ea89c]"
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
                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg border border-[#23262d] bg-[#121417] text-[#34b89a] hover:border-[#323640] transition-colors"
              >
                {options.sortOrder === 'asc' ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowRatioFilters(!showRatioFilters)}
              aria-expanded={showRatioFilters}
              className={`inline-flex items-center justify-center gap-2 min-h-[44px] lg:min-h-[38px] px-3.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                showRatioFilters || ratioFilterCount > 0
                  ? 'bg-[#191c21] border-[#2ea89c] text-[#f2f1ec]'
                  : 'bg-[#121417] border-[#23262d] text-[#a2a6b0] hover:text-[#f2f1ec] hover:border-[#323640]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#2ea89c]" />
              <span>Ratio Filters</span>
              {ratioFilterCount > 0 && (
                <span className="bg-[#2ea89c] text-[#0c0d0f] text-[11px] font-num font-semibold px-1.5 py-0.5 rounded leading-none">
                  {ratioFilterCount}
                </span>
              )}
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-[38px] px-3 rounded-lg border border-[#23262d] bg-[#121417] text-[#a2a6b0] hover:text-[#f2f1ec] hover:border-[#323640] text-xs font-medium transition-colors cursor-pointer"
                title="Reset all filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Ratio & Return Thresholds */}
        {showRatioFilters && (
          <div className="pt-3 border-t border-[#23262d]">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {[
                { id: 'filter-r1y', label: 'Min 1Y Return', val: options.minReturn1Y, key: 'minReturn1Y' as const },
                { id: 'filter-r3y', label: 'Min 3Y Return', val: options.minReturn3Y, key: 'minReturn3Y' as const },
                { id: 'filter-r5y', label: 'Min 5Y Return', val: options.minReturn5Y, key: 'minReturn5Y' as const },
              ].map((item) => (
                <div key={item.id} className="flex flex-col space-y-1">
                  <label htmlFor={item.id} className="text-[#a2a6b0] text-xs">
                    {item.label}
                  </label>
                  <select
                    id={item.id}
                    className="min-h-[44px] sm:min-h-[36px] bg-[#121417] text-[#f2f1ec] rounded-lg px-2.5 py-1.5 border border-[#23262d] focus:border-[#2ea89c] outline-none text-base sm:text-xs font-num"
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
                <label htmlFor="filter-sharpe" className="text-[#a2a6b0] text-xs">
                  Min Sharpe
                </label>
                <select
                  id="filter-sharpe"
                  className="min-h-[44px] sm:min-h-[36px] bg-[#121417] text-[#f2f1ec] rounded-lg px-2.5 py-1.5 border border-[#23262d] focus:border-[#2ea89c] outline-none text-base sm:text-xs font-num"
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
                <label htmlFor="filter-sortino" className="text-[#a2a6b0] text-xs">
                  Min Sortino
                </label>
                <select
                  id="filter-sortino"
                  className="min-h-[44px] sm:min-h-[36px] bg-[#121417] text-[#f2f1ec] rounded-lg px-2.5 py-1.5 border border-[#23262d] focus:border-[#2ea89c] outline-none text-base sm:text-xs font-num"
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
                <label htmlFor="filter-beta" className="text-[#a2a6b0] text-xs">
                  Beta vs Nifty 50
                </label>
                <select
                  id="filter-beta"
                  className="min-h-[44px] sm:min-h-[36px] bg-[#121417] text-[#f2f1ec] rounded-lg px-2.5 py-1.5 border border-[#23262d] focus:border-[#2ea89c] outline-none text-base sm:text-xs font-num"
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
                  <option value="defensive">&lt; 0.8 (Low Sensitivity)</option>
                  <option value="low">&lt; 1.0 (Below Market)</option>
                  <option value="high">&gt; 1.0 (Above Market)</option>
                  <option value="aggressive">&gt; 1.2 (High Beta)</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {searchInput.trim().length === 1 && (
        <p className="text-xs text-[#e0b05c] mb-3">
          Type at least 2 characters to search by fund name or scheme code.
        </p>
      )}

      {/* Results Summary, Active Filter Chips & Density Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3.5 text-xs text-[#8a8f9b]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-num text-[#a2a6b0]" aria-live="polite">
            {loading
              ? 'Updating matching schemes...'
              : totalCount > 0
                ? `${rangeStart}-${rangeEnd} of ${totalCount.toLocaleString('en-IN')} schemes`
                : '0 matching schemes'}
          </span>

          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-1.5">
              {activeChips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => handleClearChip(chip.id)}
                  className="inline-flex items-center gap-1.5 min-h-[34px] sm:min-h-[26px] px-2.5 py-0.5 rounded-md bg-[#191c21] border border-[#323640] text-[#f2f1ec] hover:border-[#2ea89c] transition-colors text-xs cursor-pointer"
                  aria-label={`Remove filter ${chip.label}`}
                >
                  <span>{chip.label}</span>
                  <X className="w-3 h-3 text-[#8a8f9b]" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="hidden md:inline-flex items-center bg-[#0c0e12] border border-[#232730] rounded-lg p-0.5">
          {(['comfortable', 'compact'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={density === mode}
              onClick={() => setDensity(mode)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium capitalize transition-all cursor-pointer ${
                density === mode
                  ? 'anodized-active text-[#f2f1ec]'
                  : 'text-[#8a8f9b] hover:text-[#f2f1ec] border border-transparent'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Error State Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="mb-4 p-4 rounded-xl border border-[#d96b78]/50 bg-[#d96b78]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-sm text-[#f2f1ec]">
            <AlertCircle className="w-4 h-4 text-[#d96b78] shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setReloadTick((t) => t + 1)}
            className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[34px] px-4 rounded-lg bg-[#191c21] border border-[#d96b78]/50 text-[#f2f1ec] hover:border-[#d96b78] text-xs font-medium transition-colors cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Mobile Ledger Cards (< md / < 768px) */}
      <div className="md:hidden space-y-2.5">
        {loading && schemes.length === 0 ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="instrument-panel rounded-xl p-4 animate-pulse space-y-3"
            >
              <div className="h-4 bg-[#191c21] rounded w-3/4" />
              <div className="h-3 bg-[#191c21] rounded w-1/2" />
              <div className="grid grid-cols-3 gap-2 pt-2">
                <div className="h-10 bg-[#0f1114] rounded-lg" />
                <div className="h-10 bg-[#0f1114] rounded-lg" />
                <div className="h-10 bg-[#0f1114] rounded-lg" />
              </div>
            </div>
          ))
        ) : !loading && schemes.length === 0 && !errorMsg ? (
          <div className="instrument-panel rounded-xl p-8 text-center space-y-3">
            <p className="text-sm text-[#a2a6b0]">No schemes match your active filters.</p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-[#191c21] border border-[#2ea89c] text-[#f2f1ec] text-xs font-medium cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset all filters</span>
              </button>
            )}
          </div>
        ) : (
          <div className={`space-y-2.5 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
            {schemes.map((scheme) => {
              const meta = parseSchemeMeta(scheme.name);
              return (
                <article
                  key={scheme.id}
                  className="instrument-panel rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/fund/${scheme.schemeCode}`}
                        className="block font-medium text-sm text-[#f2f1ec] hover:text-[#34b89a] transition-colors leading-snug line-clamp-2"
                      >
                        {scheme.name}
                      </Link>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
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
                        {scheme.category && (
                          <span className="text-xs text-[#8a8f9b] truncate max-w-full">
                            {scheme.category}
                          </span>
                        )}
                      </div>
                    </div>
                    <ShortlistButton schemeCode={scheme.schemeCode} name={scheme.name} compact />
                  </div>

                  {/* Primary Returns Strip */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-lg bg-[#0f1114] border border-[#23262d] px-2.5 py-2">
                      <div className="text-[11px] text-[#8a8f9b]">1Y Ret</div>
                      <div className={`text-sm font-semibold font-num mt-0.5 ${returnColorClass(scheme.return1Y)}`}>
                        {formatPct(scheme.return1Y, true)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#0f1114] border border-[#23262d] px-2.5 py-2">
                      <div className="text-[11px] text-[#8a8f9b]">3Y Ret</div>
                      <div className={`text-sm font-semibold font-num mt-0.5 ${returnColorClass(scheme.return3Y)}`}>
                        {formatPct(scheme.return3Y, true)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#0f1114] border border-[#23262d] px-2.5 py-2">
                      <div className="text-[11px] text-[#8a8f9b]">5Y Ret</div>
                      <div className={`text-sm font-semibold font-num mt-0.5 ${returnColorClass(scheme.return5Y)}`}>
                        {formatPct(scheme.return5Y, true)}
                      </div>
                    </div>
                  </div>

                  {/* Risk Ratios */}
                  <div className="grid grid-cols-3 gap-2 text-xs pt-0.5">
                    <div>
                      <span className="text-[#8a8f9b] block text-[11px]">Sharpe</span>
                      <span className="text-[#f2f1ec] font-medium font-num">{formatNum(scheme.sharpeRatio)}</span>
                    </div>
                    <div>
                      <span className="text-[#8a8f9b] block text-[11px]">Sortino</span>
                      <span className="text-[#f2f1ec] font-medium font-num">{formatNum(scheme.sortinoRatio)}</span>
                    </div>
                    <div>
                      <span className="text-[#8a8f9b] block text-[11px]">Alpha</span>
                      <span className={`font-medium font-num ${returnColorClass(scheme.alpha)}`}>
                        {formatPct(scheme.alpha, true)}
                      </span>
                    </div>
                  </div>

                  <details className="group border-t border-[#23262d] pt-1">
                    <summary className="flex items-center justify-between text-xs text-[#a2a6b0] hover:text-[#f2f1ec] cursor-pointer list-none min-h-[40px]">
                      <span>More risk &amp; capture ratios</span>
                      <ChevronDown className="w-4 h-4 transition-transform motion-reduce:transition-none group-open:rotate-180" />
                    </summary>
                    <div className="grid grid-cols-2 gap-2 pb-1 text-xs">
                      <div className="flex justify-between bg-[#0f1114] border border-[#23262d] rounded-md px-2.5 py-1.5">
                        <span className="text-[#8a8f9b]">Beta</span>
                        <span className="text-[#f2f1ec] font-num">{formatNum(scheme.beta)}</span>
                      </div>
                      <div className="flex justify-between bg-[#0f1114] border border-[#23262d] rounded-md px-2.5 py-1.5">
                        <span className="text-[#8a8f9b]">Info Ratio</span>
                        <span className="text-[#f2f1ec] font-num">{formatNum(scheme.informationRatio)}</span>
                      </div>
                      <div className="bg-[#0c0e12] border border-[#232730] rounded-md px-2.5 py-1.5 space-y-1">
                        <div className="flex justify-between">
                          <span className="text-[#8a8f9b]">Up Capture</span>
                          <span className="text-[#f2f1ec] font-num">{formatCapturePct(scheme.upsideCapture)}</span>
                        </div>
                        {isValidNumber(scheme.upsideCapture) && (
                          <div className="h-1 w-full rounded-full bg-[#13161b] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#34b89a]"
                              style={{ width: `${Math.min(100, Math.max(0, (scheme.upsideCapture / 150) * 100))}%` }}
                            />
                          </div>
                        )}
                      </div>
                      <div className="bg-[#0c0e12] border border-[#232730] rounded-md px-2.5 py-1.5 space-y-1">
                        <div className="flex justify-between">
                          <span className="text-[#8a8f9b]">Down Capture</span>
                          <span className="text-[#f2f1ec] font-num">{formatCapturePct(scheme.downsideCapture)}</span>
                        </div>
                        {isValidNumber(scheme.downsideCapture) && (
                          <div className="h-1 w-full rounded-full bg-[#13161b] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#d96b78]"
                              style={{ width: `${Math.min(100, Math.max(0, (scheme.downsideCapture / 150) * 100))}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </details>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Precision Financial Ledger Table (>= md / >= 768px) */}
      <div className="hidden md:block relative instrument-panel rounded-t-xl overflow-hidden">
        {loading && schemes.length > 0 && (
          <div className="absolute top-0 inset-x-0 h-0.5 bg-[#2ea89c]/20 overflow-hidden z-30">
            <div className="h-full w-1/3 bg-[#2ea89c] animate-pulse" />
          </div>
        )}
        <div className="overflow-x-auto custom-scrollbar max-h-[75vh]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-20 bg-[#0c0e12]">
              {/* Grouped Column Super-Header */}
              <tr className="text-[10px] font-semibold uppercase tracking-[0.09em] text-[#8a8f9b] border-b border-[#232730]">
                <th
                  scope="colgroup"
                  className="sticky left-0 bg-[#0c0e12] z-30 py-2 px-4 border-r border-[#232730]"
                >
                  Scheme
                </th>
                <th scope="colgroup" colSpan={3} className="py-2 px-3 text-right border-l border-[#232730]">
                  Annualized Returns
                </th>
                <th scope="colgroup" colSpan={4} className="py-2 px-3 text-right border-l border-[#232730]">
                  Risk-Adjusted (vs 6% RF)
                </th>
                <th scope="colgroup" colSpan={3} className="py-2 px-3 text-right border-l border-[#232730]">
                  Nifty 50 Capture
                </th>
              </tr>

              {/* Sortable Metric Headers */}
              <tr className="text-[11px] font-medium text-[#a2a6b0] uppercase tracking-wider border-b border-[#232730] select-none">
                <th
                  scope="col"
                  className="sticky left-0 bg-[#0c0e12] z-30 py-2.5 px-4 min-w-[270px] max-w-[350px] border-r border-[#232730]"
                >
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
                    idx === 0 || idx === 3 || idx === 7 ? 'border-l border-[#23262d]' : '';

                  return (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={ariaSort}
                      className={`py-1.5 px-2 text-right whitespace-nowrap ${groupBorder}`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        title={col.tip}
                        className={`inline-flex items-center justify-end w-full py-1 px-1.5 rounded hover:text-[#f2f1ec] hover:bg-[#191c21] transition-colors cursor-pointer group uppercase ${
                          isActive ? 'text-[#f2f1ec]' : ''
                        }`}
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
              className={`divide-y divide-[#23262d] text-[13px] transition-opacity ${
                loading && schemes.length > 0 ? 'opacity-60' : 'opacity-100'
              }`}
            >
              {loading && schemes.length === 0 ? (
                Array.from({ length: 8 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="sticky left-0 bg-[#13161b] z-10 py-3 px-4 border-r border-[#232730]">
                      <div className="h-4 bg-[#191c21] rounded w-4/5 mb-1.5" />
                      <div className="h-3 bg-[#191c21] rounded w-1/2" />
                    </td>
                    {Array.from({ length: 10 }).map((__, cIdx) => (
                      <td key={cIdx} className="py-3 px-3">
                        <div className="h-3.5 bg-[#191c21] rounded w-12 ml-auto" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : !loading && schemes.length === 0 && !errorMsg ? (
                <tr>
                  <td colSpan={11} className="py-14 text-center text-[#a2a6b0] text-sm">
                    <p>No schemes match your active criteria.</p>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#191c21] border border-[#2ea89c] text-[#f2f1ec] text-xs font-medium cursor-pointer"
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
                    <tr key={scheme.id} className="hover:bg-[#1b1f27] transition-colors group">
                      <td
                        className={`sticky left-0 bg-[#13161b] group-hover:bg-[#1b1f27] z-10 ${stickyPad} border-r border-[#232730] transition-colors`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/fund/${scheme.schemeCode}`}
                              title={scheme.name}
                              className="font-medium text-[#f2f1ec] hover:text-[#34b89a] group-hover:text-[#34b89a] transition-colors line-clamp-2 leading-snug block"
                            >
                              {scheme.name}
                            </Link>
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
                              {scheme.category && (
                                <span className="text-[11px] text-[#8a8f9b] truncate max-w-[180px]">
                                  {scheme.category}
                                </span>
                              )}
                            </div>
                          </div>
                          <ShortlistButton schemeCode={scheme.schemeCode} name={scheme.name} compact />
                        </div>
                      </td>

                      <td className={`${cellPad} text-right font-medium font-num border-l border-[#23262d] ${returnColorClass(scheme.return1Y)}`}>
                        {formatPct(scheme.return1Y, true)}
                      </td>
                      <td className={`${cellPad} text-right font-medium font-num ${returnColorClass(scheme.return3Y)}`}>
                        {formatPct(scheme.return3Y, true)}
                      </td>
                      <td className={`${cellPad} text-right font-medium font-num ${returnColorClass(scheme.return5Y)}`}>
                        {formatPct(scheme.return5Y, true)}
                      </td>

                      <td className={`${cellPad} text-right text-[#f2f1ec] font-num border-l border-[#23262d]`}>
                        {formatNum(scheme.sharpeRatio)}
                      </td>
                      <td className={`${cellPad} text-right text-[#f2f1ec] font-num`}>
                        {formatNum(scheme.sortinoRatio)}
                      </td>
                      <td className={`${cellPad} text-right text-[#f2f1ec] font-num`}>
                        {formatNum(scheme.beta)}
                      </td>
                      <td className={`${cellPad} text-right font-medium font-num ${returnColorClass(scheme.alpha)}`}>
                        {formatPct(scheme.alpha, true)}
                      </td>

                      <td className={`${cellPad} text-right text-[#f2f1ec] font-num border-l border-[#232730]`}>
                        <div>{formatCapturePct(scheme.upsideCapture)}</div>
                        {isValidNumber(scheme.upsideCapture) && (
                          <div className="w-14 h-1 rounded-full bg-[#0c0e12] border border-[#232730]/80 overflow-hidden ml-auto mt-1">
                            <div
                              className="h-full rounded-full bg-[#34b89a]"
                              style={{ width: `${Math.min(100, Math.max(0, (scheme.upsideCapture / 150) * 100))}%` }}
                            />
                          </div>
                        )}
                      </td>
                      <td className={`${cellPad} text-right text-[#f2f1ec] font-num`}>
                        <div>{formatCapturePct(scheme.downsideCapture)}</div>
                        {isValidNumber(scheme.downsideCapture) && (
                          <div className="w-14 h-1 rounded-full bg-[#0c0e12] border border-[#232730]/80 overflow-hidden ml-auto mt-1">
                            <div
                              className="h-full rounded-full bg-[#d96b78]"
                              style={{ width: `${Math.min(100, Math.max(0, (scheme.downsideCapture / 150) * 100))}%` }}
                            />
                          </div>
                        )}
                      </td>
                      <td className={`${cellPad} text-right text-[#f2f1ec] font-num`}>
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

      {/* Pagination Footer */}
      <div className="mt-3 md:mt-0 md:rounded-b-xl rounded-xl md:rounded-t-none border border-[#232730] flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-[#0c0e12] text-xs">
        <div className="flex items-center justify-between w-full sm:w-auto gap-3">
          <button
            type="button"
            onClick={() => handlePageChange(Math.max(1, page - 1))}
            disabled={page <= 1}
            className="min-h-[44px] sm:min-h-[34px] px-4 py-1.5 bg-[#121417] border border-[#23262d] text-[#f2f1ec] rounded-lg font-medium disabled:opacity-40 hover:border-[#323640] transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            Previous
          </button>

          <span className="text-[#a2a6b0] font-num">
            Page <span className="text-[#f2f1ec] font-semibold">{page}</span> / {totalPages}
          </span>

          <button
            type="button"
            onClick={() => handlePageChange(page + 1)}
            disabled={page >= totalPages}
            className="min-h-[44px] sm:min-h-[34px] px-4 py-1.5 bg-[#121417] border border-[#23262d] text-[#f2f1ec] rounded-lg font-medium disabled:opacity-40 hover:border-[#323640] transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="page-size-select" className="text-[#8a8f9b]">
            Rows:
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
            className="min-h-[44px] sm:min-h-[32px] bg-[#121417] text-[#f2f1ec] rounded-lg px-2.5 py-1 border border-[#23262d] outline-none text-base sm:text-xs font-num"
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
