'use client';

import { format } from 'date-fns';
import { CHART_TOKENS } from '@/lib/chartTheme';
import { ChartTooltip } from '@/components/ChartTooltip';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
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
            tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
            tickFormatter={(val) => format(new Date(String(val)), 'MMM yy')}
            minTickGap={45}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            stroke={CHART_TOKENS.axis}
            tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
            domain={['auto', 'auto']}
            tickFormatter={(val) => `₹${(Number(val) / 1000).toFixed(0)}k`}
            axisLine={false}
            tickLine={false}
            width={50}
          />
          <Tooltip
            cursor={{ stroke: CHART_TOKENS.border, strokeDasharray: '3 3' }}
            content={
              <ChartTooltip
                formatLabel={(label) => format(new Date(String(label)), 'dd MMM yyyy')}
                formatValue={(val, name) => [`₹${val.toFixed(0)}`, name]}
              />
            }
          />
          <Legend iconType="circle" wrapperStyle={{ paddingTop: '12px', fontSize: '12px' }} />

          {funds.map((f, i) => (
            <Line
              key={f.schemeCode}
              type="monotone"
              dataKey={f.name}
              stroke={colors[i % colors.length]}
              strokeWidth={1.75}
              dot={false}
              isAnimationActive={false}
              activeDot={{ r: 5, stroke: CHART_TOKENS.surface, strokeWidth: 2 }}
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
            tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
            tickFormatter={(val) => format(new Date(String(val)), 'MMM yy')}
            minTickGap={45}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            stroke={CHART_TOKENS.axis}
            tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
            domain={['auto', 'auto']}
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
                formatValue={(val, name) => [`${val.toFixed(2)}%`, name]}
              />
            }
          />
          <Legend iconType="circle" wrapperStyle={{ paddingTop: '12px', fontSize: '12px' }} />

          {funds.map((f, i) => (
            <Line
              key={f.schemeCode}
              type="monotone"
              dataKey={f.name}
              stroke={colors[i % colors.length]}
              strokeWidth={1.75}
              dot={false}
              isAnimationActive={false}
              activeDot={{ r: 5, stroke: CHART_TOKENS.surface, strokeWidth: 2 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
