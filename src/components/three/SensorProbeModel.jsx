'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const PROBE_SPECS = [
  { key: 'pH', x: -0.3, z: 0.14, length: 0.88, delay: 0.0 },
  { key: 'Turbidity', x: 0.04, z: -0.2, length: 0.78, delay: 0.02 },
  { key: 'TDS', x: 0.32, z: 0.12, length: 0.84, delay: 0.04 },
];

/**
 * Scene 2 Probes: Three stainless-steel cylindrical sensor probes (pH, Turbidity, TDS)
 * with glowing aqua gasket rings descending cleanly beneath the retracted monitoring node.
 */
export function SensorProbeModel({ progressRef, isMobile = false }) {
  const groupRef = useRef(null);
  const probeRefs = useRef([]);

  const materials = useMemo(() => {
    return {
      steelBarrel: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#DCEAF7'),
        roughness: 0.16,
        metalness: 0.9,
      }),
      sensorTip: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#134074'),
        roughness: 0.22,
        metalness: 0.82,
      }),
      aquaHighlight: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#5B9BD5'),
        emissive: new THREE.Color('#5B9BD5'),
        emissiveIntensity: 1.75,
        roughness: 0.14,
      }),
      tipRing: new THREE.MeshBasicMaterial({
        color: new THREE.Color('#5B9BD5'),
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      }),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  useFrame((state, delta) => {
    const p = progressRef ? progressRef.current : 0;
    const t = state.clock.elapsedTime;
    const visible = p > 0.14 && p < 0.42;
    if (!groupRef.current) return;

    groupRef.current.visible = visible;
    if (!visible) return;

    const extendMix = THREE.MathUtils.clamp((p - 0.16) / 0.09, 0, 1);
    const exitMix = THREE.MathUtils.clamp((p - 0.33) / 0.08, 0, 1);
    const baseScale = isMobile ? 0.76 : 1.0;

    const targetX = isMobile ? 0.0 : -0.1;
    const targetY = 0.56 - extendMix * 0.96 + exitMix * 3.1;

    groupRef.current.position.x = THREE.MathUtils.lerp(
      groupRef.current.position.x,
      targetX,
      Math.min(1, delta * 6.5)
    );
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      targetY,
      Math.min(1, delta * 6.5)
    );
    groupRef.current.rotation.y += delta * 0.22;
    groupRef.current.scale.setScalar(
      baseScale * (0.42 + extendMix * 0.7) * (1 - exitMix * 0.35)
    );

    PROBE_SPECS.forEach((probe, idx) => {
      const node = probeRefs.current[idx];
      if (!node) return;
      const localMix = THREE.MathUtils.clamp((p - (0.16 + probe.delay)) / 0.08, 0, 1);
      node.position.y = THREE.MathUtils.lerp(0.32, -0.05, localMix);
    });

    materials.aquaHighlight.emissiveIntensity = 1.4 + Math.sin(t * 2.8) * 0.45;
    materials.tipRing.opacity = (0.38 + Math.sin(t * 2.4) * 0.22) * extendMix * (1 - exitMix);
  });

  return (
    <group ref={groupRef} position={[0, 0.56, 0]} visible={false}>
      {PROBE_SPECS.map((probe, idx) => (
        <group
          key={probe.key}
          ref={(el) => {
            probeRefs.current[idx] = el;
          }}
          position={[probe.x, 0, probe.z]}
        >
          <mesh material={materials.aquaHighlight} position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.085, 0.085, 0.065, 24]} />
          </mesh>
          <mesh material={materials.steelBarrel} position={[0, -probe.length * 0.36, 0]}>
            <cylinderGeometry args={[0.058, 0.048, probe.length, 24]} />
          </mesh>
          <mesh
            material={materials.aquaHighlight}
            position={[0, -probe.length * 0.78, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <torusGeometry args={[0.062, 0.012, 10, 28]} />
          </mesh>
          <mesh material={materials.sensorTip} position={[0, -probe.length * 0.89, 0]}>
            <sphereGeometry args={[0.052, 18, 18]} />
          </mesh>
          <mesh
            material={materials.tipRing}
            position={[0, -probe.length * 0.91, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.095, 0.135, 28]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
