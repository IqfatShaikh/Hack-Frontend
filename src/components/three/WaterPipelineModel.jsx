'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Scene 4 Smart Infrastructure (matched directly to frames 00:12–00:19):
 * Left translucent cylindrical overhead Tank 01 with filling aqua water level (32% -> 78%)
 * connected smoothly into a horizontal transparent glass main pipeline spanning right.
 */
export function WaterPipelineModel({ progressRef, isMobile = false, children }) {
  const rootRef = useRef(null);
  const waterFillRef = useRef(null);

  const materials = useMemo(() => {
    return {
      glassTank: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#DCEAF7'),
        roughness: 0.1,
        metalness: 0.08,
        transparent: true,
        opacity: 0.22,
        transmission: 0.55,
      }),
      tankRim: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#5B9BD5'),
        emissive: new THREE.Color('#134074'),
        emissiveIntensity: 0.85,
        roughness: 0.2,
      }),
      waterVolume: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#134074'),
        emissive: new THREE.Color('#5B9BD5'),
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.78,
        roughness: 0.15,
      }),
      glassPipe: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#DCEAF7'),
        roughness: 0.12,
        metalness: 0.08,
        transparent: true,
        opacity: 0.18,
      }),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  useFrame((_, delta) => {
    const p = progressRef ? progressRef.current : 0;
    const visible = p > 0.49 && p < 0.78;
    if (!rootRef.current) return;

    rootRef.current.visible = visible;
    if (!visible) return;

    const enterMix = THREE.MathUtils.clamp((p - 0.51) / 0.06, 0, 1);
    const exitMix = THREE.MathUtils.clamp((p - 0.71) / 0.06, 0, 1);
    const infraMix = THREE.MathUtils.clamp((p - 0.53) / 0.19, 0, 1);

    // Lateral pan along pipeline matching reference horizontal camera travel
    const panX = isMobile ? -infraMix * 1.1 : -infraMix * 2.1;
    rootRef.current.position.x = THREE.MathUtils.lerp(
      rootRef.current.position.x,
      panX,
      Math.min(1, delta * 6)
    );
    rootRef.current.scale.setScalar((isMobile ? 0.76 : 1) * (0.78 + enterMix * 0.22) * (1 - exitMix * 0.2));

    // Animated water column rising inside Tank 01 (0.32 -> 0.78)
    const fillLevel = THREE.MathUtils.lerp(0.32, 0.78, THREE.MathUtils.clamp(infraMix * 1.45, 0, 1));
    if (waterFillRef.current) {
      waterFillRef.current.scale.y = fillLevel;
      waterFillRef.current.position.y = -0.82 + fillLevel * 0.82;
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.04, 0]} visible={false}>
      {/* Left Cylindrical Overhead Tank 01 */}
      <group position={[-1.95, 0.02, 0]}>
        <mesh material={materials.glassTank}>
          <cylinderGeometry args={[0.92, 0.92, 1.82, 36, 1, true]} />
        </mesh>
        <mesh material={materials.tankRim} position={[0, 0.91, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.92, 0.022, 10, 48]} />
        </mesh>
        <mesh material={materials.tankRim} position={[0, -0.91, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.92, 0.022, 10, 48]} />
        </mesh>
        {/* Inner water level volume */}
        <mesh ref={waterFillRef} material={materials.waterVolume} position={[0, -0.45, 0]}>
          <cylinderGeometry args={[0.88, 0.88, 1.68, 32]} />
        </mesh>
      </group>

      {/* Horizontal Glass Distribution Pipe connecting Tank 01 rightwards */}
      <mesh material={materials.glassPipe} position={[1.45, -0.18, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.3, 0.3, 6.2, 28, 1, true]} />
      </mesh>

      {children}
    </group>
  );
}
