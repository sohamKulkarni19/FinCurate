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
    <div className="bg-[#1b1f27] border border-[#343a47] rounded-lg px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_12px_28px_-8px_rgba(0,0,0,0.85)] min-w-[165px] max-w-[290px]">
      {formattedHeader && (
        <div className="text-[11px] font-medium text-[#8a8f9b] pb-1.5 mb-1.5 border-b border-[#232730] font-num">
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
