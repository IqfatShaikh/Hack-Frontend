'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const INNER_SPECKS = [
  { base: [-0.18, -0.15, 0.12], speed: 0.9, phase: 0.0 },
  { base: [0.2, 0.08, -0.1], speed: 1.15, phase: 1.2 },
  { base: [-0.08, 0.22, 0.16], speed: 0.85, phase: 2.1 },
  { base: [0.14, -0.25, 0.18], speed: 1.05, phase: 3.4 },
  { base: [-0.22, 0.02, -0.15], speed: 1.25, phase: 4.5 },
  { base: [0.05, -0.05, 0.24], speed: 0.95, phase: 5.2 },
];

/**
 * Scene 3 Water Droplet: Refractive translucent water drop with aqua-blue rim,
 * suspended particles, smooth rotation, and gentle exit into Smart Infrastructure.
 */
export function WaterDropletModel({ progressRef, isMobile = false }) {
  const groupRef = useRef(null);
  const ringRef = useRef(null);
  const speckRefs = useRef([]);

  const { dropletGeo, dropletMat, rimGeo, rimMat, speckGeo, speckMat, ringGeo, ringMat } =
    useMemo(() => {
      const points = [];
      const height = 1.9;
      const segments = 28;
      for (let i = 0; i <= segments; i += 1) {
        const t = i / segments;
        const y = (t - 0.36) * height;
        const radius = Math.sin(Math.pow(1 - t, 0.86) * Math.PI) * 0.72 * (1 - t * 0.14);
        points.push(new THREE.Vector2(Math.max(0.001, radius), y));
      }
      const dGeo = new THREE.LatheGeometry(points, 40);
      dGeo.computeVertexNormals();

      const dMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#5B9BD5'),
        emissive: new THREE.Color('#134074'),
        emissiveIntensity: 0.24,
        roughness: 0.05,
        metalness: 0.06,
        transmission: 0.76,
        thickness: 1.05,
        ior: 1.333,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.94,
      });

      const rGeo = dGeo.clone();
      const rEdgeMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#5B9BD5'),
        transparent: true,
        opacity: 0.2,
        side: THREE.BackSide,
      });

      const sGeo = new THREE.SphereGeometry(0.028, 12, 12);
      const sMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#DCEAF7'),
        transparent: true,
        opacity: 0.88,
      });

      const ringGeometry = new THREE.RingGeometry(0.95, 1.04, 44);
      const ringMaterial = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#5B9BD5'),
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
      });

      return {
        dropletGeo: dGeo,
        dropletMat: dMat,
        rimGeo: rGeo,
        rimMat: rEdgeMat,
        speckGeo: sGeo,
        speckMat: sMat,
        ringGeo: ringGeometry,
        ringMat: ringMaterial,
      };
    }, []);

  useEffect(() => {
    return () => {
      dropletGeo.dispose();
      dropletMat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
      speckGeo.dispose();
      speckMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
    };
  }, [dropletGeo, dropletMat, rimGeo, rimMat, speckGeo, speckMat, ringGeo, ringMat]);

  useFrame((state, delta) => {
    const p = progressRef ? progressRef.current : 0;
    const visible = p > 0.32 && p < 0.57;
    if (!groupRef.current) return;

    groupRef.current.visible = visible;
    if (!visible) return;

    const enterMix = THREE.MathUtils.clamp((p - 0.335) / 0.065, 0, 1);
    const exitMix = THREE.MathUtils.clamp((p - 0.49) / 0.075, 0, 1);
    const presence = enterMix * (1 - exitMix);
    const baseScale = (isMobile ? 0.72 : 0.9) * (0.58 + enterMix * 0.48) * (1 - exitMix * 0.25);

    const t = state.clock.elapsedTime;
    const targetX = isMobile ? 0 : 0.04;
    groupRef.current.position.x = THREE.MathUtils.lerp(
      groupRef.current.position.x,
      targetX,
      Math.min(1, delta * 6)
    );
    groupRef.current.position.y = Math.sin(t * 1.35) * 0.07 - exitMix * 0.45;
    groupRef.current.position.z = THREE.MathUtils.lerp(
      groupRef.current.position.z,
      -exitMix * 2.2,
      Math.min(1, delta * 6)
    );
    groupRef.current.rotation.y += delta * 0.35;
    groupRef.current.scale.setScalar(baseScale);

    dropletMat.opacity = 0.94 * presence;
    rimMat.opacity = 0.22 * presence;
    speckMat.opacity = 0.88 * presence;
    ringMat.opacity = 0.36 * presence;

    INNER_SPECKS.forEach((speck, idx) => {
      const node = speckRefs.current[idx];
      if (!node) return;
      node.position.x = speck.base[0] + Math.sin(t * speck.speed + speck.phase) * 0.032;
      node.position.y = speck.base[1] + Math.cos(t * speck.speed * 0.8 + speck.phase) * 0.04;
      node.position.z = speck.base[2] + Math.sin(t * speck.speed * 0.6 + speck.phase) * 0.028;
    });

    if (ringRef.current) {
      const pulse = 1 + (Math.sin(t * 2) + 1) * 0.14;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      <mesh geometry={dropletGeo} material={dropletMat} />
      <mesh geometry={rimGeo} material={rimMat} scale={[1.028, 1.018, 1.028]} />
      {INNER_SPECKS.map((speck, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            speckRefs.current[idx] = el;
          }}
          geometry={speckGeo}
          material={speckMat}
          position={speck.base}
        />
      ))}
      <mesh
        ref={ringRef}
        geometry={ringGeo}
        material={ringMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.84, 0]}
      />
    </group>
  );
}
