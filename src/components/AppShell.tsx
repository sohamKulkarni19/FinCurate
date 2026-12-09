'use client';

import React from 'react';
import Link from 'next/link';
import { Menu, TrendingUp } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import { useSidebarStore } from '@/store/useSidebarStore';
import { useShortlistStore } from '@/store/useShortlistStore';
import { useIsMounted } from '@/hooks/useIsMounted';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const isCollapsed = useSidebarStore((state) => state.isCollapsed);
  const isMobileOpen = useSidebarStore((state) => state.isMobileOpen);
  const openMobile = useSidebarStore((state) => state.openMobile);
  const shortlistCount = useShortlistStore((state) => state.shortlist.length);
  const mounted = useIsMounted();

  // Only offset main content from md: upward; mobile uses slide-over drawer
  const marginLeftClass = mounted && isCollapsed ? 'ml-0 md:ml-20' : 'ml-0 md:ml-64';

  return (
    <div className="flex min-h-screen overflow-x-clip">
      <Sidebar />
      <div className={`flex-1 flex flex-col min-w-0 ${marginLeftClass} transition-[margin] duration-300 ease-in-out motion-reduce:transition-none`}>
        {/* Mobile Sticky Header */}
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between gap-2 px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] bg-zinc-950/90 backdrop-blur-xl border-b border-zinc-800/80">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={openMobile}
              aria-label="Open navigation menu"
              aria-expanded={isMobileOpen}
              aria-controls="app-sidebar"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-zinc-300 hover:text-white hover:bg-zinc-800/70 active:bg-zinc-800 transition-colors"
            >
              <Menu size={20} />
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-2 min-h-[44px] pr-2 text-white hover:text-teal-400 transition-colors min-w-0"
            >
              <span className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 border border-teal-500/40 flex items-center justify-center font-bold text-sm shrink-0">
                F
              </span>
              <span className="font-bold text-sm tracking-wide truncate">FinCurate 2.0</span>
            </Link>
          </div>

          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl border border-zinc-800 bg-zinc-900/80 text-xs font-medium text-zinc-200 hover:border-teal-500/50 hover:text-teal-300 transition-colors shrink-0"
          >
            <TrendingUp size={15} className="text-teal-400" />
            <span>Compare</span>
            {mounted && shortlistCount > 0 && (
              <span className="bg-teal-500 text-zinc-950 text-[11px] font-bold px-1.5 py-0.5 rounded-full leading-none tabular-nums">
                {shortlistCount}
              </span>
            )}
          </Link>
        </header>

        <main className="flex-1 px-3 py-4 sm:p-6 md:p-8 pb-[max(4rem,env(safe-area-inset-bottom))] relative min-w-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-teal-900/20 via-zinc-950 to-zinc-950 -z-10 pointer-events-none" />
          {children}
        </main>
      </div>
    </div>
  );
}
