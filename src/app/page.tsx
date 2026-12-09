import { Suspense } from "react";
import FundTable from "@/components/FundTable";

export default function Home() {
  return (
    <div className="w-full max-w-[1520px] mx-auto pb-12">
      <header className="pb-5 mb-6 border-b border-[#232730] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#f2f1ec]">
            Indian Mutual Fund{' '}
            <span className="text-[#34b89a]">Screener</span>
          </h1>
          <p className="text-sm text-[#a2a6b0] mt-1.5 text-pretty">
            Screen trailing returns, risk-adjusted ratios, and Nifty 50 market capture across AMFI schemes with zero signup.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#a2a6b0] shrink-0">
          <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#13161b] border border-[#232730] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] font-num text-[#f2f1ec]">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-[#34b89a] opacity-60" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#34b89a]" />
            </span>
            37,000+ AMFI Schemes
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#13161b] border border-[#232730] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] font-num">
            Benchmark: Nifty 50
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#13161b] border border-[#232730] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] font-num">
            RF: 6.00% p.a.
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#13161b] border border-[#232730] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] text-[#8a8f9b]">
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
