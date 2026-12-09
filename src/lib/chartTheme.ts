import type { CSSProperties } from 'react';

/** Shared CSS variable references backed by globals.css Zinc/Teal/Rose tokens. */
export const CHART_TOKENS = {
  surface: 'var(--chart-surface)',
  border: 'var(--chart-border)',
  grid: 'var(--chart-grid)',
  axis: 'var(--chart-axis)',
  positive: 'var(--chart-positive)',
  negative: 'var(--chart-negative)',
  secondary: 'var(--chart-secondary)',
} as const;

export const COMPARE_SERIES_COLORS = [
  'var(--chart-series-1)',
  'var(--chart-series-2)',
  'var(--chart-series-3)',
  'var(--chart-series-4)',
  'var(--chart-series-5)',
  'var(--chart-series-6)',
] as const;

export const CHART_TOOLTIP_CONTENT_STYLE: CSSProperties = {
  backgroundColor: CHART_TOKENS.surface,
  borderColor: CHART_TOKENS.border,
  borderRadius: '12px',
};

export const CHART_TOOLTIP_LABEL_STYLE: CSSProperties = {
  color: CHART_TOKENS.axis,
  marginBottom: '8px',
};
