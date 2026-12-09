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

  const marginLeftClass = mounted && isCollapsed ? 'ml-0 md:ml-20' : 'ml-0 md:ml-64';

  return (
    <div className="relative flex min-h-screen overflow-x-clip bg-[#08090b] text-[#f2f1ec]">
      {/* Tactile ambient backdrop layers: subtle instrument dot-grid, overhead sheen, and micro-grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-instrument-grid opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 35% at 50% -5%, rgba(46,168,156,0.13), transparent 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-film-grain"
      />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#191c21] focus:border focus:border-[#2ea89c] focus:text-[#f2f1ec] focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      <Sidebar />

      <div
        className={`relative z-10 flex-1 flex flex-col min-w-0 ${marginLeftClass} transition-[margin] duration-200 ease-out motion-reduce:transition-none`}
      >
        {/* Mobile Sticky Header */}
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between gap-2 px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] bg-[#0c0e12]/95 border-b border-[#232730]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={openMobile}
              aria-label="Open navigation menu"
              aria-expanded={isMobileOpen}
              aria-controls="app-sidebar"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg text-[#a2a6b0] hover:text-[#f2f1ec] hover:bg-[#191c21] transition-colors"
            >
              <Menu size={20} />
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 min-h-[44px] pr-2 text-[#f2f1ec] hover:text-[#34b89a] transition-colors min-w-0"
            >
              <span className="w-7 h-7 rounded-md bg-[#191c21] text-[#34b89a] border border-[#323640] flex items-center justify-center font-num font-semibold text-xs shrink-0">
                FC
              </span>
              <span className="font-semibold text-sm tracking-tight truncate">FinCurate</span>
            </Link>
          </div>

          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg border border-[#23262d] bg-[#121417] text-xs font-medium text-[#f2f1ec] hover:border-[#323640] transition-colors shrink-0"
          >
            <TrendingUp size={14} className="text-[#2ea89c]" />
            <span>Compare</span>
            {mounted && shortlistCount > 0 && (
              <span className="bg-[#2ea89c] text-[#0c0d0f] text-[11px] font-num font-semibold px-1.5 py-0.5 rounded leading-none">
                {shortlistCount}
              </span>
            )}
          </Link>
        </header>

        <main
          id="main-content"
          className="flex-1 px-3 py-5 sm:px-6 sm:py-6 md:px-8 md:py-7 pb-[max(4rem,env(safe-area-inset-bottom))] relative min-w-0"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
