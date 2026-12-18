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
 * Phase B Hero & Foundation:
 * Combines real daylight municipal water-treatment photography (Reference 2) with genuine
 * slow-motion water footage (Reference 4), GSAP entrance & non-blocking ScrollTrigger depth,
 * and preserved AQUANEX branding & role portals.
 */
export function HeroPhaseBSection({ children = null }) {
  const heroRef = useRef(null);
  const copyColRef = useRef(null);
  const mediaCardRef = useRef(null);
  const facilityImgRef = useRef(null);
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
          y: 12,
          duration: 0.55,
          stagger: 0.07,
          ease: 'power3.out',
          clearProps: 'transform',
        });
      }

      if (mediaCardRef.current) {
        gsap.from(mediaCardRef.current, {
          y: 14,
          duration: 0.65,
          delay: 0.08,
          ease: 'power3.out',
          clearProps: 'transform',
        });
      }

      if (facilityImgRef.current && heroRef.current) {
        gsap.to(facilityImgRef.current, {
          yPercent: 10,
          ease: 'none',
          scrollTrigger: {
            trigger: heroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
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
        {/* PHASE B HERO SECTION */}
        <section
          id="hero"
          ref={heroRef}
          className="relative w-full max-w-full overflow-hidden border-b border-[#B7C8E1] bg-[#0B2545] text-white"
        >
          {/* Real daylight municipal water-treatment facility photograph (natural colors preserved) */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <img
              ref={facilityImgRef}
              src="/media/water-facility.jpg"
              alt="Aerial view of water treatment basins, reservoir, and pipelines"
              className="h-[115%] w-full object-cover object-center opacity-50"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B2545]/95 via-[#0B2545]/78 to-[#0B2545]/35" />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0B2545] to-transparent" />
          </div>

          <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
            <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              {/* Left Hero Copy Column */}
              <div ref={copyColRef} className="w-full min-w-0 space-y-5 lg:col-span-6">
                <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#5B9BD5]/45 bg-[#134074]/85 px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-[#DCEAF7] sm:text-xs">
                  <Waves className="h-3.5 w-3.5 shrink-0 text-[#5B9BD5]" />
                  <span className="truncate">AQUANEX · Every Drop Matters. Every Alert Counts.</span>
                </div>

                <h1 className="font-display text-[1.45rem] font-bold leading-[1.16] tracking-tight text-white sm:text-4xl lg:text-[3.1rem]">
                  SMARTER WATER.
                  <br />
                  <span className="text-[#DCEAF7]">INTELLIGENT INFRASTRUCTURE.</span>
                </h1>

                <p className="max-w-xl font-sans text-sm leading-relaxed text-[#DCEAF7] sm:text-lg">
                  Monitor water conditions, identify infrastructure problems and coordinate faster
                  responses through one connected water-management platform.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="#infrastructure"
                    className="inline-flex items-center gap-2 rounded-full bg-[#5B9BD5] px-5 py-2.5 text-sm font-semibold text-[#0B2545] shadow-sm transition hover:bg-[#DCEAF7] sm:px-6 sm:py-3"
                  >
                    Explore Platform
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-full border border-[#DCEAF7]/35 bg-[#134074]/80 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-white hover:bg-[#134074] sm:px-6 sm:py-3"
                  >
                    <Droplets className="h-4 w-4 text-[#5B9BD5]" />
                    Get Started
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/15 pt-4 text-xs text-[#DCEAF7]/85">
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#5B9BD5]" />
                    Real-time IoT, Field Ops &amp; Civic Reporting
                  </span>
                  <span>4 Role Portals Connected</span>
                </div>
              </div>

              {/* Right Non-Obstructive Real Water Splash Showcase */}
              <div ref={mediaCardRef} className="w-full min-w-0 lg:col-span-6">
                <div className="relative min-h-[250px] w-full overflow-hidden rounded-3xl border border-[#5B9BD5]/40 bg-[#071526] shadow-2xl sm:aspect-[16/10]">
                  <div ref={videoContainerRef} className="absolute inset-0">
                    <RealWaterVideoBackdrop
                      src="/media/water-splash.mp4"
                      poster="/media/water-splash-poster.jpg"
                      overlayClassName="bg-gradient-to-t from-[#0B2545]/80 via-transparent to-transparent"
                    />
                  </div>

                  {/* Subtle video playback control without blocking scroll */}
                  <div className="relative z-10 flex h-full flex-col justify-between p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-white/20 bg-[#0B2545]/75 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#DCEAF7] backdrop-blur-sm">
                        PHYSICAL WATER DYNAMICS
                      </span>
                      <button
                        type="button"
                        onClick={toggleSplashPlayback}
                        aria-label={splashPaused ? 'Play water video' : 'Pause water video'}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-[#0B2545]/80 text-[#DCEAF7] backdrop-blur-sm transition hover:border-[#5B9BD5] hover:text-white"
                      >
                        {splashPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <p className="font-display text-sm font-semibold text-white">
                          Every Drop Matters. Every Alert Counts.
                        </p>
                        <p className="text-xs text-[#DCEAF7]/80">
                          Authentic water monitoring paired with municipal treatment infrastructure.
                        </p>
                      </div>
                      <Link
                        href="/voice-workspace"
                        className="rounded-full border border-[#5B9BD5]/40 bg-[#0B2545]/80 px-3.5 py-1.5 text-xs font-semibold text-[#DCEAF7] backdrop-blur-sm transition hover:bg-[#5B9BD5] hover:text-[#0B2545]"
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
        <section id="portals" className="border-b border-[#B7C8E1] bg-[#DCEAF7]/45 py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#134074]">
                  Connected Water Operations
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#0B2545] sm:text-3xl">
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
                  className="group flex flex-col justify-between rounded-2xl border border-[#B7C8E1] bg-white p-5 shadow-xs transition hover:border-[#134074] hover:shadow-md"
                >
                  <div>
                    <span className="inline-block rounded-full bg-[#DCEAF7] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#134074]">
                      {portal.role.replace(/_/g, ' ')}
                    </span>
                    <h3 className="mt-3 font-display text-base font-bold text-[#0B2545] group-hover:text-[#134074]">
                      {portal.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#38485D]">
                      {portal.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#134074]">
                    Open Portal
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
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
              Facility photo by Pi.1415926535 via Wikimedia Commons (CC BY-SA 4.0) · Water footage via Mixkit Free License.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
