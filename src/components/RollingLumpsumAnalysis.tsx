'use client';

import { useState, useMemo } from 'react';
import {
  computeRollingLumpsumRatios,
  parseNavSeries,
  summarizeSeriesValues,
} from '@/domain/rolling';
import {
  CHART_TOKENS,
  CHART_TOOLTIP_CONTENT_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
} from '@/lib/chartTheme';
import { formatINR, formatPctPoints } from '@/lib/formatters';
import { useDebounce } from '@/hooks/useDebounce';
import { format } from 'date-fns';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

type RollingLumpsumAnalysisProps = {
  navs: { date: string; nav: number }[];
};

const ROLLING_DURATIONS = [0.25, 0.5, 1, 3, 5, 10] as const;

export default function RollingLumpsumAnalysis({ navs }: RollingLumpsumAnalysisProps) {
  const [lumpsumInput, setLumpsumInput] = useState<string>('100000');
  const [durationYears, setDurationYears] = useState<number>(3);

  const debouncedInput = useDebounce(lumpsumInput, 250);
  const parsedAmount = Number(debouncedInput);
  const validLumpsumAmount =
    Number.isFinite(parsedAmount) && parsedAmount > 0 ? Math.min(parsedAmount, 1_000_000_000) : 0;

  const parsedNavs = useMemo(() => parseNavSeries(navs), [navs]);

  const baseRollingRatios = useMemo(
    () => computeRollingLumpsumRatios(parsedNavs, durationYears),
    [parsedNavs, durationYears]
  );

  const rollingData = useMemo(() => {
    if (validLumpsumAmount <= 0) return [];
    return baseRollingRatios.map((pt) => ({
      endDate: pt.endDate,
      cagr: pt.cagr,
      finalValue: validLumpsumAmount * pt.multiplier,
    }));
  }, [baseRollingRatios, validLumpsumAmount]);

  const cagrSummary = useMemo(
    () => summarizeSeriesValues(rollingData.map((d) => d.cagr)),
    [rollingData]
  );
  const valueSummary = useMemo(
    () => summarizeSeriesValues(rollingData.map((d) => d.finalValue)),
    [rollingData]
  );

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-end gap-4 md:gap-6 mb-8">
        <div>
          <label htmlFor="rolling-lumpsum-amount" className="block text-xs font-medium text-zinc-400 mb-1.5">
            Lumpsum Amount (₹)
          </label>
          <input
            id="rolling-lumpsum-amount"
            type="number"
            inputMode="numeric"
            min={1}
            max={1000000000}
            value={lumpsumInput}
            onChange={(e) => setLumpsumInput(e.target.value)}
            className="min-h-[44px] w-full sm:w-48 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-base sm:text-sm text-white focus:outline-none focus:border-teal-500 tabular-nums"
          />
        </div>

        <div className="w-full md:w-auto">
          <span className="block text-xs font-medium text-zinc-400 mb-1.5">Duration</span>
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap bg-zinc-900 border border-zinc-700/80 rounded-xl p-1 gap-1">
            {ROLLING_DURATIONS.map((years) => (
              <button
                key={years}
                type="button"
                aria-pressed={durationYears === years}
                onClick={() => setDurationYears(years)}
                className={`min-h-[44px] md:min-h-[36px] [@media(pointer:coarse)]:min-h-[44px] px-3 sm:px-3.5 py-1 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  durationYears === years
                    ? 'bg-teal-500 text-zinc-950 font-semibold'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {years === 0.25 ? '3M' : years === 0.5 ? '6M' : `${years}Y`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {validLumpsumAmount <= 0 ? (
        <div role="status" className="text-amber-300 text-sm text-center py-10">
          Enter a lumpsum amount greater than ₹0 to run rolling CAGR calculations.
        </div>
      ) : rollingData.length === 0 ? (
        <div className="text-zinc-400 text-sm text-center py-10">
          Not enough historical data for a {durationYears}-year rolling analysis.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-8 text-center">
            <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
              <div className="text-zinc-400 text-xs">Average CAGR</div>
              <div className="text-lg sm:text-xl font-bold text-white mt-1 tabular-nums">
                {formatPctPoints(cagrSummary.avg)}
              </div>
            </div>
            <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
              <div className="text-zinc-400 text-xs">Max CAGR</div>
              <div className="text-lg sm:text-xl font-bold text-teal-400 mt-1 tabular-nums">
                {formatPctPoints(cagrSummary.max)}
              </div>
            </div>
            <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
              <div className="text-zinc-400 text-xs">Min CAGR</div>
              <div className="text-lg sm:text-xl font-bold text-rose-400 mt-1 tabular-nums">
                {formatPctPoints(cagrSummary.min)}
              </div>
            </div>
            <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
              <div className="text-zinc-400 text-xs">Avg Final Value</div>
              <div className="text-lg sm:text-xl font-bold text-indigo-400 mt-1 tabular-nums">
                {formatINR(valueSummary.avg)}
              </div>
            </div>
          </div>

          <div className="h-[260px] sm:h-[300px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rollingData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_TOKENS.grid} vertical={false} />
                <XAxis
                  dataKey="endDate"
                  stroke={CHART_TOKENS.axis}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(val) => format(new Date(String(val)), 'MMM yy')}
                  minTickGap={30}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  stroke={CHART_TOKENS.axis}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(val) => `${Number(val).toFixed(0)}%`}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <ReferenceLine y={0} stroke={CHART_TOKENS.axis} strokeDasharray="3 3" opacity={0.5} />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_CONTENT_STYLE}
                  itemStyle={{ color: CHART_TOKENS.secondary }}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  labelFormatter={(label) => format(new Date(String(label)), 'MMM yyyy')}
                  formatter={(value, name) => {
                    if (name === 'cagr') return [`${Number(value ?? 0).toFixed(2)}%`, 'Rolling CAGR'];
                    if (name === 'finalValue') return [`₹${Number(value ?? 0).toFixed(0)}`, 'Final Value'];
                    return [String(value ?? ''), String(name ?? '')];
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="cagr"
                  stroke={CHART_TOKENS.secondary}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                  activeDot={{ r: 6, fill: CHART_TOKENS.secondary, stroke: CHART_TOKENS.surface, strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
