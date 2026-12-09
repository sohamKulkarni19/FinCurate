'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, Check, Copy, ExternalLink, ArrowLeft, Database, BarChart3, ShieldCheck, Layers } from 'lucide-react';

export default function CreditsPage() {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const email = 'soham.kulkarni.1905@gmail.com';

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    } finally {
      setTimeout(() => setCopyState('idle'), 2500);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto pb-16">
      <header className="pb-5 mb-6 border-b border-[#23262d] flex items-center gap-4">
        <Link
          href="/"
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] bg-[#121417] border border-[#23262d] rounded-lg text-[#a2a6b0] hover:text-[#f2f1ec] hover:border-[#323640] transition-colors shrink-0"
          title="Back to Screener"
          aria-label="Back to Screener"
        >
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#f2f1ec]">
            Credits &amp; Contact
          </h1>
          <p className="text-sm text-[#a2a6b0] mt-1">
            Creator attribution, data sources, and methodology overview.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        {/* Creator Profile Card */}
        <div className="md:col-span-2 bg-[#121417] border border-[#23262d] p-5 sm:p-7 rounded-xl">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-11 h-11 rounded-lg bg-[#191c21] border border-[#323640] text-[#34b89a] font-num font-semibold text-base flex items-center justify-center shrink-0">
              SK
            </div>
            <div>
              <h2 className="text-xl font-semibold text-[#f2f1ec]">Soham Kulkarni</h2>
              <p className="text-xs text-[#34b89a] font-medium tracking-wider uppercase mt-0.5">
                Creator &amp; Lead Developer
              </p>
            </div>
          </div>

          <p className="text-sm text-[#a2a6b0] leading-relaxed mb-6">
            FinCurate 2.0 is built to surface transparent, signup-free analytics for Indian mutual fund schemes, pairing rolling SIP/Lumpsum XIRR calculations with risk-adjusted metrics like Sortino, Beta, Alpha, and Nifty 50 capture ratios.
          </p>

          <div className="p-4 bg-[#0f1114] border border-[#23262d] rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 rounded-md bg-[#121417] border border-[#23262d] text-[#a2a6b0] shrink-0">
                <Mail size={16} />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-medium text-[#8a8f9b] uppercase tracking-wider block">
                  Email
                </span>
                <a
                  href={`mailto:${email}`}
                  className="text-sm font-medium font-num text-[#f2f1ec] hover:text-[#34b89a] transition-colors truncate block"
                >
                  {email}
                </a>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <button
                type="button"
                onClick={copyEmail}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-lg border border-[#23262d] bg-[#121417] text-[#f2f1ec] hover:border-[#323640] text-xs font-medium transition-colors cursor-pointer"
                title="Copy email to clipboard"
              >
                {copyState === 'copied' ? <Check size={14} className="text-[#34b89a]" /> : <Copy size={14} />}
                <span>{copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : 'Copy'}</span>
              </button>
              <a
                href={`mailto:${email}`}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#2ea89c] text-[#0c0d0f] hover:bg-[#34b89a] text-xs font-semibold transition-colors"
              >
                <span>Write Mail</span>
                <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </div>

        {/* Project Scope Card */}
        <div className="bg-[#121417] border border-[#23262d] p-5 sm:p-6 rounded-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#2ea89c] mb-4">
              <Layers size={16} />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#f2f1ec]">
                Coverage &amp; Math
              </h2>
            </div>
            <ul className="space-y-3 text-xs text-[#a2a6b0] leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="text-[#2ea89c] font-num">-</span>
                <span>
                  <strong className="text-[#f2f1ec] font-medium font-num">37,000+</strong> Indian mutual fund schemes indexed from AMFI.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#2ea89c] font-num">-</span>
                <span>
                  <strong className="text-[#f2f1ec] font-medium">Rolling XIRR &amp; CAGR</strong> evaluated across 30-day step windows.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#2ea89c] font-num">-</span>
                <span>
                  <strong className="text-[#f2f1ec] font-medium font-num">6.00% p.a.</strong> risk-free baseline for Sharpe &amp; Sortino ratios.
                </span>
              </li>
            </ul>
          </div>

          <div className="mt-6 pt-4 border-t border-[#23262d]">
            <span className="text-[11px] text-[#8a8f9b] font-num">Version 2.0 · Active</span>
          </div>
        </div>
      </div>

      {/* Data Sources */}
      <section className="bg-[#121417] border border-[#23262d] p-5 sm:p-7 rounded-xl">
        <h2 className="text-base sm:text-lg font-semibold text-[#f2f1ec] mb-5 flex items-center gap-2">
          <Database size={17} className="text-[#2ea89c]" />
          <span>Data Sources &amp; Stack</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-4 bg-[#0f1114] border border-[#23262d] rounded-lg">
            <h3 className="flex items-center gap-2 mb-2 text-[#34b89a] font-medium text-sm">
              <BarChart3 size={15} />
              <span>NAV &amp; Scheme Master</span>
            </h3>
            <p className="text-xs text-[#a2a6b0] leading-relaxed">
              Historical NAV feeds sourced from <strong className="text-[#f2f1ec] font-medium">api.mfapi.in</strong> (AMFI daily publication feed).
            </p>
          </div>

          <div className="p-4 bg-[#0f1114] border border-[#23262d] rounded-lg">
            <h3 className="flex items-center gap-2 mb-2 text-[#34b89a] font-medium text-sm">
              <ShieldCheck size={15} />
              <span>Benchmark Index</span>
            </h3>
            <p className="text-xs text-[#a2a6b0] leading-relaxed">
              Nifty 50 (<strong className="text-[#f2f1ec] font-num">^NSEI</strong>) quotes synchronized via Yahoo Finance for Beta, Alpha, and Capture ratios.
            </p>
          </div>

          <div className="p-4 bg-[#0f1114] border border-[#23262d] rounded-lg">
            <h3 className="flex items-center gap-2 mb-2 text-[#34b89a] font-medium text-sm">
              <Layers size={15} />
              <span>Core Architecture</span>
            </h3>
            <p className="text-xs text-[#a2a6b0] leading-relaxed">
              Next.js 16, React 19, Prisma ORM 7, PostgreSQL, Tailwind CSS, and Recharts.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
