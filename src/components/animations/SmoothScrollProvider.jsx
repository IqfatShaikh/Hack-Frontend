'use client';

import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { ensureGsapPlugins, gsap, prefersReducedMotion, ScrollTrigger } from './gsapConfig.js';

/**
 * Coordinates Lenis smooth scrolling cleanly with GSAP ScrollTrigger on the landing page,
 * automatically bypassing smooth wheel interpolation when reduced motion is preferred.
 */
export function SmoothScrollProvider({ children }) {
  const lenisRef = useRef(null);

  useEffect(() => {
    ensureGsapPlugins();

    if (prefersReducedMotion()) {
      return undefined;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;

    const onLenisScroll = () => ScrollTrigger.update();
    lenis.on('scroll', onLenisScroll);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.off('scroll', onLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
      ScrollTrigger.refresh();
    };
  }, []);

  return children;
}
