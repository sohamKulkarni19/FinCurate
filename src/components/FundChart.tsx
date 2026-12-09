'use client';

import { useMemo, useState } from 'react';
import { calculateCAGR } from '@/domain/math';
import {
  CHART_TOKENS,
  CHART_TOOLTIP_CONTENT_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
} from '@/lib/chartTheme';
import { formatPctPoints } from '@/lib/formatters';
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
      <div className="py-12 text-center text-sm text-zinc-400">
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="text-sm font-medium">
          <span className="text-zinc-400 mr-2">
            {isAnnualized ? 'Annualized Return:' : 'Absolute Return:'}
          </span>
          <span className={`tabular-nums ${isPositive ? 'text-teal-400' : 'text-rose-400'}`}>
            {displayReturn > 0 ? '+' : ''}
            {formatPctPoints(displayReturn)}
          </span>
        </div>
        <div className="grid grid-cols-3 sm:flex sm:flex-wrap bg-zinc-900 border border-zinc-700/80 rounded-xl p-1 gap-1 w-full sm:w-auto">
          {DURATIONS.map((dur) => (
            <button
              key={dur}
              type="button"
              aria-pressed={duration === dur}
              onClick={() => setDuration(dur)}
              className={`min-h-[44px] md:min-h-[36px] [@media(pointer:coarse)]:min-h-[44px] px-3 sm:px-3.5 py-1 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                duration === dur
                  ? 'bg-zinc-700 text-white'
                  : 'text-zinc-300 hover:text-white'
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
                <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_TOKENS.grid} vertical={false} />
            <XAxis
              dataKey="date"
              stroke={CHART_TOKENS.axis}
              tick={{ fontSize: 11 }}
              tickFormatter={(val) => format(new Date(String(val)), 'MMM yyyy')}
              minTickGap={45}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              stroke={CHART_TOKENS.axis}
              tick={{ fontSize: 11 }}
              domain={domain}
              tickFormatter={(val) => `₹${Number(val).toFixed(0)}`}
              axisLine={false}
              tickLine={false}
              width={52}
            />
            <Tooltip
              contentStyle={CHART_TOOLTIP_CONTENT_STYLE}
              itemStyle={{ color }}
              labelStyle={CHART_TOOLTIP_LABEL_STYLE}
              labelFormatter={(label) => format(new Date(String(label)), 'dd MMM yyyy')}
              formatter={(value) => [`₹${Number(value ?? 0).toFixed(2)}`, 'NAV']}
            />
            <Area
              type="monotone"
              dataKey="nav"
              stroke={color}
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorNav)"
              isAnimationActive={false}
              activeDot={{ r: 6, fill: color, stroke: CHART_TOKENS.surface, strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
