/** Type guard for finite numbers (guards against PostgreSQL float8 NaN). */
export function isValidNumber(val: unknown): val is number {
  return val != null && typeof val === 'number' && !isNaN(val) && isFinite(val);
}

/** Format a decimal ratio (e.g. 0.1425 -> 14.25%), returning '-' when missing. */
export function formatPct(val?: number | null, signed = false): string {
  if (!isValidNumber(val)) return '-';
  const pct = (val * 100).toFixed(2) + '%';
  return signed && val > 0 ? `+${pct}` : pct;
}

/** Format an already-percentage value (e.g. 14.25 -> 14.25%), returning '-' when missing. */
export function formatPctPoints(val?: number | null, decimals = 2): string {
  if (!isValidNumber(val)) return '-';
  return `${val.toFixed(decimals)}%`;
}

/** Format capture ratios (already stored in percentage points, e.g. 98.4%), returning '-' when missing. */
export function formatCapturePct(val?: number | null, decimals = 1): string {
  return formatPctPoints(val, decimals);
}

/** Format a scalar financial ratio to 2 decimal places, returning '-' when missing. */
export function formatNum(val?: number | null): string {
  if (!isValidNumber(val)) return '-';
  return val.toFixed(2);
}

/** Format an INR rupee value with Indian locale grouping. */
export function formatINR(val?: number | null, fractionDigits = 0): string {
  if (!isValidNumber(val)) return '-';
  return `₹${val.toLocaleString('en-IN', { maximumFractionDigits: fractionDigits })}`;
}

/** Return semantic color class for positive, negative, or missing return values. */
export function returnColorClass(val?: number | null): string {
  if (!isValidNumber(val)) return 'text-[#8a8f9b]';
  if (val > 0) return 'text-[#34b89a]';
  if (val < 0) return 'text-[#d96b78]';
  return 'text-[#a2a6b0]';
}

/** Extract Indian mutual fund plan (Direct/Regular) and option (Growth/IDCW) tags from scheme name. */
export function parseSchemeMeta(name: string): {
  plan?: 'Direct' | 'Regular';
  option?: 'Growth' | 'IDCW';
} {
  const plan = /\bdirect\b/i.test(name)
    ? 'Direct'
    : /\bregular\b/i.test(name)
      ? 'Regular'
      : undefined;
  const option = /\bgrowth\b/i.test(name)
    ? 'Growth'
    : /\bidcw\b|\bdividend\b/i.test(name)
      ? 'IDCW'
      : undefined;
  return { plan, option };
}
