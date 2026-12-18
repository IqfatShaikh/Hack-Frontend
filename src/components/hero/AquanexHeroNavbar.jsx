'use client';

import Link from 'next/link';
import { LogIn, Menu, Mic, X } from 'lucide-react';
import { useState } from 'react';
import { AquanexLogo } from '../brand/AquanexLogo.jsx';

const NAV_LINKS = [
  { label: 'Home', href: '#hero' },
  { label: 'About', href: '#infrastructure' },
  { label: 'Solutions', href: '#features' },
  { label: 'Technology', href: '#monitoring' },
  { label: 'Contact', href: '#contact' },
];

/**
 * Eye-catching frosted ice-sky navigation bar pairing crisp #0B2545 typography,
 * a translucent pill navigation track, and a direct unified Login CTA.
 */
export function AquanexHeroNavbar({ logoSrc = '' }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full max-w-full border-b border-[#B7C8E1]/80 bg-gradient-to-r from-[#F4F8FC]/95 via-white/95 to-[#E8F2FD]/95 text-[#0B2545] shadow-[0_8px_28px_-12px_rgba(11,37,69,0.22)] backdrop-blur-xl">
      {/* Subtle 2px top aqua gradient accent strip */}
      <div className="h-[2.5px] w-full bg-gradient-to-r from-[#0B2545] via-[#5B9BD5] to-[#0D9488]" />

      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0 focus:outline-none">
          <AquanexLogo src={logoSrc} variant="dark" subtitle="WATER INTELLIGENCE" />
        </Link>

        {/* Center Floating Pill Nav Track */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 rounded-full border border-[#DCEAF7] bg-[#F4F8FC]/90 p-1 shadow-inner md:flex"
        >
          {NAV_LINKS.map((item, idx) => (
            <a
              key={item.label}
              href={item.href}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-wide transition-all ${
                idx === 0
                  ? 'bg-white text-[#0B2545] shadow-xs'
                  : 'text-[#38485D] hover:bg-white/85 hover:text-[#0B2545]'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right Actions: AI Voice Quick Pill + Single Unified Login CTA */}
        <div className="relative hidden items-center gap-2.5 md:flex">
          <Link
            href="/voice-workspace"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#B7C8E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#134074] shadow-xs transition hover:border-[#5B9BD5] hover:bg-[#EAF1FF]"
          >
            <Mic className="h-3.5 w-3.5 text-[#0D9488]" />
            <span>AI Voice</span>
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#0B2545] via-[#134074] to-[#0D9488] px-5 py-2 text-xs font-semibold text-white shadow-[0_8px_18px_-6px_rgba(19,64,116,0.55)] transition hover:opacity-95"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Login</span>
          </Link>
        </div>

        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#B7C8E1] bg-white text-[#0B2545] shadow-xs md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#DCEAF7] bg-[#F8FBFF]/98 px-4 py-4 backdrop-blur-md md:hidden">
          <div className="mb-3 flex flex-wrap gap-2">
            {NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-full border border-[#B7C8E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B2545]"
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/voice-workspace"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-semibold text-[#0B2545] shadow-xs"
            >
              <Mic className="h-3.5 w-3.5 text-[#0D9488]" />
              <span>AI Voice</span>
            </Link>
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0B2545] to-[#134074] px-3 py-2 text-xs font-semibold text-white shadow-xs"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Login</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
