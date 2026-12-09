'use client';

import { format } from 'date-fns';
import {
  CHART_TOKENS,
  CHART_TOOLTIP_CONTENT_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
} from '@/lib/chartTheme';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

export type ChartSeriesFund = {
  schemeCode: number;
  name: string;
};

export function CompareGrowthChart({
  chartData,
  funds,
  colors,
}: {
  chartData: Record<string, string | number>[];
  funds: ChartSeriesFund[];
  colors: readonly string[];
}) {
  return (
    <div className="h-[260px] sm:h-[400px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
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
            domain={['auto', 'auto']}
            tickFormatter={(val) => `₹${(Number(val) / 1000).toFixed(0)}k`}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip
            contentStyle={CHART_TOOLTIP_CONTENT_STYLE}
            itemStyle={{ fontWeight: 500 }}
            labelStyle={CHART_TOOLTIP_LABEL_STYLE}
            labelFormatter={(label) => format(new Date(String(label)), 'dd MMM yyyy')}
            formatter={(value, name) => [`₹${Number(value ?? 0).toFixed(0)}`, String(name ?? '')]}
          />
          <Legend iconType="circle" wrapperStyle={{ paddingTop: '12px', fontSize: '12px' }} />

          {funds.map((f, i) => (
            <Line
              key={f.schemeCode}
              type="monotone"
              dataKey={f.name}
              stroke={colors[i % colors.length]}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              activeDot={{ r: 6, stroke: CHART_TOKENS.surface, strokeWidth: 2 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CompareRollingSipChart({
  rollingChartData,
  funds,
  colors,
}: {
  rollingChartData: Record<string, string | number>[];
  funds: ChartSeriesFund[];
  colors: readonly string[];
}) {
  return (
    <div className="h-[260px] sm:h-[380px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rollingChartData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_TOKENS.grid} vertical={false} />
          <XAxis
            dataKey="date"
            stroke={CHART_TOKENS.axis}
            tick={{ fontSize: 11 }}
            tickFormatter={(val) => format(new Date(String(val)), 'MMM yy')}
            minTickGap={45}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            stroke={CHART_TOKENS.axis}
            tick={{ fontSize: 11 }}
            domain={['auto', 'auto']}
            tickFormatter={(val) => `${Number(val).toFixed(0)}%`}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip
            contentStyle={CHART_TOOLTIP_CONTENT_STYLE}
            itemStyle={{ fontWeight: 500 }}
            labelStyle={CHART_TOOLTIP_LABEL_STYLE}
            labelFormatter={(label) => format(new Date(String(label)), 'MMM yyyy')}
            formatter={(value, name) => [`${Number(value ?? 0).toFixed(2)}%`, String(name ?? '')]}
          />
          <Legend iconType="circle" wrapperStyle={{ paddingTop: '12px', fontSize: '12px' }} />

          {funds.map((f, i) => (
            <Line
              key={f.schemeCode}
              type="monotone"
              dataKey={f.name}
              stroke={colors[i % colors.length]}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              activeDot={{ r: 6, stroke: CHART_TOKENS.surface, strokeWidth: 2 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
