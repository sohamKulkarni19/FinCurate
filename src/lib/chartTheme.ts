import type { CSSProperties } from 'react';

/** Shared CSS variable references backed by globals.css Matte Dark Graphite tokens. */
export const CHART_TOKENS = {
  surface: 'var(--chart-surface)',
  border: 'var(--chart-border)',
  grid: 'var(--chart-grid)',
  axis: 'var(--chart-axis)',
  reference: 'var(--chart-reference)',
  positive: 'var(--chart-positive)',
  accent: 'var(--chart-accent)',
  negative: 'var(--chart-negative)',
  secondary: 'var(--chart-secondary)',
  textPrimary: 'var(--text-primary)',
  textSecondary: 'var(--text-secondary)',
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
  borderRadius: '8px',
};

export const CHART_TOOLTIP_LABEL_STYLE: CSSProperties = {
  color: CHART_TOKENS.axis,
  marginBottom: '6px',
};
