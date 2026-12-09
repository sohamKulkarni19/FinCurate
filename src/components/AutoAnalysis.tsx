import React from 'react';
import { BarChart3 } from 'lucide-react';
import { formatCapturePct, formatNum, formatPct, isValidNumber } from '@/lib/formatters';

type FundStats = {
  name: string;
  return1Y?: number | null;
  return3Y?: number | null;
  return5Y?: number | null;
  sharpeRatio?: number | null;
  sortinoRatio?: number | null;
  beta?: number | null;
  alpha?: number | null;
  upsideCapture?: number | null;
  downsideCapture?: number | null;
  informationRatio?: number | null;
};

type Props = {
  funds: FundStats[];
};

type BulletSegment = {
  text: string;
  strong?: boolean;
};

export default function AutoAnalysis({ funds }: Props) {
  if (funds.length < 2) return null;

  const validReturns = funds.filter((f) => isValidNumber(f.return3Y));
  validReturns.sort((a, b) => (b.return3Y || 0) - (a.return3Y || 0));

  const validSharpe = funds.filter((f) => isValidNumber(f.sharpeRatio));
  validSharpe.sort((a, b) => (b.sharpeRatio || 0) - (a.sharpeRatio || 0));

  const validBeta = funds.filter((f) => isValidNumber(f.beta));
  validBeta.sort((a, b) => (a.beta || 0) - (b.beta || 0));

  const bullets: BulletSegment[][] = [];

  if (validReturns.length > 1) {
    bullets.push([
      { text: validReturns[0].name, strong: true },
      {
        text: ` recorded the highest 3-year annualized return (${formatPct(validReturns[0].return3Y)}) among the compared funds.`,
      },
    ]);
  }

  if (validSharpe.length > 1) {
    if (validSharpe[0].name === validReturns[0]?.name) {
      bullets.push([
        {
          text: `It also recorded the highest Sharpe Ratio (${formatNum(validSharpe[0].sharpeRatio)}), reflecting stronger return per unit of total volatility.`,
        },
      ]);
    } else {
      bullets.push([
        { text: validSharpe[0].name, strong: true },
        {
          text: ` recorded a higher Sharpe Ratio (${formatNum(validSharpe[0].sharpeRatio)}), indicating higher return per unit of total volatility.`,
        },
      ]);
    }
  }

  const validAlpha = funds.filter((f) => isValidNumber(f.alpha));
  validAlpha.sort((a, b) => (b.alpha || 0) - (a.alpha || 0));
  if (validAlpha.length > 1 && (validAlpha[0].alpha || 0) > 0) {
    bullets.push([
      { text: validAlpha[0].name, strong: true },
      {
        text: ` generated the highest excess Alpha (${formatPct(validAlpha[0].alpha)}) relative to the Nifty 50 benchmark.`,
      },
    ]);
  }

  if (validBeta.length > 1) {
    if ((validBeta[0].beta ?? 1) < 1) {
      bullets.push([
        { text: validBeta[0].name, strong: true },
        {
          text: ` showed the lowest market sensitivity (Beta: ${formatNum(validBeta[0].beta)}), fluctuating less than the benchmark.`,
        },
      ]);
    } else {
      const highestBeta = validBeta[validBeta.length - 1];
      bullets.push([
        {
          text: 'All compared funds showed Beta >= 1.0, with ',
        },
        { text: highestBeta.name, strong: true },
        {
          text: ` showing the highest sensitivity to benchmark moves (Beta: ${formatNum(highestBeta.beta)}).`,
        },
      ]);
    }
  }

  const validSortino = funds.filter((f) => isValidNumber(f.sortinoRatio));
  validSortino.sort((a, b) => (b.sortinoRatio || 0) - (a.sortinoRatio || 0));
  if (validSortino.length > 1) {
    bullets.push([
      { text: validSortino[0].name, strong: true },
      {
        text: ` had the highest Sortino Ratio (${formatNum(validSortino[0].sortinoRatio)}), measuring excess return relative to downside deviation.`,
      },
    ]);
  }

  const validUpCapture = funds.filter((f) => isValidNumber(f.upsideCapture));
  validUpCapture.sort((a, b) => (b.upsideCapture || 0) - (a.upsideCapture || 0));
  const validDownCapture = funds.filter((f) => isValidNumber(f.downsideCapture));
  validDownCapture.sort((a, b) => (a.downsideCapture || 0) - (b.downsideCapture || 0));

  if (validUpCapture.length > 1 && validDownCapture.length > 1) {
    bullets.push([
      { text: 'During benchmark rallies, ' },
      { text: validUpCapture[0].name, strong: true },
      {
        text: ` captured ${formatCapturePct(validUpCapture[0].upsideCapture)} of upside moves; during drawdowns, `,
      },
      { text: validDownCapture[0].name, strong: true },
      {
        text: ` had the lowest downside capture (${formatCapturePct(validDownCapture[0].downsideCapture)}).`,
      },
    ]);
  }

  if (bullets.length === 0) {
    return null;
  }

  return (
    <section className="bg-[#121417] border border-[#23262d] p-5 sm:p-6 rounded-xl mt-6 sm:mt-8">
      <h2 className="text-base sm:text-lg font-semibold text-[#f2f1ec] mb-4 flex items-center gap-2.5">
        <BarChart3 className="w-4 h-4 text-[#2ea89c] shrink-0" />
        <span>Metric Comparison Summary</span>
      </h2>
      <ul className="space-y-2.5">
        {bullets.map((segments, idx) => (
          <li key={idx} className="flex items-start text-[#a2a6b0] text-sm leading-relaxed">
            <span className="text-[#2ea89c] mr-2.5 mt-0.5 shrink-0 font-num" aria-hidden="true">
              -
            </span>
            <span>
              {segments.map((seg, sIdx) =>
                seg.strong ? (
                  <strong key={sIdx} className="text-[#f2f1ec] font-medium">
                    {seg.text}
                  </strong>
                ) : (
                  <React.Fragment key={sIdx}>{seg.text}</React.Fragment>
                )
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
