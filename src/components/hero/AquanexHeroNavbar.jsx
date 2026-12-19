'use client';

import Link from 'next/link';
import { LogIn, Menu, Mic, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AquanexLogo } from '../brand/AquanexLogo.jsx';

const NAV_LINKS = [
  { label: 'Home', href: '#hero' },
  { label: 'About', href: '#water-transition' },
  { label: 'Solutions', href: '#features' },
  { label: 'Technology', href: '#monitoring' },
  { label: 'Contact', href: '#contact' },
];

/**
 * Floating Light-Shaded Frosted Glass Navigation Bar:
 * Combines a bright cool-ice translucent surface with layered drop-shadow depth,
 * frosted backdrop blur, scroll-synced navy active pill, and glossy action buttons.
 */
export function AquanexHeroNavbar({ logoSrc = '' }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('#hero');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 24);

      const scrollMarker = window.scrollY + 150;
      let current = '#hero';
      for (const item of NAV_LINKS) {
        const id = item.href.replace('#', '');
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollMarker) {
          current = item.href;
        }
      }
      setActiveHref(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-50 px-3 sm:px-6 lg:px-8">
      <div
        className={`pointer-events-auto mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 rounded-2xl border px-4 transition-all duration-300 backdrop-blur-xl backdrop-saturate-150 sm:px-6 ${
          scrolled
            ? 'border-[#B7C8E1]/90 bg-gradient-to-r from-[#DCEAF7]/95 via-[#F7FBFF]/95 to-[#CFE3F6]/90 shadow-[0_20px_48px_-12px_rgba(4,16,34,0.45),inset_0_1px_1px_rgba(255,255,255,1),inset_0_-1px_1px_rgba(11,37,69,0.14)]'
            : 'border-white/80 bg-gradient-to-r from-[#E6F0FA]/90 via-white/90 to-[#DCEAF7]/85 shadow-[0_18px_42px_-12px_rgba(4,16,34,0.38),inset_0_1px_1px_rgba(255,255,255,0.95),inset_0_-1px_1px_rgba(11,37,69,0.12)]'
        } text-[#0B2545]`}
      >
        <Link
          href="/"
          className="shrink-0 transition-transform duration-200 hover:scale-[1.02] focus:outline-none"
        >
          <AquanexLogo src={logoSrc} variant="dark" subtitle="WATER INTELLIGENCE" />
        </Link>

        {/* Center Shaded Light Glass Pill Nav Track */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 rounded-full border border-[#8BB4DF]/55 bg-[#0B2545]/[0.08] p-1 shadow-[inset_0_2px_6px_rgba(11,37,69,0.14),0_2px_8px_-4px_rgba(255,255,255,0.8)] backdrop-blur-md md:flex"
        >
          {NAV_LINKS.map((item) => {
            const isActive = activeHref === item.href;
            return (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setActiveHref(item.href)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-[#0B2545] to-[#174B87] text-white shadow-[0_6px_16px_-4px_rgba(11,37,69,0.45),inset_0_1px_0_rgba(255,255,255,0.2)]'
                    : 'text-[#16304F] hover:bg-white/75 hover:text-[#0B2545] hover:shadow-xs'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right Shaded Light Glass Action Pills */}
        <div className="relative hidden items-center gap-2.5 md:flex">
          <Link
            href="/voice-workspace"
            className="group inline-flex items-center gap-2 rounded-full border border-[#8CB5DF]/75 bg-white/75 px-4 py-2 text-xs font-semibold text-[#0B2545] shadow-[0_6px_18px_-6px_rgba(19,64,116,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2E7CF6] hover:bg-white/95 hover:shadow-[0_10px_22px_-6px_rgba(46,124,246,0.35)]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488] animate-aqua-pulse" />
            <Mic className="h-3.5 w-3.5 text-[#0D9488] transition-transform duration-200 group-hover:scale-110" />
            <span>AI Voice</span>
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#0B2545] via-[#1B5799] to-[#0D9488] px-5 py-2 text-xs font-semibold text-white shadow-[0_10px_24px_-6px_rgba(13,148,136,0.5),inset_0_1px_0_rgba(255,255,255,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-6px_rgba(46,124,246,0.55)]"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Login</span>
          </Link>
        </div>

        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#8CB5DF]/75 bg-white/80 text-[#0B2545] shadow-xs backdrop-blur-md md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="pointer-events-auto mx-auto mt-2 max-w-7xl rounded-2xl border border-white/70 bg-gradient-to-b from-[#EBF3FC]/95 to-[#D5E6F8]/95 px-4 py-4 shadow-[0_20px_48px_-14px_rgba(4,16,34,0.45)] backdrop-blur-2xl md:hidden">
          <div className="mb-3 flex flex-wrap gap-2">
            {NAV_LINKS.map((item) => {
              const isActive = activeHref === item.href;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => {
                    setActiveHref(item.href);
                    setMobileOpen(false);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-[#0B2545] text-white shadow-xs'
                      : 'border border-[#8CB5DF]/70 bg-white/80 text-[#0B2545]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/voice-workspace"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#8CB5DF]/70 bg-white/90 px-3 py-2 text-xs font-semibold text-[#0B2545] shadow-xs"
            >
              <Mic className="h-3.5 w-3.5 text-[#0D9488]" />
              <span>AI Voice</span>
            </Link>
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0B2545] via-[#1B5799] to-[#0D9488] px-3 py-2 text-xs font-semibold text-white shadow-sm"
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
