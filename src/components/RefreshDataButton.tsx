'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { refreshSchemeAction } from '@/app/actions/schemes';
import { useIsMounted } from '@/hooks/useIsMounted';

export default function RefreshDataButton({
  schemeCode,
  lastSyncedAt,
}: {
  schemeCode: number;
  lastSyncedAt: Date | null;
}) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const mounted = useIsMounted();

  const handleRefresh = async () => {
    if (loading) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      await refreshSchemeAction(schemeCode);
    } catch (error) {
      console.error('Failed to refresh data', error);
      setErrorMsg('Refresh failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-start sm:items-end gap-1">
      <button
        type="button"
        onClick={handleRefresh}
        disabled={loading}
        aria-busy={loading}
        className="inline-flex items-center justify-center gap-2 min-h-[44px] bg-[#121417] border border-[#23262d] text-[#f2f1ec] hover:border-[#2ea89c] px-4 py-2 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
      >
        <RefreshCw size={14} className={`text-[#2ea89c] ${loading ? 'animate-spin' : ''}`} />
        <span>{loading ? 'Refreshing...' : 'Refresh NAV'}</span>
      </button>
      {mounted && lastSyncedAt && (
        <span className="text-[11px] text-[#8a8f9b] font-num">
          Synced {format(lastSyncedAt, 'dd MMM yyyy, h:mm a')}
        </span>
      )}
      {errorMsg && (
        <span role="alert" className="text-xs text-[#d96b78] flex items-center gap-1">
          <AlertCircle size={13} className="shrink-0" />
          <span>{errorMsg}</span>
        </span>
      )}
    </div>
  );
}
