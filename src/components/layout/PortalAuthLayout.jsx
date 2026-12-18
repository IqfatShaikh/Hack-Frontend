'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AquanexLogo, AquanexMark } from '../brand/AquanexLogo.jsx';

/**
 * Standalone full-screen frosted ice-blue unified authentication shell
 * in AQUANEX's brand palette (#0B2545, #134074, #5B9BD5, #DCEAF7).
 */
export function PortalAuthLayout({ role = 'UNIFIED', portalTitle = 'WATER INTELLIGENCE', children }) {
  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-x-clip bg-gradient-to-br from-[#F4F8FC] via-[#E3EEFA] to-[#D4E6FA] text-[#0B2545]">
      {/* Soft ambient frosted glass rings & spheres matching reference */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full border-[18px] border-white/65 bg-gradient-to-br from-[#5B9BD5]/20 to-transparent shadow-[0_24px_60px_rgba(19,64,116,0.12)]" />
        <div className="absolute right-[-70px] top-20 h-56 w-56 rounded-full border border-white/80 bg-gradient-to-br from-[#9EC5EE]/55 via-[#DCEAF7]/65 to-white/60 shadow-[inset_0_4px_18px_rgba(255,255,255,0.9),0_24px_50px_rgba(11,37,69,0.12)]" />
        <div className="absolute -bottom-28 right-10 h-96 w-96 rounded-full border-[14px] border-white/55 bg-gradient-to-tl from-[#5B9BD5]/18 to-transparent" />
        <div className="absolute bottom-16 left-[-50px] h-44 w-44 rounded-full border border-white/70 bg-white/35 backdrop-blur-md" />
      </div>

      {/* Minimal Top Bar with Back Arrow + AQUANEX Logo */}
      <header className="relative z-10 w-full px-4 pt-4 sm:px-8 sm:pt-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Back to AQUANEX Home"
              title="Back to AQUANEX Home"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/85 bg-white/80 text-[#0B2545] shadow-[0_8px_20px_-6px_rgba(11,37,69,0.18)] backdrop-blur-md transition hover:bg-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <AquanexLogo variant="dark" subtitle={portalTitle || 'WATER INTELLIGENCE'} />
          </div>
        </div>
      </header>

      {/* Centered Frosted Login Stage */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <div key={role} className="w-full max-w-[350px]">
          {/* Centered Floating Squircle AQUANEX Official Emblem */}
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-[24px] border border-[#38BDF8]/40 bg-gradient-to-b from-[#08152E] to-[#040B1A] shadow-[0_22px_44px_-14px_rgba(11,37,69,0.55),inset_0_1px_1px_rgba(255,255,255,0.2)]">
            <AquanexMark className="h-14 w-14 drop-shadow-[0_6px_14px_rgba(14,165,233,0.45)]" />
          </div>

          {children}
        </div>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="relative z-10 pb-5 text-center text-[11px] font-medium text-[#38485D]/80">
        <span>AQUANEX · Every Drop Matters · Every Alert Counts</span>
      </footer>
    </div>
  );
}
