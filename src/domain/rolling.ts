import { calculateCAGR, calculateXIRR, generateSipCashFlows, NavPoint } from './math';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const DAYS_PER_YEAR = 365.2425;
const STEP_OBSERVATIONS = 30;
export const BASE_SIP_UNIT = 10_000;

export type RollingLumpsumRatio = {
  endDate: string;
  cagr: number;
  multiplier: number;
};

export type RollingSipBasePoint = {
  endDate: string;
  xirr: number;
  baseFinalAmount: number;
};

export type SeriesSummary = {
  avg: number;
  max: number;
  min: number;
};

/** Parse ISO date strings into validated chronological NavPoints, dropping invalid/non-positive entries. */
export function parseNavSeries(navs: { date: string; nav: number }[]): NavPoint[] {
  return navs
    .map((n) => ({ date: new Date(n.date), nav: n.nav }))
    .filter((n) => !isNaN(n.date.getTime()) && Number.isFinite(n.nav) && n.nav > 0);
}

/** Compute average, maximum, and minimum over a numeric series in a single pass. */
export function summarizeSeriesValues(values: number[]): SeriesSummary {
  if (values.length === 0) return { avg: 0, max: 0, min: 0 };
  let sum = 0;
  let max = -Infinity;
  let min = Infinity;
  for (const v of values) {
    sum += v;
    if (v > max) max = v;
    if (v < min) min = v;
  }
  return { avg: sum / values.length, max, min };
}

/**
 * Compute rolling lumpsum CAGR and unit-wealth multipliers in O(N) using a monotonic two-pointer scan.
 * Lumpsum amount scaling is decoupled and applied afterward in O(K) without recomputing CAGR.
 */
export function computeRollingLumpsumRatios(
  parsedNavs: NavPoint[],
  durationYears: number
): RollingLumpsumRatio[] {
  if (parsedNavs.length === 0 || durationYears <= 0) return [];

  const durationDays = durationYears * DAYS_PER_YEAR;
  const results: RollingLumpsumRatio[] = [];
  let endIndex = 0;

  for (let i = 0; i < parsedNavs.length; i += STEP_OBSERVATIONS) {
    const startPt = parsedNavs[i];
    const targetEndMs = startPt.date.getTime() + durationDays * MS_PER_DAY;

    if (endIndex < i) endIndex = i;
    while (endIndex < parsedNavs.length && parsedNavs[endIndex].date.getTime() < targetEndMs) {
      endIndex++;
    }

    if (endIndex >= parsedNavs.length) {
      break;
    }

    const endPt = parsedNavs[endIndex];
    const cagr = calculateCAGR(startPt, endPt);

    if (cagr > -0.99 && cagr < 2.0 && startPt.nav > 0) {
      results.push({
        endDate: endPt.date.toISOString(),
        cagr: cagr * 100,
        multiplier: endPt.nav / startPt.nav,
      });
    }
  }

  return results;
}

/**
 * Compute rolling SIP XIRR using a fixed BASE_SIP_UNIT in O(N) using a monotonic two-pointer scan.
 * Because XIRR is scale-invariant for positive cash-flow multipliers, changing the user's SIP
 * amount scales `baseFinalAmount` linearly in O(K) with zero XIRR recalculation.
 */
export function computeRollingSipBase(
  parsedNavs: NavPoint[],
  durationYears: number
): RollingSipBasePoint[] {
  if (parsedNavs.length === 0 || durationYears <= 0) return [];

  const durationDays = durationYears * DAYS_PER_YEAR;
  const results: RollingSipBasePoint[] = [];
  let endIndex = 0;

  for (let i = 0; i < parsedNavs.length; i += STEP_OBSERVATIONS) {
    const startDate = parsedNavs[i].date;
    const targetEndMs = startDate.getTime() + durationDays * MS_PER_DAY;

    if (endIndex < i) endIndex = i;
    while (endIndex < parsedNavs.length && parsedNavs[endIndex].date.getTime() < targetEndMs) {
      endIndex++;
    }

    if (endIndex >= parsedNavs.length) {
      break;
    }

    const monthlyNavs: NavPoint[] = [];
    let currentMonth = -1;
    for (let k = i; k <= endIndex; k++) {
      const pt = parsedNavs[k];
      const month = pt.date.getMonth();
      if (month !== currentMonth) {
        monthlyNavs.push(pt);
        currentMonth = month;
      }
    }

    const flows = generateSipCashFlows(BASE_SIP_UNIT, monthlyNavs);
    const xirr = calculateXIRR(flows);

    if (xirr > -0.99 && xirr < 2.0 && flows.length > 0) {
      results.push({
        endDate: parsedNavs[endIndex].date.toISOString(),
        xirr: xirr * 100,
        baseFinalAmount: flows[flows.length - 1].amount,
      });
    }
  }

  return results;
}

/**
 * Compute multi-fund rolling SIP XIRR series across overlapping date windows using O(N) pointer scans per fund.
 */
export function computeCompareRollingSip(
  formattedFunds: { name: string; navs: NavPoint[] }[],
  durationYears: number
): Record<string, string | number>[] {
  if (formattedFunds.length === 0 || durationYears <= 0) return [];

  const durationDays = durationYears * DAYS_PER_YEAR;
  const startDates = formattedFunds.map((f) =>
    f.navs.length > 0 ? f.navs[0].date.getTime() : 0
  );
  const commonStartMs = Math.max(...startDates);
  const firstWindowEndMs = commonStartMs + durationDays * MS_PER_DAY;

  const endDates = formattedFunds.map((f) =>
    f.navs.length > 0 ? f.navs[f.navs.length - 1].date.getTime() : 0
  );
  const commonEndMs = Math.min(...endDates);

  if (firstWindowEndMs > commonEndMs) return [];

  const evalDates: Date[] = [];
  const curr = new Date(firstWindowEndMs);
  while (curr.getTime() <= commonEndMs) {
    evalDates.push(new Date(curr));
    curr.setDate(curr.getDate() + STEP_OBSERVATIONS);
  }

  // Track monotonic [startPtr, endPtr] per fund across ascending evalDates
  const fundCursors = formattedFunds.map(() => ({ startPtr: 0, endPtr: 0 }));
  const results: Record<string, string | number>[] = [];

  for (const evalDate of evalDates) {
    const evalMs = evalDate.getTime();
    const windowStartMs = evalMs - durationDays * MS_PER_DAY;
    const point: Record<string, string | number> = { date: evalDate.toISOString() };

    for (let fIdx = 0; fIdx < formattedFunds.length; fIdx++) {
      const f = formattedFunds[fIdx];
      const navs = f.navs;
      const cursor = fundCursors[fIdx];

      while (cursor.startPtr < navs.length && navs[cursor.startPtr].date.getTime() < windowStartMs) {
        cursor.startPtr++;
      }
      if (cursor.endPtr < cursor.startPtr) cursor.endPtr = cursor.startPtr;
      while (cursor.endPtr < navs.length && navs[cursor.endPtr].date.getTime() <= evalMs) {
        cursor.endPtr++;
      }

      if (cursor.endPtr - cursor.startPtr < 2) continue;

      const monthlyNavs: NavPoint[] = [];
      let currentMonth = -1;
      for (let k = cursor.startPtr; k < cursor.endPtr; k++) {
        const pt = navs[k];
        const month = pt.date.getMonth();
        if (month !== currentMonth) {
          monthlyNavs.push(pt);
          currentMonth = month;
        }
      }

      const flows = generateSipCashFlows(BASE_SIP_UNIT, monthlyNavs);
      const xirr = calculateXIRR(flows);

      if (xirr > -0.99 && xirr < 2.0) {
        point[f.name] = xirr * 100;
      }
    }

    if (Object.keys(point).length > 1) {
      results.push(point);
    }
  }

  return results;
}
