'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Droplets, Pause, Play, ShieldCheck, Waves } from 'lucide-react';
import { ensureGsapPlugins, gsap, prefersReducedMotion, ScrollTrigger } from '../animations/gsapConfig.js';
import { AquanexLogo } from '../brand/AquanexLogo.jsx';
import { AquanexHeroNavbar } from './AquanexHeroNavbar.jsx';
import { RealWaterVideoBackdrop } from './RealWaterVideoBackdrop.jsx';

const PORTAL_ROUTES = [
  {
    href: '/citizen',
    role: 'CITIZEN',
    title: 'Citizen Portal',
    description: 'Report leaks, track complaints, view monitoring indicators, and request tankers.',
  },
  {
    href: '/ground-team',
    role: 'GROUND_TEAM',
    title: 'Ground Team',
    description: 'Inspect assigned incidents, upload repair evidence, and update field progress.',
  },
  {
    href: '/locality-head',
    role: 'LOCALITY_HEAD',
    title: 'Locality Head',
    description: 'Review locality issues, assign field teams, manage tankers, and verify repairs.',
  },
  {
    href: '/admin',
    role: 'ADMIN',
    title: 'Admin Console',
    description: 'Oversee platform operations, localities, users, sensors, tankers, and analytics.',
  },
];

/**
 * Hero & Foundation:
 * Minimal deep-navy ambient canvas (no distracting background photo) with smooth GSAP
 * entrance & scroll depth, slow-motion water showcase, staggered portal cards,
 * and preserved AQUANEX branding & role portals.
 */
export function HeroPhaseBSection({ children = null }) {
  const heroRef = useRef(null);
  const copyColRef = useRef(null);
  const mediaCardRef = useRef(null);
  const ambientOrbRef = useRef(null);
  const portalsRef = useRef(null);
  const videoContainerRef = useRef(null);
  const [splashPaused, setSplashPaused] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      return undefined;
    }

    ensureGsapPlugins();
    const ctx = gsap.context(() => {
      if (copyColRef.current) {
        gsap.from(copyColRef.current.children, {
          y: 18,
          opacity: 0,
          duration: 0.7,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }

      if (mediaCardRef.current) {
        gsap.from(mediaCardRef.current, {
          y: 22,
          scale: 0.97,
          opacity: 0,
          duration: 0.85,
          delay: 0.14,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }

      if (ambientOrbRef.current && heroRef.current) {
        gsap.to(ambientOrbRef.current, {
          yPercent: 18,
          ease: 'none',
          scrollTrigger: {
            trigger: heroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      if (portalsRef.current) {
        const cards = portalsRef.current.querySelectorAll('[data-portal-card]');
        if (cards.length) {
          gsap.from(cards, {
            y: 20,
            opacity: 0,
            duration: 0.65,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: portalsRef.current,
              start: 'top 84%',
              once: true,
            },
          });
        }
      }
    }, heroRef);

    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, []);

  const toggleSplashPlayback = () => {
    const video = videoContainerRef.current?.querySelector('video');
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setSplashPaused(false);
    } else {
      video.pause();
      setSplashPaused(true);
    }
  };

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col overflow-x-clip bg-white text-[#0B2545]">
      <AquanexHeroNavbar />

      <main className="w-full max-w-full min-w-0 flex-1">
        {/* HERO SECTION */}
        <section
          id="hero"
          ref={heroRef}
          className="relative w-full max-w-full overflow-hidden border-b border-[#163459] bg-gradient-to-br from-[#061224] via-[#0B2545] to-[#0E3159] text-white"
        >
          {/* Minimal Ambient Deep-Navy Canvas (No distracting background photograph) */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {/* Hairline architectural dot grid */}
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(159, 200, 247, 0.35) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />

            {/* Floating soft aqua light orbs */}
            <div
              ref={ambientOrbRef}
              className="animate-aqx-orbit-glow absolute -left-24 -top-24 h-[440px] w-[440px] rounded-full bg-[#2E7CF6]/20 blur-[110px]"
            />
            <div className="animate-aqx-float-slow absolute -bottom-28 right-[8%] h-[420px] w-[420px] rounded-full bg-[#5B9BD5]/20 blur-[120px]" />

            {/* Subtle animated concentric water-ripple rings behind the showcase */}
            <div className="animate-aqx-ripple absolute right-[14%] top-1/2 hidden h-[420px] w-[420px] -translate-y-1/2 rounded-full border border-[#5B9BD5]/20 lg:block" />
            <div
              className="animate-aqx-ripple absolute right-[14%] top-1/2 hidden h-[420px] w-[420px] -translate-y-1/2 rounded-full border border-[#7FD8C6]/15 lg:block"
              style={{ animationDelay: '2.2s' }}
            />

            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#061224] to-transparent" />
          </div>

          <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-16 pt-28 sm:px-6 sm:pb-24 sm:pt-32 lg:px-8 lg:pb-28 lg:pt-36">
            <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Hero Copy Column (Clear Typographic Hierarchy) */}
              <div ref={copyColRef} className="w-full min-w-0 space-y-6 lg:col-span-6">
                <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#5B9BD5]/35 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9FC8F7] backdrop-blur-md">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#7FD8C6] animate-aqua-pulse" />
                  <Waves className="h-3.5 w-3.5 shrink-0 text-[#5B9BD5]" />
                  <span className="truncate">Water Intelligence Platform</span>
                </div>

                <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-white sm:text-5xl lg:text-[3.55rem]">
                  Smarter Water.
                  <span className="mt-1 block font-medium text-[#CFE4FA]">
                    Intelligent Infrastructure.
                  </span>
                </h1>

                <p className="max-w-lg font-sans text-[15px] font-normal leading-[1.68] text-[#DCEAF7]/85 sm:text-[1.06rem]">
                  Monitor water conditions, identify infrastructure problems, and coordinate faster
                  responses through one connected municipal platform.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="#infrastructure"
                    className="group inline-flex items-center gap-2 rounded-full bg-[#5B9BD5] px-5 py-2.5 text-sm font-semibold text-[#061224] shadow-[0_8px_24px_-6px_rgba(91,155,213,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#DCEAF7] sm:px-6 sm:py-3"
                  >
                    Explore Platform
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </a>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-5 py-2.5 text-sm font-medium text-white backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5B9BD5]/70 hover:bg-white/[0.12] sm:px-6 sm:py-3"
                  >
                    <Droplets className="h-4 w-4 text-[#7FD8C6]" />
                    Get Started
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-xs font-normal text-[#DCEAF7]/75">
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#7FD8C6]" />
                    Real-time IoT, Field Ops &amp; Civic Reporting
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-1 w-1 rounded-full bg-[#5B9BD5]" />
                    4 Role Portals Connected
                  </span>
                </div>
              </div>

              {/* Right Non-Obstructive Real Water Splash Showcase */}
              <div ref={mediaCardRef} className="w-full min-w-0 lg:col-span-6">
                <div className="animate-aqx-card-float group relative min-h-[260px] w-full overflow-hidden rounded-3xl border border-[#5B9BD5]/40 bg-[#071526] shadow-[0_28px_70px_-15px_rgba(4,12,24,0.9)] ring-1 ring-white/15 transition-all duration-300 hover:border-[#7FD8C6]/50 sm:aspect-[16/10]">
                  <div ref={videoContainerRef} className="absolute inset-0">
                    <RealWaterVideoBackdrop
                      src="/media/water-splash.mp4"
                      poster="/media/water-splash-poster.jpg"
                      overlayClassName="bg-gradient-to-t from-[#061224]/85 via-[#061224]/15 to-transparent"
                    />
                  </div>

                  {/* Subtle video playback control without blocking scroll */}
                  <div className="relative z-10 flex h-full flex-col justify-between p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#061224]/65 px-3 py-1 text-[11px] font-medium tracking-wider text-[#DCEAF7] backdrop-blur-md">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#5B9BD5] animate-aqua-pulse" />
                        PHYSICAL WATER DYNAMICS
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="hidden rounded-full border border-[#7FD8C6]/30 bg-[#061224]/65 px-2.5 py-1 text-[10px] font-medium text-[#7FD8C6] backdrop-blur-md sm:inline-block">
                          Demo · pH 7.2 · 148.4 L/s
                        </span>
                        <button
                          type="button"
                          onClick={toggleSplashPlayback}
                          aria-label={splashPaused ? 'Play water video' : 'Pause water video'}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-[#061224]/75 text-[#DCEAF7] backdrop-blur-md transition hover:scale-105 hover:border-[#5B9BD5] hover:text-white"
                        >
                          {splashPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <p className="font-display text-sm font-semibold tracking-tight text-white">
                          Every Drop Matters. Every Alert Counts.
                        </p>
                        <p className="text-xs font-normal text-[#DCEAF7]/80">
                          Real-time hydraulic sensing, civic reporting &amp; rapid field dispatch.
                        </p>
                      </div>
                      <Link
                        href="/voice-workspace"
                        className="rounded-full border border-[#5B9BD5]/45 bg-[#061224]/75 px-3.5 py-1.5 text-xs font-medium text-[#DCEAF7] backdrop-blur-md transition hover:bg-[#5B9BD5] hover:text-[#061224]"
                      >
                        AI Voice Ops
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {children}

        {/* ROLE ENTRY STRIP (Clean Infrastructure & Role Entry Preserved) */}
        <section id="portals" ref={portalsRef} className="border-b border-[#B7C8E1] bg-[#DCEAF7]/45 py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#134074]">
                  Connected Water Operations
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-semibold leading-[1.16] tracking-[-0.025em] text-[#0B2545] sm:text-[2.1rem]">
                  Role-Based Portals Ready for Dispatch &amp; Monitoring
                </h2>
              </div>
              <Link
                href="/design-system"
                className="self-start rounded-full border border-[#B7C8E1] bg-white px-4 py-2 text-xs font-semibold text-[#0B2545] transition hover:border-[#134074] hover:bg-[#DCEAF7]/50"
              >
                Design System
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PORTAL_ROUTES.map((portal) => (
                <Link
                  key={portal.href}
                  href={portal.href}
                  data-portal-card
                  className="group flex flex-col justify-between rounded-2xl border border-[#B7C8E1] bg-white p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#2E7CF6]/50 hover:shadow-lg"
                >
                  <div>
                    <span className="inline-block rounded-full bg-[#DCEAF7] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#134074]">
                      {portal.role.replace(/_/g, ' ')}
                    </span>
                    <h3 className="mt-3 font-display text-base font-semibold text-[#0B2545] group-hover:text-[#134074]">
                      {portal.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#38485D]">
                      {portal.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#134074]">
                    Open Portal
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer id="contact" className="bg-[#0B2545] py-8 text-xs text-[#DCEAF7]/85">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <AquanexLogo variant="light" subtitle="Every Drop Matters. Every Alert Counts." />
          <div className="flex flex-col gap-1 sm:text-right">
            <p>
              Platform portals:{' '}
              <Link href="/citizen" className="underline hover:text-white">Citizen</Link> ·{' '}
              <Link href="/ground-team" className="underline hover:text-white">Ground Team</Link> ·{' '}
              <Link href="/locality-head" className="underline hover:text-white">Locality Head</Link> ·{' '}
              <Link href="/admin" className="underline hover:text-white">Admin</Link>
            </p>
            <p className="text-[11px] text-[#DCEAF7]/65">
              Real water footage via Mixkit Free License · AQUANEX Smart Water Intelligence.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
