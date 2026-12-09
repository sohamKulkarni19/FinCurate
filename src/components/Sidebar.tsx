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

  // Close mobile drawer when navigating to another route
  useEffect(() => {
    closeMobile();
  }, [pathname, closeMobile]);

  // Close mobile drawer on Escape key
  useEffect(() => {
    if (!isMobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMobile();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, closeMobile]);

  // Auto-reset 2-step shortlist clear confirmation
  useEffect(() => {
    if (!confirmClear) return;
    const timer = setTimeout(() => setConfirmClear(false), 3500);
    return () => clearTimeout(timer);
  }, [confirmClear]);

  const desktopCollapsed = mounted && isCollapsed;
  const sidebarWidthClass = desktopCollapsed ? 'w-72 max-w-[85vw] md:w-20' : 'w-72 max-w-[85vw] md:w-64';

  const navItems = [
    {
      name: 'Dashboard',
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
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs md:hidden"
          onClick={closeMobile}
          aria-hidden="true"
        />
      )}

      <aside
        id="app-sidebar"
        aria-label="Primary navigation"
        className={`fixed left-0 top-0 h-dvh ${sidebarWidthClass} border-r border-zinc-800/90 bg-zinc-950/95 backdrop-blur-2xl flex flex-col z-50 text-zinc-300 transition-[width,transform] duration-300 ease-out motion-reduce:transition-none shadow-2xl ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]`}
      >
        {/* Header / Brand & Toggle */}
        <div
          className={`p-4 flex items-center border-b border-zinc-800/60 ${
            desktopCollapsed ? 'justify-between md:flex-col md:justify-center md:gap-3' : 'justify-between'
          }`}
        >
          <Link
            href="/"
            onClick={closeMobile}
            className="flex items-center space-x-3 cursor-pointer group min-w-0 min-h-[44px] md:min-h-0"
            title="FinCurate 2.0"
          >
            <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-400 border border-teal-500/40 flex items-center justify-center font-bold text-lg group-hover:bg-teal-500/30 transition-all shadow-sm shrink-0">
              F
            </div>
            <span
              className={`font-bold text-base tracking-wide text-white group-hover:text-teal-400 transition-colors truncate ${
                desktopCollapsed ? 'md:hidden' : ''
              }`}
            >
              FinCurate 2.0
            </span>
          </Link>

          {/* Mobile Drawer Close Button */}
          <button
            type="button"
            onClick={closeMobile}
            aria-label="Close navigation menu"
            className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition-colors"
          >
            <X size={20} />
          </button>

          {/* Desktop Collapse / Expand Toggle Button */}
          <button
            onClick={toggleSidebar}
            className="hidden md:inline-flex items-center justify-center p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/60 border border-transparent hover:border-zinc-700/60 transition-colors"
            title={desktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            type="button"
            aria-label={desktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {desktopCollapsed ? (
              <PanelLeftOpen size={18} className="text-zinc-400 hover:text-teal-400 transition-colors" />
            ) : (
              <PanelLeftClose size={18} className="text-zinc-400 hover:text-teal-400 transition-colors" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className={`flex-1 overflow-y-auto md:overflow-visible ${desktopCollapsed ? 'px-3 py-4 space-y-1.5 md:px-2 md:space-y-3' : 'px-3 py-4 space-y-1.5'}`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.active;

            return (
              <div key={item.href} className="relative group">
                <Link
                  href={item.href}
                  onClick={closeMobile}
                  className={`flex items-center min-h-[44px] ${
                    desktopCollapsed ? 'space-x-3 px-3 py-2.5 md:space-x-0 md:justify-center md:p-3' : 'space-x-3 px-3 py-2.5'
                  } rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30 shadow-sm'
                      : 'text-zinc-300 hover:text-white hover:bg-zinc-800/50 border border-transparent'
                  }`}
                  title={desktopCollapsed ? item.name : undefined}
                >
                  <div className="relative shrink-0 flex items-center justify-center">
                    <Icon size={19} className={isActive ? 'text-teal-400' : 'text-zinc-400 group-hover:text-zinc-200'} />
                    {/* Collapsed Badge Dot (desktop only) */}
                    {desktopCollapsed && item.badge !== undefined && (
                      <span className="hidden md:flex absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-teal-500 text-zinc-950 font-bold text-[10px] items-center justify-center shadow-sm tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </div>

                  <span className={`truncate flex-1 ${desktopCollapsed ? 'md:hidden' : ''}`}>{item.name}</span>

                  {/* Expanded Badge */}
                  {item.badge !== undefined && (
                    <span
                      className={`bg-teal-500 text-zinc-950 text-xs font-bold px-2 py-0.5 rounded-full shadow-sm ml-auto tabular-nums ${
                        desktopCollapsed ? 'md:hidden' : ''
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>

                {/* Clear shortlist helper when expanded under Compare Funds */}
                {item.name === 'Compare Funds' && mounted && shortlistCount > 0 && (
                  <div
                    className={`flex items-center justify-between px-3 pt-1 text-xs ${
                      desktopCollapsed ? 'md:hidden' : ''
                    }`}
                  >
                    <span className="text-zinc-400">{shortlistCount} shortlisted</span>
                    <button
                      type="button"
                      onClick={handleClearShortlist}
                      className="inline-flex items-center space-x-1 min-h-[36px] px-2 -mr-2 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title={confirmClear ? 'Tap again to clear all shortlisted funds' : 'Clear all shortlisted funds'}
                    >
                      <Trash2 size={12} />
                      <span>{confirmClear ? 'Confirm clear?' : 'Clear'}</span>
                    </button>
                  </div>
                )}

                {/* Tooltip on hover/focus when desktop-collapsed */}
                {desktopCollapsed && (
                  <div className="hidden md:block absolute left-full ml-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-zinc-900 text-white text-xs font-medium rounded-lg shadow-xl border border-zinc-700/80 pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity whitespace-nowrap z-50">
                    {item.name}
                    {item.badge !== undefined && ` (${item.badge})`}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer Info */}
        <div className={`p-3.5 border-t border-zinc-800/60 ${desktopCollapsed ? 'md:text-center' : ''}`}>
          <div className={`text-xs text-zinc-400 leading-tight ${desktopCollapsed ? 'md:hidden' : ''}`}>
            <p className="font-medium text-zinc-200">FinCurate 2.0</p>
            <p className="mt-1 text-zinc-400">
              Data:{' '}
              <Link href="/credits" className="text-teal-400 hover:underline">
                AMFI &amp; Nifty 50
              </Link>
            </p>
          </div>
          {desktopCollapsed && (
            <Link
              href="/credits"
              className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-lg hover:bg-zinc-800/60 mx-auto"
              title="Data: AMFI & Nifty 50 (Credits)"
              aria-label="Data sources and credits"
            >
              <span className="w-2 h-2 rounded-full bg-teal-400" />
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}
