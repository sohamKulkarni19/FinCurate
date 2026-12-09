import { Suspense } from "react";
import FundTable from "@/components/FundTable";

export default function Home() {
  return (
    <div className="w-full max-w-[1520px] mx-auto pb-12">
      <header className="pb-5 mb-6 border-b border-[#23262d] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#f2f1ec]">
            Indian Mutual Fund Screener
          </h1>
          <p className="text-sm text-[#a2a6b0] mt-1.5 text-pretty">
            Screen trailing returns, risk-adjusted ratios, and Nifty 50 market capture across AMFI schemes with zero signup.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#a2a6b0] shrink-0">
          <span className="px-2.5 py-1 rounded-md bg-[#121417] border border-[#23262d] font-num">
            Benchmark: Nifty 50
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#121417] border border-[#23262d] font-num">
            RF: 6.00% p.a.
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#121417] border border-[#23262d] text-[#8a8f9b]">
            Informational only
          </span>
        </div>
      </header>

      <Suspense
        fallback={
          <div className="flex justify-center items-center py-20 text-[#a2a6b0] text-sm">
            <div className="w-4 h-4 rounded-full border-2 border-t-[#2ea89c] border-[#23262d] animate-spin mr-3" />
            Loading AMFI schemes...
          </div>
        }
      >
        <FundTable />
      </Suspense>
    </div>
  );
}
