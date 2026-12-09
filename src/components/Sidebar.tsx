'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  TrendingUp,
  UserCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Trash2,
  X,
} from 'lucide-react';
import { useShortlistStore } from '@/store/useShortlistStore';
import { useSidebarStore } from '@/store/useSidebarStore';
import { useIsMounted } from '@/hooks/useIsMounted';

export default function Sidebar() {
  const pathname = usePathname();
  const shortlistCount = useShortlistStore((state) => state.shortlist.length);
  const clearShortlist = useShortlistStore((state) => state.clearShortlist);
  const { isCollapsed, isMobileOpen, toggleSidebar, closeMobile } = useSidebarStore();
  const mounted = useIsMounted();
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    closeMobile();
  }, [pathname, closeMobile]);

  useEffect(() => {
    if (!isMobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMobile();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, closeMobile]);

  useEffect(() => {
    if (!confirmClear) return;
    const timer = setTimeout(() => setConfirmClear(false), 3500);
    return () => clearTimeout(timer);
  }, [confirmClear]);

  const desktopCollapsed = mounted && isCollapsed;
  const sidebarWidthClass = desktopCollapsed ? 'w-72 max-w-[85vw] md:w-20' : 'w-72 max-w-[85vw] md:w-64';

  const navItems = [
    {
      name: 'Screener',
      href: '/',
      icon: LayoutDashboard,
      active: pathname === '/',
    },
    {
      name: 'Compare Funds',
      href: '/compare',
      icon: TrendingUp,
      active: pathname.startsWith('/compare'),
      badge: mounted && shortlistCount > 0 ? shortlistCount : undefined,
    },
    {
      name: 'Credits & Contact',
      href: '/credits',
      icon: UserCheck,
      active: pathname.startsWith('/credits') || pathname.startsWith('/contact'),
    },
  ];

  const handleClearShortlist = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    clearShortlist();
    setConfirmClear(false);
  };

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 md:hidden"
          onClick={closeMobile}
          aria-hidden="true"
        />
      )}

      <aside
        id="app-sidebar"
        aria-label="Primary navigation"
        className={`fixed left-0 top-0 h-dvh ${sidebarWidthClass} border-r border-[#232730] bg-[#0c0e12]/95 flex flex-col z-50 text-[#a2a6b0] transition-[width,transform] duration-200 ease-out motion-reduce:transition-none ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]`}
      >
        {/* Header / Brand & Toggle */}
        <div
          className={`px-4 py-3.5 flex items-center border-b border-[#23262d] ${
            desktopCollapsed ? 'justify-between md:flex-col md:justify-center md:gap-2.5' : 'justify-between'
          }`}
        >
          <Link
            href="/"
            onClick={closeMobile}
            className="flex items-center gap-2.5 cursor-pointer group min-w-0 min-h-[44px] md:min-h-0"
            title="FinCurate 2.0"
          >
            <span className="w-8 h-8 rounded-lg bg-[#1b1f27] text-[#34b89a] border border-[#343a47] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] flex items-center justify-center font-num font-semibold text-xs group-hover:border-[#2ea89c] transition-colors shrink-0">
              FC
            </span>
            <span
              className={`font-semibold text-[15px] tracking-tight text-[#f2f1ec] group-hover:text-[#34b89a] transition-colors truncate ${
                desktopCollapsed ? 'md:hidden' : ''
              }`}
            >
              FinCurate <span className="font-num text-xs text-[#8a8f9b] font-normal">2.0</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={closeMobile}
            aria-label="Close navigation menu"
            className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg text-[#8a8f9b] hover:text-[#f2f1ec] hover:bg-[#191c21] transition-colors"
          >
            <X size={18} />
          </button>

          <button
            onClick={toggleSidebar}
            className="hidden md:inline-flex items-center justify-center p-2 rounded-lg text-[#8a8f9b] hover:text-[#f2f1ec] hover:bg-[#191c21] border border-transparent hover:border-[#23262d] transition-colors cursor-pointer"
            title={desktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            type="button"
            aria-label={desktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {desktopCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          className={`flex-1 overflow-y-auto md:overflow-visible ${
            desktopCollapsed ? 'px-3 py-4 space-y-1.5 md:px-2 md:space-y-2' : 'px-3 py-4 space-y-1'
          }`}
        >
          <div
            className={`px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8a8f9b] ${
              desktopCollapsed ? 'md:hidden' : ''
            }`}
          >
            Workspace
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.active;

            return (
              <div key={item.href} className="relative group">
                <Link
                  href={item.href}
                  onClick={closeMobile}
                  className={`flex items-center min-h-[44px] md:min-h-[40px] ${
                    desktopCollapsed ? 'gap-3 px-3 py-2 md:gap-0 md:justify-center md:p-2.5' : 'gap-3 px-3 py-2'
                  } rounded-lg text-[13px] font-medium transition-colors border ${
                    isActive
                      ? 'anodized-active text-[#f2f1ec]'
                      : 'text-[#a2a6b0] hover:text-[#f2f1ec] hover:bg-[#13161b] border-transparent'
                  }`}
                  title={desktopCollapsed ? item.name : undefined}
                >
                  <div className="relative shrink-0 flex items-center justify-center">
                    <Icon
                      size={17}
                      className={isActive ? 'text-[#2ea89c]' : 'text-[#8a8f9b] group-hover:text-[#f2f1ec]'}
                    />
                    {desktopCollapsed && item.badge !== undefined && (
                      <span className="hidden md:flex absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#2ea89c] text-[#0c0d0f] font-num font-bold text-[10px] items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </div>

                  <span className={`truncate flex-1 ${desktopCollapsed ? 'md:hidden' : ''}`}>
                    {item.name}
                  </span>

                  {item.badge !== undefined && (
                    <span
                      className={`bg-[#121417] border border-[#323640] text-[#34b89a] text-[11px] font-num font-semibold px-2 py-0.5 rounded ml-auto ${
                        desktopCollapsed ? 'md:hidden' : ''
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>

                {item.name === 'Compare Funds' && mounted && shortlistCount > 0 && (
                  <div
                    className={`flex items-center justify-between px-3 pt-1 text-xs ${
                      desktopCollapsed ? 'md:hidden' : ''
                    }`}
                  >
                    <span className="text-[#8a8f9b] font-num">{shortlistCount} queued</span>
                    <button
                      type="button"
                      onClick={handleClearShortlist}
                      className="inline-flex items-center gap-1 min-h-[36px] px-2 -mr-2 rounded-md text-[#d96b78] hover:text-[#f2f1ec] hover:bg-[#191c21] transition-colors cursor-pointer"
                      title={confirmClear ? 'Tap again to clear all shortlisted funds' : 'Clear all shortlisted funds'}
                    >
                      <Trash2 size={12} />
                      <span>{confirmClear ? 'Confirm clear?' : 'Clear'}</span>
                    </button>
                  </div>
                )}

                {desktopCollapsed && (
                  <div className="hidden md:block absolute left-full ml-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-[#191c21] text-[#f2f1ec] text-xs font-medium rounded-md border border-[#323640] pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity whitespace-nowrap z-50">
                    {item.name}
                    {item.badge !== undefined && ` (${item.badge})`}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer Attribution */}
        <div className={`px-4 py-3.5 border-t border-[#23262d] ${desktopCollapsed ? 'md:text-center' : ''}`}>
          <div className={`text-xs text-[#8a8f9b] leading-snug ${desktopCollapsed ? 'md:hidden' : ''}`}>
            <p className="font-medium text-[#a2a6b0]">Market Feeds</p>
            <p className="mt-0.5">
              <Link href="/credits" className="text-[#34b89a] hover:underline">
                AMFI NAV &amp; Nifty 50 (^NSEI)
              </Link>
            </p>
          </div>
          {desktopCollapsed && (
            <Link
              href="/credits"
              className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-lg hover:bg-[#191c21] mx-auto"
              title="Data: AMFI & Nifty 50 (Credits)"
              aria-label="Data sources and credits"
            >
              <span className="w-2 h-2 rounded-full bg-[#2ea89c]" />
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}
