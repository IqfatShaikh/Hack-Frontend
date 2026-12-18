'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Lightweight instanced water particles streaming left-to-right inside the glass pipeline.
 * Disposes geometry and material on unmount for clean WebGL memory management.
 */
export function WaterParticles({ count = 64 }) {
  const meshRef = useRef(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const items = [];
    for (let i = 0; i < count; i += 1) {
      items.push({
        xOffset: (i / count) * 6.0 - 1.5,
        yOffset: (((i * 37) % 100) / 100 - 0.5) * 0.38 - 0.18,
        zOffset: (((i * 53) % 100) / 100 - 0.5) * 0.36,
        speed: 0.95 + ((i * 19) % 10) * 0.08,
        scale: 0.55 + ((i * 13) % 7) * 0.1,
      });
    }
    return items;
  }, [count]);

  const { geometry, material } = useMemo(() => {
    return {
      geometry: new THREE.SphereGeometry(0.026, 8, 8),
      material: new THREE.MeshBasicMaterial({
        color: new THREE.Color('#DCEAF7'),
        transparent: true,
        opacity: 0.85,
      }),
    };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const wrappedX = ((p.xOffset + t * p.speed + 1.5) % 6.0) - 1.5;
      dummy.position.set(wrappedX, p.yOffset, p.zOffset);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[geometry, material, count]} />;
}
