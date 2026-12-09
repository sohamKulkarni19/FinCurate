'use client';

import React from 'react';

type TooltipEntry = {
  name?: string | number;
  value?: number | string | (number | string)[];
  color?: string;
  dataKey?: string | number;
};

type ChartTooltipProps = {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  formatLabel?: (label: string | number) => string;
  formatValue?: (value: number, name: string, entry: TooltipEntry) => [string, string];
};

/** Artisanal matte-graphite tooltip card with crisp 1px hairlines and aligned tabular numerals. */
export function ChartTooltip({
  active,
  payload,
  label,
  formatLabel,
  formatValue,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const formattedHeader =
    label !== undefined && formatLabel ? formatLabel(label) : String(label ?? '');

  return (
    <div className="bg-[#191c21] border border-[#323640] rounded-lg px-3 py-2.5 shadow-lg min-w-[160px] max-w-[280px]">
      {formattedHeader && (
        <div className="text-[11px] font-medium text-[#8a8f9b] pb-1.5 mb-1.5 border-b border-[#23262d] font-num">
          {formattedHeader}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const rawVal = Array.isArray(entry.value) ? entry.value[0] : entry.value;
          const numVal = Number(rawVal ?? 0);
          const rawName = String(entry.name ?? entry.dataKey ?? '');
          const [displayVal, displayLabel] = formatValue
            ? formatValue(numVal, rawName, entry)
            : [String(rawVal ?? '-'), rawName];

          return (
            <div key={`${rawName}-${idx}`} className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-[#a2a6b0] truncate min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color || 'var(--chart-positive)' }}
                  aria-hidden="true"
                />
                <span className="truncate">{displayLabel}</span>
              </span>
              <span className="font-num font-semibold text-[#f2f1ec] shrink-0">
                {displayVal}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
