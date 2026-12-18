'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { prefersReducedMotion } from '../animations/gsapConfig.js';

class CanvasErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

/**
 * Shared performance-guarded Three.js Canvas boundary.
 * Renders a single direct WebGL context after hydration (no throwaway probe context),
 * fails silently without overlapping fallback shapes if WebGL is disabled, and pauses off-screen.
 */
export function WebGLCanvasWrapper({
  children,
  camera = { position: [0, 0.25, 4.55], fov: 42 },
  className = '',
}) {
  const hostRef = useRef(null);
  const [canMountCanvas, setCanMountCanvas] = useState(false);
  const [inView, setInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const hasWebGLApi =
      typeof window !== 'undefined' &&
      ('WebGL2RenderingContext' in window || 'WebGLRenderingContext' in window);
    setCanMountCanvas(hasWebGLApi);
    setReducedMotion(prefersReducedMotion());

    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  if (!canMountCanvas) {
    return <div ref={hostRef} className={className} />;
  }

  return (
    <div ref={hostRef} className={className}>
      <CanvasErrorBoundary>
        <Canvas
          dpr={[1, 1.75]}
          camera={camera}
          frameloop={inView && !reducedMotion ? 'always' : 'demand'}
          gl={{
            antialias: true,
            alpha: true,
            failIfMajorPerformanceCaveat: false,
            powerPreference: 'default',
          }}
        >
          <ambientLight intensity={1.15} color="#DCEAF7" />
          <directionalLight position={[4, 6, 5]} intensity={1.75} color="#FFFFFF" />
          <directionalLight position={[-4, -2, -3]} intensity={0.7} color="#5B9BD5" />
          {children}
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
