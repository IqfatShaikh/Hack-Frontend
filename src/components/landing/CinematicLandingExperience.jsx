'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Droplets,
  Gauge,
  Mic,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ensureGsapPlugins, gsap, prefersReducedMotion, ScrollTrigger } from '../animations/gsapConfig.js';
import { CinematicNavbar } from './CinematicNavbar.jsx';

const CinematicWaterStage = dynamic(
  () => import('../three/CinematicWaterStage.jsx').then((mod) => mod.CinematicWaterStage),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#071526]">
        <div className="h-28 w-28 animate-pulse rounded-full border border-[#5B9BD5]/30 bg-[#0B2545]/70" />
      </div>
    ),
  }
);

const SCENES = [
  { id: '01', title: 'PRODUCT REVEAL', targetProgress: 0.04 },
  { id: '02', title: 'SENSOR ARRAY', targetProgress: 0.24 },
  { id: '03', title: 'WATER QUALITY', targetProgress: 0.43 },
  { id: '04', title: 'SMART INFRASTRUCTURE', targetProgress: 0.63 },
  { id: '05', title: 'AQUANEX CONSOLE', targetProgress: 0.82 },
  { id: '06', title: 'AQUANEX', targetProgress: 0.96 },
];

const PROBE_CARDS = [
  {
    name: 'pH',
    dotColor: '#5B9BD5',
    detail: 'Acidity and alkalinity, read by a glass electrode.',
  },
  {
    name: 'Turbidity',
    dotColor: '#DCEAF7',
    detail: 'Clarity measured optically, in real time.',
  },
  {
    name: 'TDS',
    dotColor: '#5B9BD5',
    detail: 'Total dissolved solids by conductivity.',
  },
];

const FLOW_BARS = [42, 49, 55, 63, 59, 68, 76, 72, 82, 88, 79, 86];

const PORTALS = [
  { href: '/citizen', label: 'Citizen Portal', icon: Droplets },
  { href: '/ground-team', label: 'Ground Team', icon: Activity },
  { href: '/locality-head', label: 'Locality Head', icon: ShieldCheck },
  { href: '/admin', label: 'Admin Console', icon: Gauge },
  { href: '/voice-workspace', label: 'Voice Workspace', icon: Mic },
  { href: '/design-system', label: 'Design System', icon: Sparkles },
];

function getSceneIndex(p) {
  if (p < 0.17) return 0;
  if (p < 0.35) return 1;
  if (p < 0.52) return 2;
  if (p < 0.74) return 3;
  if (p < 0.9) return 4;
  return 5;
}

/**
 * Full-bleed GSAP ScrollTrigger + Three.js landing choreography faithfully reproducing
 * the attached reference animation sequence (`aquanex_reference_under20mb.mp4`) in AQUANEX styling.
 */
export function CinematicLandingExperience() {
  const stageRef = useRef(null);
  const progressRef = useRef(0);
  const triggerRef = useRef(null);

  const scene1Ref = useRef(null);
  const scene1TitleRef = useRef(null);
  const scene1CopyRef = useRef(null);
  const scene2Ref = useRef(null);
  const scene2CardsRef = useRef(null);
  const scene3Ref = useRef(null);
  const scene4Ref = useRef(null);
  const scene4TankCardRef = useRef(null);
  const scene4LeakCardRef = useRef(null);
  const scene5Ref = useRef(null);
  const scene6Ref = useRef(null);
  const progressBarRef = useRef(null);

  const [activeScene, setActiveScene] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const jumpToProgress = useCallback((targetProgress) => {
    const st = triggerRef.current;
    if (!st) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const y = st.start + (st.end - st.start) * targetProgress;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const rm = prefersReducedMotion();
    setReducedMotion(rm);

    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    if (rm) {
      return () => window.removeEventListener('resize', handleResize);
    }

    ensureGsapPlugins();
    const mm = gsap.matchMedia();

    const introCtx = gsap.context(() => {
      if (scene1TitleRef.current) {
        gsap.fromTo(
          scene1TitleRef.current,
          { autoAlpha: 0, scale: 0.96 },
          { autoAlpha: 1, scale: 1, duration: 1.0, ease: 'power3.out' }
        );
      }
      if (scene1CopyRef.current) {
        gsap.fromTo(
          scene1CopyRef.current,
          { autoAlpha: 0, y: 18 },
          { autoAlpha: 1, y: 0, duration: 0.85, delay: 0.2, ease: 'power3.out' }
        );
      }
    }, stageRef);

    const buildTimeline = (scrollEnd) => {
      const stage = stageRef.current;
      if (!stage) return undefined;

      const panels = [
        scene1Ref.current,
        scene2Ref.current,
        scene3Ref.current,
        scene4Ref.current,
        scene5Ref.current,
        scene6Ref.current,
      ];

      gsap.set(panels.slice(1), { autoAlpha: 0, y: 28 });
      gsap.set(scene1Ref.current, { autoAlpha: 1, y: 0 });
      if (scene4TankCardRef.current) gsap.set(scene4TankCardRef.current, { autoAlpha: 1, y: 0 });
      if (scene4LeakCardRef.current) gsap.set(scene4LeakCardRef.current, { autoAlpha: 0, y: 16 });

      const masterTl = gsap.timeline({
        scrollTrigger: {
          trigger: stage,
          start: 'top top',
          end: scrollEnd,
          pin: true,
          scrub: 0.75,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            progressRef.current = p;
            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${Math.max(0.03, p)})`;
            }
            const nextIdx = getSceneIndex(p);
            setActiveScene((prev) => (prev === nextIdx ? prev : nextIdx));
          },
        },
      });

      triggerRef.current = masterTl.scrollTrigger;

      // Scene 1 -> Scene 2 (Sensor Array)
      masterTl
        .to(scene1Ref.current, { autoAlpha: 0, y: -30, duration: 0.08, ease: 'power2.inOut' }, 0.13)
        .fromTo(
          scene2Ref.current,
          { autoAlpha: 0, y: 28 },
          { autoAlpha: 1, y: 0, duration: 0.09, ease: 'power2.out' },
          0.17
        );

      if (scene2CardsRef.current) {
        masterTl.fromTo(
          scene2CardsRef.current.children,
          { autoAlpha: 0, x: 24 },
          { autoAlpha: 1, x: 0, stagger: 0.02, duration: 0.08, ease: 'power2.out' },
          0.2
        );
      }

      // Scene 2 -> Scene 3 (Water Droplet)
      masterTl
        .to(scene2Ref.current, { autoAlpha: 0, y: -28, duration: 0.08, ease: 'power2.inOut' }, 0.32)
        .fromTo(
          scene3Ref.current,
          { autoAlpha: 0, y: 28 },
          { autoAlpha: 1, y: 0, duration: 0.09, ease: 'power2.out' },
          0.36
        );

      // Scene 3 -> Scene 4 (Smart Infrastructure Tank + Pipeline)
      masterTl
        .to(scene3Ref.current, { autoAlpha: 0, y: -28, duration: 0.08, ease: 'power2.inOut' }, 0.49)
        .fromTo(
          scene4Ref.current,
          { autoAlpha: 0, y: 28 },
          { autoAlpha: 1, y: 0, duration: 0.09, ease: 'power2.out' },
          0.53
        );

      // Scene 4 inner crossfade: Ultrasonic Tank Card -> Segment P-07 Leak Card
      if (scene4TankCardRef.current && scene4LeakCardRef.current) {
        masterTl
          .to(scene4TankCardRef.current, { autoAlpha: 0, y: -14, duration: 0.05 }, 0.62)
          .fromTo(
            scene4LeakCardRef.current,
            { autoAlpha: 0, y: 14 },
            { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power2.out' },
            0.64
          );
      }

      // Scene 4 -> Scene 5 (AQUANEX CONSOLE)
      masterTl
        .to(scene4Ref.current, { autoAlpha: 0, y: -28, duration: 0.07, ease: 'power2.inOut' }, 0.71)
        .fromTo(
          scene5Ref.current,
          { autoAlpha: 0, scale: 0.96, y: 24 },
          { autoAlpha: 1, scale: 1, y: 0, duration: 0.09, ease: 'power2.out' },
          0.74
        );

      // Scene 5 -> Scene 6 (Brand Reveal)
      masterTl
        .to(scene5Ref.current, { autoAlpha: 0, scale: 0.97, y: -24, duration: 0.07 }, 0.87)
        .fromTo(
          scene6Ref.current,
          { autoAlpha: 0, y: 22 },
          { autoAlpha: 1, y: 0, duration: 0.09, ease: 'power2.out' },
          0.9
        );

      masterTl.to({}, { duration: 0.05 }, 0.95);

      return () => {
        triggerRef.current = null;
        masterTl.kill();
      };
    };

    mm.add('(min-width: 1024px)', () => buildTimeline('+=5200'));
    mm.add('(min-width: 768px) and (max-width: 1023px)', () => buildTimeline('+=3800'));
    mm.add('(max-width: 767px)', () => buildTimeline('+=2800'));

    return () => {
      window.removeEventListener('resize', handleResize);
      introCtx.revert();
      mm.revert();
      ScrollTrigger.refresh();
    };
  }, []);

  if (reducedMotion) {
    return (
      <div className="min-h-screen bg-[#071526] text-white">
        <CinematicNavbar onJumpToProgress={() => {}} />
        <main className="mx-auto max-w-6xl space-y-12 px-4 pb-16 pt-24 sm:px-6">
          <section className="rounded-3xl border border-[#5B9BD5]/25 bg-[#0B2545]/85 p-8 text-center">
            <p className="text-xs font-semibold tracking-[0.22em] text-[#5B9BD5]">PRODUCT REVEAL</p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-[0.14em] sm:text-6xl">
              AQUANEX
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm text-[#DCEAF7]/85 sm:text-base">
              AI-powered water monitoring that watches quality, tank levels and pipelines around the clock.
            </p>
          </section>

          <section className="grid gap-4 md:grid-cols-3">
            {PROBE_CARDS.map((card) => (
              <div key={card.name} className="rounded-2xl border border-[#5B9BD5]/20 bg-[#0B2545]/75 p-5">
                <h2 className="font-display text-xl font-bold">{card.name}</h2>
                <p className="mt-2 text-xs text-[#DCEAF7]/75">{card.detail}</p>
              </div>
            ))}
          </section>

          <section className="rounded-3xl border border-[#5B9BD5]/25 bg-[#0B2545]/80 p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold">Explore AQUANEX Portals</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {PORTALS.map((portal) => {
                const Icon = portal.icon;
                return (
                  <Link
                    key={portal.href}
                    href={portal.href}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#071526]/70 px-4 py-3 text-sm font-semibold text-[#DCEAF7] hover:border-[#5B9BD5]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-[#5B9BD5]" />
                      {portal.label}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-[#5B9BD5]" />
                  </Link>
                );
              })}
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="relative bg-[#071526] text-white selection:bg-[#5B9BD5]/30">
      <CinematicNavbar onJumpToProgress={jumpToProgress} />

      <section
        id="cinematic-stage"
        ref={stageRef}
        className="relative h-dvh w-full overflow-hidden bg-[#071526]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(91,155,213,0.22)_0%,rgba(19,64,116,0.18)_36%,rgba(7,21,38,0.98)_76%)]"
        />

        <div className="absolute inset-0 z-10">
          <CinematicWaterStage progressRef={progressRef} isMobile={isMobile} />
        </div>

        {/* SCENE 1: PRODUCT REVEAL */}
        <div
          ref={scene1Ref}
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-between px-4 pb-20 pt-24 sm:px-8"
        >
          <div ref={scene1TitleRef} className="flex w-full max-w-6xl justify-center pt-10 sm:pt-16">
            <h1 className="select-none text-center font-display text-[clamp(3.6rem,15vw,11.5rem)] font-extrabold leading-none tracking-[0.14em] text-[#DCEAF7]/22">
              AQUANEX
            </h1>
          </div>

          <div ref={scene1CopyRef} className="flex max-w-xl flex-col items-center text-center">
            <p className="text-sm font-normal leading-relaxed text-[#DCEAF7]/85 sm:text-base">
              AI-powered water monitoring that watches quality, tank levels and pipelines around the clock.
            </p>
            <div className="mt-4 flex flex-col items-center gap-1.5">
              <div className="h-7 w-px bg-gradient-to-b from-transparent via-[#5B9BD5] to-white" />
              <span className="text-[10px] font-semibold tracking-[0.28em] text-[#DCEAF7]/70">
                SCROLL TO EXPLORE
              </span>
            </div>
          </div>
        </div>

        {/* SCENE 2: SENSOR ARRAY */}
        <div
          ref={scene2Ref}
          className="pointer-events-none absolute inset-0 z-20 mx-auto flex max-w-7xl flex-col justify-end px-4 pb-20 pt-20 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:pb-16"
        >
          <div className="max-w-sm lg:pl-2">
            <p className="text-[11px] font-semibold tracking-[0.24em] text-[#5B9BD5]">
              THE SENSOR ARRAY
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-white sm:text-5xl">
              Three probes.
              <br />
              <span className="text-[#DCEAF7]/80">One clear picture.</span>
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-[#DCEAF7]/75 sm:text-sm">
              The guard retracts to expose a sealed probe cluster that samples the water every few seconds.
            </p>
          </div>

          <div ref={scene2CardsRef} className="mt-4 grid gap-2.5 sm:grid-cols-3 lg:mt-0 lg:w-80 lg:grid-cols-1">
            {PROBE_CARDS.map((card) => (
              <div
                key={card.name}
                className="rounded-2xl border border-white/10 bg-[#071526]/80 p-4 shadow-xl backdrop-blur-md"
              >
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: card.dotColor }} />
                  <span className="text-sm font-bold text-white">{card.name}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#DCEAF7]/75">{card.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {/* SCENE 3: WATER QUALITY */}
        <div
          ref={scene3Ref}
          className="pointer-events-none absolute inset-0 z-20 mx-auto flex max-w-7xl flex-col justify-end px-4 pb-20 pt-20 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:pb-16"
        >
          <div className="max-w-md">
            <p className="text-[11px] font-semibold tracking-[0.24em] text-[#5B9BD5]">
              WATER QUALITY
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-white sm:text-5xl">
              Inside every drop.
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-[#DCEAF7]/80 sm:text-sm">
              Continuous sampling surfaces turbidity, acidity, and conductivity shifts before water reaches homes.
            </p>
          </div>

          <div className="mt-4 w-full max-w-sm rounded-3xl border border-[#5B9BD5]/30 bg-[#0B2545]/82 p-5 shadow-2xl backdrop-blur-md lg:mt-0">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-xs font-semibold tracking-[0.16em] text-[#DCEAF7]">
                SAMPLE TELEMETRY
              </span>
              <span className="rounded-full border border-[#5B9BD5]/40 bg-[#134074]/70 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#DCEAF7]">
                ILLUSTRATIVE DEMO
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#071526]/80 p-3">
                <p className="text-[10px] tracking-wider text-[#DCEAF7]/60">pH</p>
                <p className="mt-1 font-mono text-lg font-bold text-white">7.2</p>
              </div>
              <div className="rounded-xl bg-[#071526]/80 p-3">
                <p className="text-[10px] tracking-wider text-[#DCEAF7]/60">TURBIDITY</p>
                <p className="mt-1 font-mono text-lg font-bold text-white">1.8</p>
                <p className="text-[10px] text-[#5B9BD5]">NTU</p>
              </div>
              <div className="rounded-xl bg-[#071526]/80 p-3">
                <p className="text-[10px] tracking-wider text-[#DCEAF7]/60">TDS</p>
                <p className="mt-1 font-mono text-lg font-bold text-white">312</p>
                <p className="text-[10px] text-[#5B9BD5]">ppm</p>
              </div>
            </div>
          </div>
        </div>

        {/* SCENE 4: SMART INFRASTRUCTURE */}
        <div
          ref={scene4Ref}
          className="pointer-events-none absolute inset-0 z-20 mx-auto flex max-w-7xl flex-col justify-between px-4 pb-20 pt-24 sm:px-8"
        >
          <div className="max-w-lg self-start sm:ml-24">
            <p className="text-[11px] font-semibold tracking-[0.24em] text-[#5B9BD5]">
              SMART INFRASTRUCTURE
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-white sm:text-5xl">
              Pipes that report on themselves.
            </h2>
          </div>

          <div className="relative h-28 w-full max-w-md sm:self-center">
            <div
              ref={scene4TankCardRef}
              className="absolute inset-x-0 bottom-0 rounded-2xl border border-[#5B9BD5]/35 bg-[#071526]/85 p-4 shadow-xl backdrop-blur-md"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold tracking-[0.2em] text-[#5B9BD5]">
                  ULTRASONIC LEVEL
                </span>
                <span className="font-mono text-xs font-bold text-white">78% · Tank 01 (Demo)</span>
              </div>
              <p className="mt-1.5 text-xs text-[#DCEAF7]/85">
                Sound pulses measure the surface without touching the water.
              </p>
            </div>

            <div
              ref={scene4LeakCardRef}
              className="absolute inset-x-0 bottom-0 rounded-2xl border border-[#F59E0B]/60 bg-[#071526]/90 p-4 shadow-[0_0_28px_rgba(245,158,11,0.22)] backdrop-blur-md"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-[#F59E0B]">
                  <span className="h-2 w-2 animate-ping rounded-full bg-[#F59E0B]" />
                  LEAK DETECTED
                </span>
                <span className="rounded-full bg-[#134074] px-2.5 py-0.5 text-[10px] font-semibold text-[#DCEAF7]">
                  DEMO ALERT
                </span>
              </div>
              <p className="mt-1 text-sm font-bold text-white">Segment P-07</p>
              <p className="mt-0.5 text-xs text-[#DCEAF7]/80">
                Flow drops past the joint. The alert goes out in seconds, not days.
              </p>
            </div>
          </div>
        </div>

        {/* SCENE 5: AQUANEX CONSOLE */}
        <div
          ref={scene5Ref}
          className={`absolute inset-0 z-30 mx-auto flex max-w-6xl items-center justify-center px-4 pb-20 pt-20 sm:px-8 ${
            activeScene === 4 ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <div className="w-full rounded-3xl border border-white/15 bg-[#071526]/92 p-5 shadow-[0_25px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.22em] text-[#5B9BD5]">
                  AQUANEX CONSOLE
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                  Unified Operations View
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-white/15 bg-[#0B2545] px-3 py-1 text-[10px] font-semibold tracking-wider text-[#DCEAF7]">
                  SMART WATER MONITORING
                </span>
                <span className="rounded-full border border-[#5B9BD5]/40 bg-[#134074] px-3 py-1 text-[10px] font-semibold tracking-wider text-white">
                  ILLUSTRATIVE DEMO
                </span>
              </div>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-[#0B2545]/60 p-4">
                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#5B9BD5]">WATER QUALITY</p>
                <div className="mt-3 grid grid-cols-3 gap-3">
                  <div>
                    <p className="text-[11px] text-[#DCEAF7]/65">pH</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-white">
                      6.6 <span className="text-xs font-normal text-[#DCEAF7]/60">pH</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#DCEAF7]/65">Turbidity</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-white">
                      1.6 <span className="text-xs font-normal text-[#DCEAF7]/60">NTU</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#DCEAF7]/65">TDS</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-white">
                      285 <span className="text-xs font-normal text-[#DCEAF7]/60">ppm</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0B2545]/60 p-4">
                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#5B9BD5]">TANK LEVEL</p>
                <div className="mt-3 flex items-center gap-4">
                  <div className="relative h-20 w-12 overflow-hidden rounded-lg border border-[#5B9BD5]/40 bg-[#071526]">
                    <div
                      className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#134074] via-[#5B9BD5] to-[#DCEAF7]"
                      style={{ height: '71%' }}
                    />
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-bold text-white">71%</p>
                    <p className="text-xs text-[#DCEAF7]/70">Tank 01 · 3,550 L (Demo)</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0B2545]/60 p-4">
                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#5B9BD5]">PIPELINE ALERTS</p>
                <ul className="mt-2.5 space-y-2 text-xs">
                  <li className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-white">
                      <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                      Leak detected - Segment P-07
                    </span>
                    <span className="text-[11px] text-[#DCEAF7]/55">2 min ago</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[#DCEAF7]">
                      <span className="h-2 w-2 rounded-full bg-[#5B9BD5]" />
                      Tank 01 refilled to 78%
                    </span>
                    <span className="text-[11px] text-[#DCEAF7]/55">14 min ago</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[#DCEAF7]">
                      <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                      Water quality within range
                    </span>
                    <span className="text-[11px] text-[#DCEAF7]/55">1h ago</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0B2545]/60 p-4">
                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#5B9BD5]">FLOW · LAST 12 H</p>
                <div className="mt-3 flex h-20 items-end gap-1.5" aria-hidden="true">
                  {FLOW_BARS.map((heightPct, idx) => (
                    <div
                      key={idx}
                      className="flex-1 rounded-t-md bg-gradient-to-t from-[#134074] to-[#5B9BD5]"
                      style={{ height: `${heightPct}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
              <span className="text-xs text-[#DCEAF7]/70">Launch role portals:</span>
              <div className="flex flex-wrap gap-2">
                {PORTALS.slice(0, 5).map((portal) => (
                  <Link
                    key={portal.href}
                    href={portal.href}
                    className="inline-flex items-center gap-1 rounded-full border border-[#5B9BD5]/35 bg-[#134074]/70 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#5B9BD5] hover:text-[#071526]"
                  >
                    {portal.label}
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* SCENE 6: BRAND REVEAL */}
        <div
          ref={scene6Ref}
          className={`absolute inset-0 z-30 flex flex-col items-center justify-center px-4 pb-20 pt-20 text-center sm:px-8 ${
            activeScene === 5 ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <div className="relative flex max-w-3xl flex-col items-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#5B9BD5]/45 bg-[#0B2545]/90 shadow-[0_0_50px_rgba(91,155,213,0.3)]">
              <svg viewBox="0 0 36 36" className="h-10 w-10" fill="none" aria-hidden="true">
                <path
                  d="M18 4C18 4 8.5 14.2 8.5 21C8.5 26.25 12.75 30.5 18 30.5C23.25 30.5 27.5 26.25 27.5 21C27.5 14.2 18 4 18 4Z"
                  stroke="#5B9BD5"
                  strokeWidth="2.2"
                  fill="#134074"
                  fillOpacity="0.6"
                />
                <path
                  d="M13 22C14.8 20.1 16.5 23.5 18.4 21.5C20 19.8 21.4 22.4 23 21"
                  stroke="#DCEAF7"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <h2 className="mt-6 font-display text-4xl font-extrabold tracking-[0.18em] text-white sm:text-6xl">
              AQUANEX
            </h2>
            <p className="mt-3 text-base font-medium text-[#DCEAF7] sm:text-xl">
              Every Drop Matters. Every Alert Counts.
            </p>

            <div className="mt-7 grid w-full max-w-2xl grid-cols-2 gap-2.5 sm:grid-cols-3">
              {PORTALS.map((portal) => {
                const Icon = portal.icon;
                return (
                  <Link
                    key={portal.href}
                    href={portal.href}
                    className="group flex items-center justify-between rounded-2xl border border-[#5B9BD5]/30 bg-[#0B2545]/85 px-4 py-3 text-left text-xs font-semibold text-white transition-all hover:border-[#5B9BD5] hover:bg-[#134074]"
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-[#5B9BD5]" />
                      {portal.label}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#DCEAF7]/60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Progress Indicator */}
        <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-40 border-t border-white/[0.06] bg-[#071526]/75 backdrop-blur-md">
          <div className="h-0.5 w-full bg-white/10">
            <div
              ref={progressBarRef}
              className="h-full origin-left bg-gradient-to-r from-[#134074] via-[#5B9BD5] to-[#DCEAF7]"
              style={{ transform: 'scaleX(0.03)' }}
            />
          </div>
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-8">
            <span className="font-mono text-[11px] font-semibold tracking-[0.18em] text-[#DCEAF7]">
              {SCENES[activeScene].id} · {SCENES[activeScene].title}
            </span>
            <div className="flex items-center gap-1.5">
              {SCENES.map((scene, idx) => (
                <button
                  key={scene.id}
                  type="button"
                  aria-label={`Jump to ${scene.title}`}
                  onClick={() => jumpToProgress(scene.targetProgress)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === activeScene ? 'w-7 bg-[#5B9BD5]' : 'w-2 bg-white/25 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
