'use client';

import { useShortlistStore } from '@/store/useShortlistStore';
import { useIsMounted } from '@/hooks/useIsMounted';
import { Bookmark, BookmarkCheck } from 'lucide-react';

type Props = {
  schemeCode: number;
  name: string;
  compact?: boolean;
};

export default function ShortlistButton({ schemeCode, name, compact = false }: Props) {
  const mounted = useIsMounted();

  const isShortlisted = useShortlistStore((state) => state.isShortlisted(schemeCode));
  const addFund = useShortlistStore((state) => state.addFund);
  const removeFund = useShortlistStore((state) => state.removeFund);

  const sizeClass = compact
    ? 'min-w-[44px] min-h-[44px] md:min-w-[36px] md:min-h-[36px] [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:min-h-[44px]'
    : 'min-w-[44px] min-h-[44px]';

  if (!mounted) {
    return <div className={`${sizeClass} shrink-0`} aria-hidden="true" />;
  }

  const toggle = () => {
    if (isShortlisted) {
      removeFund(schemeCode);
    } else {
      addFund({ schemeCode, name });
    }
  };

  const label = isShortlisted
    ? `Remove ${name} from compare shortlist`
    : `Add ${name} to compare shortlist`;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={isShortlisted}
      aria-label={label}
      className={`inline-flex items-center justify-center ${sizeClass} rounded-xl border transition-colors shrink-0 cursor-pointer ${
        isShortlisted
          ? 'bg-teal-500/20 border-teal-500/40 text-teal-300 hover:bg-teal-500/30'
          : 'bg-zinc-900/80 border-zinc-700/70 text-zinc-400 hover:text-white hover:bg-zinc-800 hover:border-zinc-600'
      }`}
      title={isShortlisted ? 'Remove from Shortlist' : 'Add to Shortlist'}
    >
      {isShortlisted ? <BookmarkCheck size={compact ? 17 : 20} /> : <Bookmark size={compact ? 17 : 20} />}
    </button>
  );
}
