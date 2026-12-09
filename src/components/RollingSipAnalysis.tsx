'use client';

import { useState, useMemo } from 'react';
import {
  BASE_SIP_UNIT,
  computeRollingSipBase,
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

type RollingSipAnalysisProps = {
  navs: { date: string; nav: number }[];
};

const ROLLING_DURATIONS = [0.25, 0.5, 1, 3, 5, 10] as const;

export default function RollingSipAnalysis({ navs }: RollingSipAnalysisProps) {
  const [sipInput, setSipInput] = useState<string>('10000');
  const [durationYears, setDurationYears] = useState<number>(3);

  const debouncedInput = useDebounce(sipInput, 250);
  const parsedAmount = Number(debouncedInput);
  const validSipAmount =
    Number.isFinite(parsedAmount) && parsedAmount > 0 ? Math.min(parsedAmount, 100_000_000) : 0;

  const parsedNavs = useMemo(() => parseNavSeries(navs), [navs]);

  const baseSipSeries = useMemo(
    () => computeRollingSipBase(parsedNavs, durationYears),
    [parsedNavs, durationYears]
  );

  const rollingData = useMemo(() => {
    if (validSipAmount <= 0) return [];
    const scale = validSipAmount / BASE_SIP_UNIT;
    return baseSipSeries.map((pt) => ({
      endDate: pt.endDate,
      xirr: pt.xirr,
      finalAmount: pt.baseFinalAmount * scale,
    }));
  }, [baseSipSeries, validSipAmount]);

  const xirrSummary = useMemo(
    () => summarizeSeriesValues(rollingData.map((d) => d.xirr)),
    [rollingData]
  );
  const amountSummary = useMemo(
    () => summarizeSeriesValues(rollingData.map((d) => d.finalAmount)),
    [rollingData]
  );

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-end gap-4 md:gap-6 mb-8">
        <div>
          <label htmlFor="rolling-sip-amount" className="block text-xs font-medium text-zinc-400 mb-1.5">
            Monthly SIP (₹)
          </label>
          <input
            id="rolling-sip-amount"
            type="number"
            inputMode="numeric"
            min={1}
            max={100000000}
            value={sipInput}
            onChange={(e) => setSipInput(e.target.value)}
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

      {validSipAmount <= 0 ? (
        <div role="status" className="text-amber-300 text-sm text-center py-10">
          Enter a monthly SIP amount greater than ₹0 to run rolling XIRR calculations.
        </div>
      ) : rollingData.length === 0 ? (
        <div className="text-zinc-400 text-sm text-center py-10">
          Not enough historical data for a {durationYears}-year rolling analysis.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-8 text-center">
            <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
              <div className="text-zinc-400 text-xs">Average XIRR</div>
              <div className={`text-lg sm:text-xl font-bold mt-1 tabular-nums ${xirrSummary.avg >= 0 ? 'text-teal-400' : 'text-rose-400'}`}>
                {formatPctPoints(xirrSummary.avg)}
              </div>
            </div>
            <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
              <div className="text-zinc-400 text-xs">Max XIRR</div>
              <div className={`text-lg sm:text-xl font-bold mt-1 tabular-nums ${xirrSummary.max >= 0 ? 'text-teal-400' : 'text-rose-400'}`}>
                {formatPctPoints(xirrSummary.max)}
              </div>
            </div>
            <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
              <div className="text-zinc-400 text-xs">Min XIRR</div>
              <div className={`text-lg sm:text-xl font-bold mt-1 tabular-nums ${xirrSummary.min >= 0 ? 'text-teal-400' : 'text-rose-400'}`}>
                {formatPctPoints(xirrSummary.min)}
              </div>
            </div>
            <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
              <div className="text-zinc-400 text-xs">Avg Final Amount</div>
              <div className="text-lg sm:text-xl font-bold text-teal-400 mt-1 tabular-nums">
                {formatINR(amountSummary.avg)}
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
                  itemStyle={{ color: CHART_TOKENS.positive }}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  labelFormatter={(label) => format(new Date(String(label)), 'MMM yyyy')}
                  formatter={(value) => [`${Number(value ?? 0).toFixed(2)}%`, 'Rolling XIRR']}
                />
                <Line
                  type="monotone"
                  dataKey="xirr"
                  stroke={CHART_TOKENS.positive}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                  activeDot={{ r: 6, fill: CHART_TOKENS.positive, stroke: CHART_TOKENS.surface, strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
