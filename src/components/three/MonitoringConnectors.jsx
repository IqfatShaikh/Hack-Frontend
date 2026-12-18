'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const CONNECTOR_X = [-0.4, 1.05, 2.55, 3.85]; // Index 2 marks Segment P-07

/**
 * Pipeline monitoring flange connectors highlighting Segment P-07 in warm amber glow
 * when scroll traverses the pipe anomaly zone (matching frames 00:17–00:19).
 */
export function MonitoringConnectors({ progressRef }) {
  const alertRingRef = useRef(null);

  const materials = useMemo(() => {
    return {
      darkFlange: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#13243B'),
        roughness: 0.25,
        metalness: 0.85,
      }),
      leakRing: new THREE.MeshBasicMaterial({
        color: new THREE.Color('#F59E0B'),
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
      }),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  useFrame((state) => {
    const p = progressRef ? progressRef.current : 0;
    const t = state.clock.elapsedTime;
    const leakActive = p > 0.62 && p < 0.76;

    if (alertRingRef.current) {
      alertRingRef.current.visible = leakActive;
      const pulse = 1 + (Math.sin(t * 4.2) + 1) * 0.14;
      alertRingRef.current.scale.set(pulse, pulse, 1);
      materials.leakRing.opacity = leakActive ? 0.55 + Math.sin(t * 4.2) * 0.3 : 0;
    }
  });

  return (
    <group>
      {CONNECTOR_X.map((x, idx) => (
        <group key={x} position={[x, -0.18, 0]}>
          <mesh material={materials.darkFlange} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.36, 0.36, 0.12, 28]} />
          </mesh>
          {idx === 2 && (
            <mesh ref={alertRingRef} material={materials.leakRing} rotation={[0, Math.PI / 2, 0]} visible={false}>
              <ringGeometry args={[0.38, 0.52, 36]} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}
