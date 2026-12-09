'use client';

import { useState, useMemo } from 'react';
import {
  computeRollingLumpsumRatios,
  parseNavSeries,
  summarizeSeriesValues,
} from '@/domain/rolling';
import { CHART_TOKENS } from '@/lib/chartTheme';
import { formatINR, formatPctPoints } from '@/lib/formatters';
import { useDebounce } from '@/hooks/useDebounce';
import { ChartTooltip } from '@/components/ChartTooltip';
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
      <div className="flex flex-col md:flex-row md:items-end gap-4 md:gap-6 mb-6">
        <div>
          <label htmlFor="rolling-lumpsum-amount" className="block text-xs font-medium text-[#a2a6b0] mb-1.5">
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
            className="min-h-[44px] w-full sm:w-48 bg-[#0f1114] border border-[#23262d] rounded-lg px-3 py-2 text-base sm:text-sm text-[#f2f1ec] focus:outline-none focus:border-[#2ea89c] font-num"
          />
        </div>

        <div className="w-full md:w-auto">
          <span className="block text-xs font-medium text-[#a2a6b0] mb-1.5">Rolling Horizon</span>
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap bg-[#0f1114] border border-[#23262d] rounded-lg p-0.5 gap-0.5">
            {ROLLING_DURATIONS.map((years) => (
              <button
                key={years}
                type="button"
                aria-pressed={durationYears === years}
                onClick={() => setDurationYears(years)}
                className={`min-h-[44px] md:min-h-[34px] [@media(pointer:coarse)]:min-h-[44px] px-3 py-1 rounded-md text-xs font-num font-medium transition-colors cursor-pointer ${
                  durationYears === years
                    ? 'bg-[#191c21] border border-[#2ea89c] text-[#f2f1ec]'
                    : 'text-[#a2a6b0] hover:text-[#f2f1ec] border border-transparent'
                }`}
              >
                {years === 0.25 ? '3M' : years === 0.5 ? '6M' : `${years}Y`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {validLumpsumAmount <= 0 ? (
        <div role="status" className="text-[#e0b05c] text-sm text-center py-10">
          Enter a lumpsum amount greater than ₹0 to run rolling CAGR calculations.
        </div>
      ) : rollingData.length === 0 ? (
        <div className="text-[#a2a6b0] text-sm text-center py-10">
          Not enough historical data for a {durationYears}-year rolling analysis.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 rounded-xl border border-[#23262d] bg-[#0f1114] divide-y md:divide-y-0 md:divide-x divide-[#23262d] mb-6 text-center">
            <div className="p-3.5 sm:p-4">
              <div className="text-[#8a8f9b] text-xs">Average CAGR</div>
              <div className="text-lg sm:text-xl font-semibold text-[#f2f1ec] mt-1 font-num">
                {formatPctPoints(cagrSummary.avg)}
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-[#8a8f9b] text-xs">Max CAGR</div>
              <div className="text-lg sm:text-xl font-semibold text-[#34b89a] mt-1 font-num">
                {formatPctPoints(cagrSummary.max)}
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-[#8a8f9b] text-xs">Min CAGR</div>
              <div className="text-lg sm:text-xl font-semibold text-[#d96b78] mt-1 font-num">
                {formatPctPoints(cagrSummary.min)}
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-[#8a8f9b] text-xs">Avg Final Corpus</div>
              <div className="text-lg sm:text-xl font-semibold text-[#7e8ce0] mt-1 font-num">
                {formatINR(valueSummary.avg)}
              </div>
            </div>
          </div>

          <div className="h-[260px] sm:h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rollingData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_TOKENS.grid} vertical={false} />
                <XAxis
                  dataKey="endDate"
                  stroke={CHART_TOKENS.axis}
                  tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                  tickFormatter={(val) => format(new Date(String(val)), 'MMM yy')}
                  minTickGap={30}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  stroke={CHART_TOKENS.axis}
                  tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                  tickFormatter={(val) => `${Number(val).toFixed(0)}%`}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <ReferenceLine y={0} stroke={CHART_TOKENS.reference} strokeDasharray="3 3" opacity={0.7} />
                <ReferenceLine
                  y={6}
                  stroke={CHART_TOKENS.reference}
                  strokeDasharray="4 4"
                  label={{ value: '6% RF', position: 'insideTopRight', fill: CHART_TOKENS.axis, fontSize: 10 }}
                />
                <Tooltip
                  cursor={{ stroke: CHART_TOKENS.border, strokeDasharray: '3 3' }}
                  content={
                    <ChartTooltip
                      formatLabel={(label) => format(new Date(String(label)), 'MMM yyyy')}
                      formatValue={(val, name) =>
                        name === 'cagr'
                          ? [`${val.toFixed(2)}%`, 'Rolling CAGR']
                          : [`₹${val.toFixed(0)}`, 'Final Value']
                      }
                    />
                  }
                />
                <Line
                  type="monotone"
                  dataKey="cagr"
                  stroke={CHART_TOKENS.secondary}
                  strokeWidth={1.75}
                  dot={false}
                  isAnimationActive={false}
                  activeDot={{ r: 5, fill: CHART_TOKENS.secondary, stroke: CHART_TOKENS.surface, strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
