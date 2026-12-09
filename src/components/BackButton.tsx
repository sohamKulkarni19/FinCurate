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
      className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] bg-zinc-900 border border-zinc-800 rounded-full text-zinc-300 hover:text-white hover:border-zinc-700 transition-colors shadow-sm shrink-0 cursor-pointer"
      title="Go back to previous page"
      aria-label="Go back to previous page"
      type="button"
    >
      <ArrowLeft size={20} />
    </button>
  );
}
