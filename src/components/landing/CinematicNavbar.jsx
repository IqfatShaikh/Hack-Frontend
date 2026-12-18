'use client';

import Link from 'next/link';
import { ChevronDown, Menu, X } from 'lucide-react';
import { useState } from 'react';

const SECTION_LINKS = [
  { label: 'Product', targetProgress: 0.04 },
  { label: 'Probes', targetProgress: 0.24 },
  { label: 'Quality', targetProgress: 0.43 },
  { label: 'Infrastructure', targetProgress: 0.63 },
  { label: 'Console', targetProgress: 0.82 },
];

const PORTAL_LINKS = [
  { href: '/citizen', label: 'Citizen Portal', meta: 'Complaints & Tankers' },
  { href: '/ground-team', label: 'Ground Team', meta: 'Field Inspections' },
  { href: '/locality-head', label: 'Locality Head', meta: 'Local Operations' },
  { href: '/admin', label: 'Admin Console', meta: 'City Command' },
  { href: '/voice-workspace', label: 'Voice Workspace', meta: 'Spoken AI Ops' },
  { href: '/design-system', label: 'Design System', meta: 'UI Tokens' },
];

/**
 * Minimal cinematic navigation bar styled after the reference video header while preserving
 * 1-click portal routing across all AQUANEX roles.
 */
export function CinematicNavbar({ onJumpToProgress }) {
  const [portalsOpen, setPortalsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSceneNav = (progress) => {
    setMobileOpen(false);
    setPortalsOpen(false);
    if (typeof onJumpToProgress === 'function') {
      onJumpToProgress(progress);
    }
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.06] bg-[#071526]/70 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => handleSceneNav(0.02)}
          className="group flex items-center gap-2.5 text-left focus:outline-none"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#5B9BD5]/55 bg-[#0B2545] shadow-[0_0_18px_rgba(91,155,213,0.3)] transition-transform duration-300 group-hover:scale-105">
            <span className="h-3 w-3 rounded-full border-2 border-[#DCEAF7]" />
          </span>
          <span className="font-display text-sm font-bold tracking-[0.22em] text-white sm:text-base">
            AQUANEX
          </span>
        </button>

        <nav aria-label="Cinematic Navigation" className="hidden items-center gap-6 md:flex">
          {SECTION_LINKS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleSceneNav(item.targetProgress)}
              className="text-xs font-medium tracking-[0.08em] text-[#DCEAF7]/75 transition-colors hover:text-white"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="relative hidden items-center gap-4 md:flex">
          <span className="hidden text-[10px] font-semibold tracking-[0.24em] text-[#DCEAF7]/55 lg:inline">
            SMART WATER MONITORING
          </span>
          <button
            type="button"
            onClick={() => setPortalsOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#5B9BD5]/40 bg-[#0B2545]/85 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#DCEAF7] transition-all hover:border-[#5B9BD5] hover:bg-[#134074] hover:text-white"
          >
            Portals
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${portalsOpen ? 'rotate-180' : ''}`} />
          </button>

          {portalsOpen && (
            <div className="absolute right-0 top-12 w-64 rounded-2xl border border-[#5B9BD5]/25 bg-[#071526]/95 p-2 shadow-2xl backdrop-blur-xl">
              {PORTAL_LINKS.map((portal) => (
                <Link
                  key={portal.href}
                  href={portal.href}
                  onClick={() => setPortalsOpen(false)}
                  className="flex flex-col rounded-xl px-3 py-2 transition-colors hover:bg-[#134074]/70"
                >
                  <span className="text-xs font-semibold text-white">{portal.label}</span>
                  <span className="text-[11px] text-[#DCEAF7]/65">{portal.meta}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#0B2545]/80 text-[#DCEAF7] md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#071526]/95 px-4 py-4 backdrop-blur-xl md:hidden">
          <div className="mb-3 flex flex-wrap gap-2">
            {SECTION_LINKS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleSceneNav(item.targetProgress)}
                className="rounded-full border border-white/15 bg-[#0B2545] px-3 py-1.5 text-xs font-medium text-[#DCEAF7]"
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {PORTAL_LINKS.map((portal) => (
              <Link
                key={portal.href}
                href={portal.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-[#5B9BD5]/20 bg-[#0B2545]/80 px-3 py-2 text-xs font-semibold text-white"
              >
                {portal.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
