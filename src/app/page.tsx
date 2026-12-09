import { Suspense } from "react";
import FundTable from "@/components/FundTable";

export default function Home() {
  return (
    <div className="w-full max-w-[1520px] mx-auto pt-1 sm:pt-4 md:pt-6 px-0 sm:px-2 md:px-4 pb-12">
      <header className="mb-6 md:mb-8 text-center">
        <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white mb-2 sm:mb-3 text-balance">
          Discover <span className="text-teal-400">Better</span> Returns.
        </h1>
        <p className="text-sm md:text-base text-zinc-400 max-w-2xl mx-auto text-pretty">
          Filter and analyze Indian mutual funds with rolling returns and risk-adjusted metrics like Sharpe, Sortino, Beta, Alpha, and Capture Ratios.
        </p>
        <p className="text-xs text-zinc-400 mt-2">
          Benchmark: Nifty 50 · Risk-free rate: 6% · Informational only, not investment advice
        </p>
      </header>

      <Suspense
        fallback={
          <div className="flex justify-center items-center py-20 text-zinc-400">
            <div className="w-5 h-5 rounded-full border-2 border-t-teal-500 border-zinc-700 animate-spin mr-3" />
            Loading funds...
          </div>
        }
      >
        <FundTable />
      </Suspense>
    </div>
  );
}
