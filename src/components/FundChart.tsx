'use client';

import { useMemo, useState } from 'react';
import { calculateCAGR } from '@/domain/math';
import { CHART_TOKENS } from '@/lib/chartTheme';
import { formatPctPoints } from '@/lib/formatters';
import { ChartTooltip } from '@/components/ChartTooltip';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { format } from 'date-fns';

type FundChartProps = {
  data: { date: string; nav: number }[];
};

const DURATIONS = ['3M', '6M', '1Y', '3Y', '5Y', 'ALL'] as const;

export default function FundChart({ data }: FundChartProps) {
  const [duration, setDuration] = useState<(typeof DURATIONS)[number]>('ALL');

  const chartData = useMemo(() => {
    let filteredData = data;
    if (duration !== 'ALL' && data.length > 0) {
      const lastDate = new Date(data[data.length - 1].date);
      const startDate = new Date(lastDate);

      if (duration === '3M') startDate.setMonth(startDate.getMonth() - 3);
      else if (duration === '6M') startDate.setMonth(startDate.getMonth() - 6);
      else if (duration === '1Y') startDate.setFullYear(startDate.getFullYear() - 1);
      else if (duration === '3Y') startDate.setFullYear(startDate.getFullYear() - 3);
      else if (duration === '5Y') startDate.setFullYear(startDate.getFullYear() - 5);

      filteredData = data.filter((d) => new Date(d.date) >= startDate);
    }

    if (filteredData.length > 2000) {
      const step = Math.ceil(filteredData.length / 2000);
      return filteredData.filter((_, i) => i % step === 0);
    }
    return filteredData;
  }, [data, duration]);

  if (chartData.length < 2) {
    return (
      <div className="py-12 text-center text-sm text-[#a2a6b0]">
        Not enough NAV observations to render a chart for the selected window.
      </div>
    );
  }

  let minNav = Infinity;
  let maxNav = -Infinity;
  for (const d of chartData) {
    if (d.nav < minNav) minNav = d.nav;
    if (d.nav > maxNav) maxNav = d.nav;
  }

  const domain = [Math.max(0, minNav * 0.9), maxNav * 1.1];
  const isPositive = chartData[chartData.length - 1].nav >= chartData[0].nav;
  const color = isPositive ? CHART_TOKENS.positive : CHART_TOKENS.negative;
  const isAnnualized = duration !== '3M' && duration !== '6M';

  const displayReturn = isAnnualized
    ? calculateCAGR(
        { date: new Date(chartData[0].date), nav: chartData[0].nav },
        { date: new Date(chartData[chartData.length - 1].date), nav: chartData[chartData.length - 1].nav }
      ) * 100
    : ((chartData[chartData.length - 1].nav - chartData[0].nav) / chartData[0].nav) * 100;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="text-sm font-medium">
          <span className="text-[#8a8f9b] mr-2">
            {isAnnualized ? 'Annualized Return:' : 'Absolute Return:'}
          </span>
          <span className={`font-num font-semibold ${isPositive ? 'text-[#34b89a]' : 'text-[#d96b78]'}`}>
            {displayReturn > 0 ? '+' : ''}
            {formatPctPoints(displayReturn)}
          </span>
        </div>
        <div className="grid grid-cols-3 sm:flex sm:flex-wrap bg-[#0f1114] border border-[#23262d] rounded-lg p-0.5 gap-0.5 w-full sm:w-auto">
          {DURATIONS.map((dur) => (
            <button
              key={dur}
              type="button"
              aria-pressed={duration === dur}
              onClick={() => setDuration(dur)}
              className={`min-h-[44px] md:min-h-[34px] [@media(pointer:coarse)]:min-h-[44px] px-3 py-1 rounded-md text-xs font-num font-medium transition-colors cursor-pointer ${
                duration === dur
                  ? 'bg-[#191c21] border border-[#323640] text-[#f2f1ec]'
                  : 'text-[#a2a6b0] hover:text-[#f2f1ec] border border-transparent'
              }`}
            >
              {dur}
            </button>
          ))}
        </div>
      </div>
      <div className="h-[280px] sm:h-[400px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorNav" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.22} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_TOKENS.grid} vertical={false} />
            <XAxis
              dataKey="date"
              stroke={CHART_TOKENS.axis}
              tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
              tickFormatter={(val) => format(new Date(String(val)), 'MMM yy')}
              minTickGap={45}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              stroke={CHART_TOKENS.axis}
              tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
              domain={domain}
              tickFormatter={(val) => `₹${Number(val).toFixed(0)}`}
              axisLine={false}
              tickLine={false}
              width={54}
            />
            <Tooltip
              cursor={{ stroke: CHART_TOKENS.border, strokeDasharray: '3 3' }}
              content={
                <ChartTooltip
                  formatLabel={(label) => format(new Date(String(label)), 'dd MMM yyyy')}
                  formatValue={(val) => [`₹${val.toFixed(2)}`, 'NAV']}
                />
              }
            />
            <Area
              type="monotone"
              dataKey="nav"
              stroke={color}
              strokeWidth={1.75}
              fillOpacity={1}
              fill="url(#colorNav)"
              isAnimationActive={false}
              activeDot={{ r: 5, fill: color, stroke: CHART_TOKENS.surface, strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
