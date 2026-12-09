import { describe, it, expect } from 'vitest';
import {
  BASE_SIP_UNIT,
  computeRollingLumpsumRatios,
  computeRollingSipBase,
  computeCompareRollingSip,
  parseNavSeries,
  summarizeSeriesValues,
} from './rolling';
import { calculateXIRR, generateSipCashFlows, NavPoint } from './math';

function makeDailyNavs(days: number, annualGrowth = 0.12, startDateStr = '2020-01-01'): NavPoint[] {
  const start = new Date(startDateStr);
  const dailyFactor = Math.pow(1 + annualGrowth, 1 / 365.2425);
  const result: NavPoint[] = [];

  for (let d = 0; d < days; d++) {
    const dt = new Date(start);
    dt.setDate(start.getDate() + d);
    result.push({
      date: dt,
      nav: 100 * Math.pow(dailyFactor, d),
    });
  }

  return result;
}

describe('Rolling O(N) analytics helpers', () => {
  it('computes rolling lumpsum CAGR and unit wealth multiplier independent of amount', () => {
    const navs = makeDailyNavs(800, 0.15);
    const ratios = computeRollingLumpsumRatios(navs, 1);

    expect(ratios.length).toBeGreaterThan(5);
    for (const pt of ratios) {
      expect(pt.cagr).toBeCloseTo(15, 1);
      // 366 integer days vs 365.2425 yields ~1.15033x growth
      expect(250_000 * pt.multiplier).toBeCloseTo(250_000 * 1.15, -3);
      expect(250_000 * pt.multiplier).toBeCloseTo(2.5 * (100_000 * pt.multiplier), 6);
    }
  });

  it('computes scale-invariant rolling SIP XIRR matching direct SIP calculation at arbitrary amounts', () => {
    const navs = makeDailyNavs(800, 0.12);
    const baseSeries = computeRollingSipBase(navs, 1);
    expect(baseSeries.length).toBeGreaterThan(5);

    // Verify first window scales linearly for ₹25,000/mo vs BASE_SIP_UNIT (₹10,000/mo)
    const customAmount = 25_000;
    const scale = customAmount / BASE_SIP_UNIT;

    const firstEndMs = new Date(baseSeries[0].endDate).getTime();
    const monthlyNavs: NavPoint[] = [];
    let currentMonth = -1;
    for (const pt of navs) {
      if (pt.date.getTime() > firstEndMs) break;
      const m = pt.date.getMonth();
      if (m !== currentMonth) {
        monthlyNavs.push(pt);
        currentMonth = m;
      }
    }

    const directFlows = generateSipCashFlows(customAmount, monthlyNavs);
    const directXirr = calculateXIRR(directFlows) * 100;
    const directFinal = directFlows[directFlows.length - 1].amount;

    expect(baseSeries[0].xirr).toBeCloseTo(directXirr, 4);
    expect(baseSeries[0].baseFinalAmount * scale).toBeCloseTo(directFinal, 2);
  });

  it('computes multi-fund compare rolling SIP across overlapping windows', () => {
    const fundA = makeDailyNavs(900, 0.14, '2020-01-01');
    const fundB = makeDailyNavs(750, 0.08, '2020-06-01');

    const series = computeCompareRollingSip(
      [
        { name: 'Fund A', navs: fundA },
        { name: 'Fund B', navs: fundB },
      ],
      1
    );

    expect(series.length).toBeGreaterThan(3);
    for (const pt of series) {
      expect(typeof pt['Fund A']).toBe('number');
      expect(typeof pt['Fund B']).toBe('number');
      expect(pt['Fund A'] as number).toBeGreaterThan(pt['Fund B'] as number);
    }
  });

  it('parses valid NAV series and summarizes series stats accurately', () => {
    const parsed = parseNavSeries([
      { date: '2024-01-01', nav: 100 },
      { date: 'invalid-date', nav: 105 },
      { date: '2024-01-03', nav: -5 },
      { date: '2024-01-04', nav: 110 },
    ]);
    expect(parsed).toHaveLength(2);
    expect(summarizeSeriesValues([10, 20, 30])).toEqual({ avg: 20, max: 30, min: 10 });
    expect(summarizeSeriesValues([])).toEqual({ avg: 0, max: 0, min: 0 });
  });
});
