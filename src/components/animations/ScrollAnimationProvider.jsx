'use client';

import { useEffect } from 'react';
import { ensureGsapPlugins, ScrollTrigger } from './gsapConfig.js';

/**
 * Initializes GSAP ScrollTrigger safely inside Next.js App Router client boundaries
 * and cleans up active triggers cleanly on route navigation or unmount.
 */
export function ScrollAnimationProvider({ children }) {
  useEffect(() => {
    ensureGsapPlugins();

    const refreshHandle = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    const onResize = () => {
      ScrollTrigger.refresh();
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.cancelAnimationFrame(refreshHandle);
      window.removeEventListener('resize', onResize);
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  return children;
}
