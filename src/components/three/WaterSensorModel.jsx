'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Scene 1 & 2 Smart Water Node (matched directly to the reference video):
 * Matte dark-obsidian cylindrical upper body with rounded dome bevel, glowing aqua top LED halo,
 * slim telemetry antenna with aqua beacon tip, machined waist neck, and retractable lower probe shroud.
 */
export function WaterSensorModel({ progressRef, scrollProgress = 0, isMobile = false }) {
  const rootRef = useRef(null);
  const shroudRef = useRef(null);
  const haloRef = useRef(null);
  const entryMixRef = useRef(0);

  const materials = useMemo(() => {
    return {
      darkAnodized: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#09131F'),
        roughness: 0.22,
        metalness: 0.88,
      }),
      collarMetal: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#182B42'),
        roughness: 0.18,
        metalness: 0.92,
      }),
      aquaGlow: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#5B9BD5'),
        emissive: new THREE.Color('#5B9BD5'),
        emissiveIntensity: 1.55,
        roughness: 0.14,
      }),
      beaconCore: new THREE.MeshBasicMaterial({
        color: new THREE.Color('#DCEAF7'),
      }),
      navyRim: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#134074'),
        roughness: 0.28,
        metalness: 0.76,
      }),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  useFrame((state, delta) => {
    const p = progressRef ? progressRef.current : scrollProgress;
    const t = state.clock.elapsedTime;
    const baseScale = isMobile ? 0.74 : 0.96;

    entryMixRef.current = THREE.MathUtils.lerp(entryMixRef.current, 1, Math.min(1, delta * 3.4));

    const visible = p < 0.42;
    if (rootRef.current) {
      rootRef.current.visible = visible;
      if (!visible) return;

      // Scene 1 -> Scene 2 smooth lift to reveal probe cluster underneath
      const s2Mix = THREE.MathUtils.clamp((p - 0.14) / 0.1, 0, 1);
      const exitMix = THREE.MathUtils.clamp((p - 0.33) / 0.08, 0, 1);
      const introOffset = (1 - entryMixRef.current) * 0.35;

      const targetY =
        0.04 +
        introOffset +
        Math.sin(t * 1.15) * 0.032 +
        s2Mix * (isMobile ? 0.9 : 1.02) +
        exitMix * 3.1;
      const targetX = s2Mix * (isMobile ? 0.0 : -0.1);
      const scrollScale = 1 + THREE.MathUtils.clamp(p / 0.18, 0, 1) * 0.16;
      const targetScale = baseScale * scrollScale * (1 - exitMix * 0.35);

      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        targetY,
        Math.min(1, delta * 6.5)
      );
      rootRef.current.position.x = THREE.MathUtils.lerp(
        rootRef.current.position.x,
        targetX,
        Math.min(1, delta * 6.5)
      );
      rootRef.current.rotation.y += delta * 0.22;
      rootRef.current.scale.setScalar(
        THREE.MathUtils.lerp(rootRef.current.scale.x, targetScale, Math.min(1, delta * 6.5))
      );
    }

    if (shroudRef.current) {
      const revealProbes = THREE.MathUtils.clamp((p - 0.16) / 0.09, 0, 1);
      shroudRef.current.scale.y = THREE.MathUtils.lerp(1, 0.36, revealProbes);
      shroudRef.current.position.y = THREE.MathUtils.lerp(-0.76, -0.44, revealProbes);
    }

    if (haloRef.current) {
      materials.aquaGlow.emissiveIntensity = 1.25 + Math.sin(t * 2.4) * 0.32;
    }
  });

  return (
    <group ref={rootRef} position={[0, 0.38, 0]}>
      {/* Upper Cylindrical Anodized Sensor Head */}
      <mesh material={materials.darkAnodized} position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.7, 0.72, 0.94, 44]} />
      </mesh>

      {/* Rounded Dome Top Cap */}
      <mesh material={materials.darkAnodized} position={[0, 1.03, 0]}>
        <sphereGeometry args={[0.7, 44, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>

      {/* Glowing Aqua LED Halo Ring along Top Rim */}
      <mesh
        ref={haloRef}
        material={materials.aquaGlow}
        position={[0, 1.03, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[0.65, 0.02, 14, 56]} />
      </mesh>

      {/* Subtle Front Status Dot Indicator */}
      <mesh material={materials.beaconCore} position={[0, 0.62, 0.715]}>
        <sphereGeometry args={[0.024, 14, 14]} />
      </mesh>

      {/* Mid Aqua Sensor Divider Ring */}
      <mesh material={materials.navyRim} position={[0, 0.09, 0]}>
        <cylinderGeometry args={[0.715, 0.715, 0.04, 44]} />
      </mesh>

      {/* Narrow Metallic Waist Neck */}
      <mesh material={materials.collarMetal} position={[0, -0.14, 0]}>
        <cylinderGeometry args={[0.35, 0.35, 0.44, 32]} />
      </mesh>

      {/* Subtle Aqua Collar Accent on Neck */}
      <mesh material={materials.aquaGlow} position={[0, -0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.36, 0.015, 10, 36]} />
      </mesh>

      {/* Lower Protective Cylindrical Bay Shroud */}
      <mesh ref={shroudRef} material={materials.darkAnodized} position={[0, -0.76, 0]}>
        <cylinderGeometry args={[0.62, 0.62, 0.86, 44]} />
      </mesh>

      {/* Top Left Telemetry Antenna + Glowing Aqua Beacon Tip */}
      <mesh material={materials.collarMetal} position={[-0.28, 1.38, 0.08]}>
        <cylinderGeometry args={[0.022, 0.03, 0.46, 16]} />
      </mesh>
      <mesh material={materials.aquaGlow} position={[-0.28, 1.65, 0.08]}>
        <sphereGeometry args={[0.046, 18, 18]} />
      </mesh>
      <mesh material={materials.beaconCore} position={[-0.28, 1.65, 0.08]}>
        <sphereGeometry args={[0.024, 12, 12]} />
      </mesh>
    </group>
  );
}
