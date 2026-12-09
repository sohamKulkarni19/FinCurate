'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

export default function BackButton({ fallback = '/' }: { fallback?: string }) {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallback);
    }
  };

  return (
    <button
      onClick={handleBack}
      className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] bg-[#121417] border border-[#23262d] rounded-lg text-[#a2a6b0] hover:text-[#f2f1ec] hover:border-[#323640] transition-colors shrink-0 cursor-pointer"
      title="Go back to previous page"
      aria-label="Go back to previous page"
      type="button"
    >
      <ArrowLeft size={18} />
    </button>
  );
}
