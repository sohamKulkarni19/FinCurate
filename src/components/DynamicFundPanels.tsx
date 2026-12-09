'use client';

import dynamic from 'next/dynamic';

function ChartPanelSkeleton({ heightClass = 'h-[320px] sm:h-[400px]' }: { heightClass?: string }) {
  return (
    <div className="space-y-4 animate-pulse" aria-hidden="true">
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div className="h-5 bg-[#191c21] rounded w-40" />
        <div className="h-9 bg-[#0f1114] border border-[#23262d] rounded-lg w-full sm:w-64" />
      </div>
      <div className={`${heightClass} bg-[#0f1114] border border-[#23262d] rounded-lg w-full`} />
    </div>
  );
}

export const DynamicFundChart = dynamic(() => import('@/components/FundChart'), {
  ssr: false,
  loading: () => <ChartPanelSkeleton heightClass="h-[280px] sm:h-[400px]" />,
});

export const DynamicRollingSipAnalysis = dynamic(
  () => import('@/components/RollingSipAnalysis'),
  {
    ssr: false,
    loading: () => <ChartPanelSkeleton heightClass="h-[340px] sm:h-[380px]" />,
  }
);

export const DynamicRollingLumpsumAnalysis = dynamic(
  () => import('@/components/RollingLumpsumAnalysis'),
  {
    ssr: false,
    loading: () => <ChartPanelSkeleton heightClass="h-[340px] sm:h-[380px]" />,
  }
);
