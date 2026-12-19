'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Droplets,
  Gauge,
  Layers,
  Pause,
  Play,
  Radio,
  ShieldCheck,
  Waves,
  Wrench,
} from 'lucide-react';
import { ensureGsapPlugins, gsap, prefersReducedMotion, ScrollTrigger } from '../animations/gsapConfig.js';
import { RealWaterVideoBackdrop } from '../hero/RealWaterVideoBackdrop.jsx';
import { WebGLCanvasWrapper } from '../three/WebGLCanvasWrapper.jsx';
import { IndustrialPipelineModel } from './IndustrialPipelineModel.jsx';

const INFRA_SCENES = [
  {
    id: 'pipeline',
    step: 2,
    tag: 'Scene 2 · Industrial Pipeline',
    title: 'Engineered Municipal Transmission Hardware',
    summary:
      'Brushed ductile-steel mains joined by 8-bolt mechanical flanges, cast-iron isolation gate valves, sight-glass inspection bays, and clamp-on AQUANEX sensor collars.',
    specs: [
      'Ductile Steel Mainline (DN 450)',
      '8-Bolt Mechanical Flange Couplings',
      'Spoked Isolation Gate Valve',
      'Clamp-On Telemetry & Pressure Manifold',
    ],
  },
  {
    id: 'flow',
    step: 3,
    tag: 'Scene 3 · Continuous Water Flow',
    title: 'Verified Physical Flow Across Distribution Spans',
    summary:
      'Continuous water velocity inside the transmission main is verified through mechanical flow sensors and inline sight-glass inspection points.',
    specs: [
      'Real-Time Velocity Baseline Monitoring',
      'Non-Intrusive Acoustic Clamp Sensing',
      'Pressure Differential Balance Across Zones',
    ],
  },
  {
    id: 'sensors',
    step: 4,
    tag: 'Scene 4 · Smart Sensor Monitoring',
    title: 'Restrained Six-Point Telemetry Oversight',
    summary:
      'Each monitoring node tracks water quality and hydraulic stability without visual clutter, surfacing abnormalities early to locality engineers.',
    specs: [
      'pH, TDS & Turbidity Threshold Tracking',
      'Flow Rate & Overhead Reserve Percentage',
      'Continuous Node Heartbeat & Health Flagging',
    ],
  },
  {
    id: 'leakage',
    step: 5,
    tag: 'Scene 5 · Leakage Detection & Dispatch',
    title: 'Controlled Anomaly Detection Through Repair Verification',
    summary:
      'When a flange gasket develops hairline seepage, localized pressure variance and citizen reports trigger rapid valve isolation and Ground Team dispatch.',
    specs: [
      '1. Pressure & Acoustic Variance Flagged',
      '2. Locality Citizen Complaint Correlated',
      '3. Locality Head Assigns Ground Team Unit',
      '4. Valve Isolated, Gasket Sealed & Verified',
    ],
  },
];

const DEMO_SENSOR_METRICS = [
  { label: 'pH', value: '7.2 pH', note: 'Nominal range 6.5–8.5', status: 'Nominal' },
  { label: 'TDS', value: '312 ppm', note: 'Dissolved solids (< 500 ppm)', status: 'Nominal' },
  { label: 'Turbidity', value: '1.8 NTU', note: 'Clarity index (< 5.0 NTU)', status: 'Nominal' },
  { label: 'Water Flow', value: '148.4 L/s', note: 'Mainline throughput', status: 'Steady' },
  { label: 'Water Level', value: '78 %', note: 'Zone reservoir reserve', status: 'Nominal' },
  { label: 'Sensor Status', value: 'Online', note: 'Demo node AQX-SENS-IND-001', status: 'Active' },
];

/**
 * AQUANEX Phase C – Smart Water Infrastructure:
 * Transitions smoothly from Phase B water visuals into an industrial steel pipeline showcase,
 * real flowing water footage, restrained 6-parameter demonstration telemetry, and controlled
 * flange leakage detection workflow.
 */
export function PhaseCSmartInfrastructure() {
  const transitionRef = useRef(null);
  const transitionVideoRef = useRef(null);
  const stageContainerRef = useRef(null);
  const chapterRefs = useRef([]);
  const progressRef = useRef(0.25);

  const [activeScene, setActiveScene] = useState(2);
  const [leakSimulated, setLeakSimulated] = useState(false);
  const [flowVideoPaused, setFlowVideoPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [flowMediaWrapRef, setFlowMediaWrapRef] = useState(null);

  useEffect(() => {
    setReducedMotion(prefersReducedMotion());
    const updateSize = () => setIsMobile(window.innerWidth < 1024);
    updateSize();
    window.addEventListener('resize', updateSize, { passive: true });
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) {
      return undefined;
    }

    ensureGsapPlugins();

    const ctx = gsap.context(() => {
      if (transitionRef.current && transitionVideoRef.current) {
        gsap.fromTo(
          transitionVideoRef.current,
          { scale: 1 },
          {
            scale: 1.1,
            ease: 'none',
            scrollTrigger: {
              trigger: transitionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      if (transitionRef.current) {
        const tCards = transitionRef.current.querySelectorAll('[data-transition-card]');
        if (tCards.length) {
          gsap.from(tCards, {
            y: 22,
            opacity: 0,
            duration: 0.65,
            stagger: 0.09,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: transitionRef.current,
              start: 'top 76%',
              once: true,
            },
          });
        }
      }

      if (stageContainerRef.current) {
        const metricCards = stageContainerRef.current.querySelectorAll('[data-metric-card]');
        if (metricCards.length) {
          gsap.from(metricCards, {
            y: 20,
            opacity: 0,
            duration: 0.6,
            stagger: 0.06,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: metricCards[0],
              start: 'top 86%',
              once: true,
            },
          });
        }

        ScrollTrigger.create({
          trigger: stageContainerRef.current,
          start: 'top 70%',
          end: 'bottom 30%',
          scrub: true,
          onUpdate: (self) => {
            progressRef.current = self.progress;
          },
        });
      }

      chapterRefs.current.forEach((chapterEl, idx) => {
        if (!chapterEl) return;
        const stepNumber = INFRA_SCENES[idx]?.step ?? 2;
        ScrollTrigger.create({
          trigger: chapterEl,
          start: 'top 58%',
          end: 'bottom 42%',
          onEnter: () => {
            setActiveScene(stepNumber);
            if (stepNumber === 5) setLeakSimulated(true);
            else if (stepNumber <= 3) setLeakSimulated(false);
          },
          onEnterBack: () => {
            setActiveScene(stepNumber);
            if (stepNumber === 5) setLeakSimulated(true);
            else if (stepNumber <= 3) setLeakSimulated(false);
          },
        });
      });
    }, stageContainerRef);

    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, []);

  const toggleFlowPlayback = () => {
    const video = flowMediaWrapRef?.querySelector('video');
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setFlowVideoPaused(false);
    } else {
      video.pause();
      setFlowVideoPaused(true);
    }
  };

  const handleSelectScene = (sceneStep) => {
    setActiveScene(sceneStep);
    setLeakSimulated(sceneStep === 5);
  };

  return (
    <div ref={stageContainerRef} className="w-full max-w-full overflow-x-clip bg-white text-[#0B2545]">
      {/* SCENE 1 – SMOOTH WATER SURFACE TO INFRASTRUCTURE TRANSITION */}
      <section
        id="water-transition"
        ref={transitionRef}
        className="relative w-full scroll-mt-16 overflow-hidden bg-[#0B2545] py-16 text-white sm:py-24"
      >
        <div
          ref={transitionVideoRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden will-change-transform"
        >
          <RealWaterVideoBackdrop
            src="/media/water-flow.mp4"
            poster="/media/water-flow-poster.jpg"
            overlayClassName="bg-gradient-to-b from-[#0B2545] via-[#0B2545]/70 to-[#0B2545]"
          />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#5B9BD5]/40 bg-[#134074]/85 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#DCEAF7]">
              <Waves className="h-3.5 w-3.5 text-[#5B9BD5]" />
              Scene 1 · Surface Intake to Underground Mains
            </span>
            <h2 className="font-display text-2xl font-semibold leading-[1.16] tracking-[-0.025em] text-white sm:text-[2.25rem]">
              From Open Catchment Surface Into Monitored Distribution Mains
            </h2>
            <p className="max-w-2xl font-sans text-[15px] leading-[1.68] text-[#DCEAF7]/85 sm:text-base">
              Moving below the reservoir surface, municipal treated water enters pressurized ductile-steel
              pipelines equipped with flange couplings, gate valves, and continuous AQUANEX sensor oversight.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div
              data-transition-card
              className="rounded-2xl border border-white/15 bg-[#071526]/75 p-5 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-[#5B9BD5]/50"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B9BD5]">
                Intake &amp; Treatment
              </p>
              <p className="mt-1.5 font-display text-sm font-semibold text-white">Clarified Reservoir Supply</p>
              <p className="mt-1 text-xs text-[#DCEAF7]/80">
                Gravity-fed basins stabilized before transmission pumping.
              </p>
            </div>
            <div
              data-transition-card
              className="rounded-2xl border border-white/15 bg-[#071526]/75 p-5 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-[#5B9BD5]/50"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B9BD5]">
                Transmission Network
              </p>
              <p className="mt-1.5 font-display text-sm font-semibold text-white">Flanged Steel Mains</p>
              <p className="mt-1 text-xs text-[#DCEAF7]/80">
                Continuous pressure control across locality zone isolation valves.
              </p>
            </div>
            <div
              data-transition-card
              className="rounded-2xl border border-white/15 bg-[#071526]/75 p-5 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-[#5B9BD5]/50"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B9BD5]">
                Field Intelligence
              </p>
              <p className="mt-1.5 font-display text-sm font-semibold text-white">Early Seepage Localization</p>
              <p className="mt-1 text-xs text-[#DCEAF7]/80">
                Clamp-on sensors and citizen logs coordinate targeted repairs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SCENES 2–5 – INDUSTRIAL PIPELINE, CONTINUOUS FLOW, SENSORS & LEAKAGE DETECTION */}
      <section
        id="infrastructure"
        className="relative scroll-mt-16 border-b border-[#B7C8E1] bg-gradient-to-b from-[#0B2545] via-[#0F3159] to-[#DCEAF7]/35 py-14 sm:py-20"
      >
        <div id="features" className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/15 pb-6 lg:flex-row lg:items-end">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5B9BD5]">
                <Layers className="h-3.5 w-3.5" />
                Smart Water Infrastructure Walkthrough
              </span>
              <h2 className="mt-2 font-display text-2xl font-semibold leading-[1.16] tracking-[-0.025em] text-white sm:text-[2.1rem]">
                Industrial Pipeline Inspection, Telemetry &amp; Leakage Response
              </h2>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              {INFRA_SCENES.map((scene) => {
                const selected = activeScene === scene.step;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => handleSelectScene(scene.step)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? 'bg-[#5B9BD5] text-[#0B2545] shadow-xs'
                        : 'border border-white/20 bg-[#134074]/70 text-[#DCEAF7] hover:border-[#5B9BD5]'
                    }`}
                  >
                    {scene.step}. {scene.id.charAt(0).toUpperCase() + scene.id.slice(1)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sticky Split Stage (Desktop) / Stacked Clean Cards (Mobile) */}
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
            {/* LEFT: Grounded 3D Industrial Steel Pipeline + Live Controls */}
            <div className="w-full min-w-0 lg:sticky lg:top-24 lg:col-span-7">
              <div className="overflow-hidden rounded-3xl border border-[#5B9BD5]/35 bg-[#071526] shadow-2xl">
                {/* Engineering Stage Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0B2545]/95 px-4 py-3 text-xs">
                  <div className="flex items-center gap-2 text-[#DCEAF7]">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        leakSimulated ? 'bg-amber-400' : 'bg-[#5B9BD5]'
                      }`}
                    />
                    <span className="font-semibold">
                      {leakSimulated
                        ? 'Anomaly Simulation · Flange Joint B Seepage'
                        : 'Industrial Steel Transmission Main · Nominal'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !leakSimulated;
                      setLeakSimulated(next);
                      setActiveScene(next ? 5 : 2);
                    }}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      leakSimulated
                        ? 'border border-amber-400/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                        : 'border border-[#5B9BD5]/40 bg-[#134074] text-[#DCEAF7] hover:bg-[#5B9BD5] hover:text-[#0B2545]'
                    }`}
                  >
                    {leakSimulated ? 'Reset Flange Seal' : 'Simulate Joint Leak Check'}
                  </button>
                </div>

                {/* Interactive Three.js Industrial Pipeline Viewport */}
                <div className="relative h-[290px] w-full bg-gradient-to-b from-[#081A30] via-[#0B2545] to-[#071526] sm:h-[380px]">
                  <WebGLCanvasWrapper
                    camera={{ position: [0, 0.36, 4.9], fov: 38 }}
                    className="h-full w-full"
                  >
                    <IndustrialPipelineModel
                      progressRef={progressRef}
                      activeScene={activeScene}
                      leakActive={leakSimulated}
                      reducedMotion={reducedMotion}
                      isMobile={isMobile}
                    />
                  </WebGLCanvasWrapper>
                </div>

                {/* Unobstructed Engineering Hardware & Pressure Readout Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#071526] px-4 py-2.5 text-[11px] text-[#DCEAF7]/85">
                  <span>Gate Valve · Sight-Glass Cutaway · Bolted Flange B · Clamp Sensor</span>
                  <span className="font-mono text-[11px] text-white">
                    {leakSimulated ? 'Demo Pressure: 3.1 bar (Drop)' : 'Demo Pressure: 4.2 bar (Nominal)'}
                  </span>
                </div>

                {/* Scene 3 Authentic Water Flow Strip beneath 3D Viewport */}
                <div className="grid grid-cols-1 border-t border-white/10 bg-[#0B2545]/95 sm:grid-cols-12">
                  <div
                    ref={setFlowMediaWrapRef}
                    className="relative h-36 overflow-hidden border-b border-white/10 sm:col-span-5 sm:h-auto sm:border-b-0 sm:border-r"
                  >
                    <RealWaterVideoBackdrop
                      src="/media/water-flow.mp4"
                      poster="/media/water-flow-poster.jpg"
                      overlayClassName="bg-gradient-to-r from-[#071526]/55 via-transparent to-[#071526]/55"
                    />
                    <div className="relative z-10 flex h-full items-start justify-between p-3">
                      <span className="rounded-full border border-white/20 bg-[#071526]/80 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#DCEAF7]">
                        REAL WATER FLOW FOOTAGE
                      </span>
                      <button
                        type="button"
                        onClick={toggleFlowPlayback}
                        aria-label={flowVideoPaused ? 'Play water flow video' : 'Pause water flow video'}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-[#071526]/80 text-[#DCEAF7] transition hover:border-[#5B9BD5] hover:text-white"
                      >
                        {flowVideoPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-2 p-4 sm:col-span-7">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                        <Droplets className="h-3.5 w-3.5 text-[#5B9BD5]" />
                        Continuous Inline Water Movement
                      </span>
                      <span className="rounded-full bg-[#134074] px-2 py-0.5 text-[10px] font-semibold text-[#DCEAF7]">
                        Demo Flow · 148.4 L/s
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#DCEAF7]/80">
                      Real stock surface movement paired with the 3D steel cutaway sight-glass illustrates
                      pressurized flow without artificial glowing particle clouds.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: Scroll-Triggered Scene Narrative Cards (Scenes 2, 3, 4, 5) */}
            <div className="w-full min-w-0 space-y-5 lg:col-span-5">
              {INFRA_SCENES.map((scene, idx) => {
                const isActive = activeScene === scene.step;
                const isLeakScene = scene.step === 5;
                return (
                  <article
                    key={scene.id}
                    ref={(el) => {
                      chapterRefs.current[idx] = el;
                    }}
                    onClick={() => handleSelectScene(scene.step)}
                    className={`cursor-pointer rounded-3xl border p-5 transition sm:p-6 ${
                      isActive
                        ? isLeakScene && leakSimulated
                          ? 'border-amber-400/70 bg-white shadow-xl'
                          : 'border-[#5B9BD5] bg-white shadow-xl'
                        : 'border-[#B7C8E1] bg-white/95 hover:border-[#5B9BD5]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
                          isLeakScene && leakSimulated
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-[#DCEAF7] text-[#134074]'
                        }`}
                      >
                        {isLeakScene ? (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        ) : scene.step === 4 ? (
                          <Activity className="h-3.5 w-3.5" />
                        ) : (
                          <Wrench className="h-3.5 w-3.5" />
                        )}
                        {scene.tag}
                      </span>
                      {isActive && (
                        <span className="text-[11px] font-semibold text-[#134074]">Active View</span>
                      )}
                    </div>

                    <h3 className="mt-3 font-display text-lg font-bold text-[#0B2545] sm:text-xl">
                      {scene.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#38485D] sm:text-sm">
                      {scene.summary}
                    </p>

                    <ul className="mt-4 space-y-2 border-t border-[#DCEAF7] pt-3">
                      {scene.specs.map((spec) => (
                        <li key={spec} className="flex items-start gap-2 text-xs text-[#0B2545]">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#134074]" />
                          <span>{spec}</span>
                        </li>
                      ))}
                    </ul>

                    {isLeakScene && (
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#DCEAF7] pt-3">
                        <Link
                          href="/citizen/report-issue"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#134074]"
                        >
                          Report Leakage
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href="/ground-team"
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#B7C8E1] bg-white px-4 py-2 text-xs font-semibold text-[#0B2545] transition hover:border-[#134074]"
                        >
                          Ground Team Portal
                        </Link>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>

          {/* SCENE 4 – RESTRAINED SMART SENSOR MONITORING PANEL (#monitoring) */}
          <div
            id="monitoring"
            className="mt-12 scroll-mt-20 rounded-3xl border border-[#B7C8E1] bg-white p-6 shadow-md sm:p-8"
          >
            <div className="flex flex-col justify-between gap-4 border-b border-[#DCEAF7] pb-5 md:flex-row md:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCEAF7] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#134074]">
                  <Radio className="h-3.5 w-3.5" />
                  Scene 4 · Smart Sensor Monitoring Matrix
                </span>
                <h3 className="mt-2 font-display text-xl font-bold text-[#0B2545] sm:text-2xl">
                  Water Quality, Flow &amp; Hydraulic Threshold Oversight
                </h3>
              </div>

              <div className="inline-flex items-center gap-2 rounded-xl border border-[#B7C8E1] bg-[#DCEAF7]/45 px-3.5 py-2 text-xs font-semibold text-[#134074]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#134074]" />
                <span>Illustrative Demonstration Values (Not Live Sensor Stream)</span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {DEMO_SENSOR_METRICS.map((metric) => (
                <div
                  key={metric.label}
                  data-metric-card
                  className="flex flex-col justify-between rounded-2xl border border-[#B7C8E1] bg-[#F8FBFE] p-4 transition-all duration-300 hover:-translate-y-1 hover:border-[#2E7CF6]/50 hover:bg-white hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#38485D]">
                      {metric.label}
                    </span>
                    <span className="rounded-full border border-[#5B9BD5]/40 bg-[#DCEAF7]/70 px-2.5 py-0.5 text-[10px] font-bold text-[#134074]">
                      {metric.status} · Demo
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <p className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-[#0B2545]">{metric.value}</p>
                    <Gauge className="h-4 w-4 text-[#5B9BD5]" />
                  </div>
                  <p className="mt-1.5 text-xs text-[#38485D]">{metric.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
