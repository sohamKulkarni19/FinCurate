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
    ? 'min-w-[44px] min-h-[44px] md:min-w-[34px] md:min-h-[34px] [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:min-h-[44px]'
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
      className={`inline-flex items-center justify-center ${sizeClass} rounded-lg border transition-colors shrink-0 cursor-pointer ${
        isShortlisted
          ? 'bg-[#2ea89c]/15 border-[#2ea89c]/60 text-[#34b89a] hover:bg-[#2ea89c]/25'
          : 'bg-[#0f1114] border-[#23262d] text-[#8a8f9b] hover:text-[#f2f1ec] hover:border-[#323640]'
      }`}
      title={isShortlisted ? 'Remove from Shortlist' : 'Add to Shortlist'}
    >
      {isShortlisted ? <BookmarkCheck size={compact ? 16 : 18} /> : <Bookmark size={compact ? 16 : 18} />}
    </button>
  );
}
