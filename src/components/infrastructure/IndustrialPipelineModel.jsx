'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const BOLT_ANGLES = Array.from({ length: 8 }, (_, idx) => (idx / 8) * Math.PI * 2);
const SPOKE_ANGLES = [0, 1, 2, 3, 4].map((idx) => (idx / 5) * Math.PI * 2);
const DRIP_OFFSETS = [0, 0.25, 0.5, 0.75];

/**
 * Grounded industrial municipal steel water pipeline for AQUANEX Phase C:
 * - Brushed ductile-steel main pipe with machined bolted flanges & concrete/steel supports
 * - Cast-iron spoked gate valve, flanged inspection manway, and tempered sight-glass cutaway
 * - Clamp-on AQUANEX sensor housing + pressure gauge dial (realistic utility hardware)
 * - Controlled hairline flange seepage state for Scene 5 (no exaggerated explosion/spray)
 */
export function IndustrialPipelineModel({
  progressRef,
  activeScene = 1,
  leakActive = false,
  reducedMotion = false,
  isMobile = false,
}) {
  const rootRef = useRef(null);
  const valveWheelRef = useRef(null);
  const waterCoreRef = useRef(null);
  const flowBandOneRef = useRef(null);
  const flowBandTwoRef = useRef(null);
  const sensorLedRef = useRef(null);
  const flangeLeakRingRef = useRef(null);
  const dripRefs = useRef([]);

  const materials = useMemo(() => {
    return {
      brushedSteel: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#536373'),
        metalness: 0.78,
        roughness: 0.36,
      }),
      flangeSteel: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#2E3C4C'),
        metalness: 0.82,
        roughness: 0.32,
      }),
      stainlessFastener: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#CBD5E1'),
        metalness: 0.88,
        roughness: 0.22,
      }),
      plinthConcrete: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#1B2938'),
        metalness: 0.12,
        roughness: 0.88,
      }),
      utilityNavy: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#134074'),
        metalness: 0.45,
        roughness: 0.42,
      }),
      brassStem: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#B8964C'),
        metalness: 0.84,
        roughness: 0.28,
      }),
      sightGlass: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#DCEAF7'),
        roughness: 0.08,
        metalness: 0.05,
        transparent: true,
        opacity: 0.26,
      }),
      flowingWater: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#134074'),
        emissive: new THREE.Color('#0B2545'),
        emissiveIntensity: 0.35,
        roughness: 0.18,
        metalness: 0.15,
        transparent: true,
        opacity: 0.9,
      }),
      waterCurrentCrest: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#2B6CB0'),
        emissive: new THREE.Color('#134074'),
        emissiveIntensity: 0.2,
        roughness: 0.25,
        metalness: 0.15,
        transparent: true,
        opacity: 0.32,
      }),
      sensorBody: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#0B2545'),
        metalness: 0.65,
        roughness: 0.32,
      }),
      sensorLedNormal: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#5B9BD5'),
        emissive: new THREE.Color('#5B9BD5'),
        emissiveIntensity: 0.9,
        roughness: 0.2,
      }),
      leakSeepage: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#5B9BD5'),
        emissive: new THREE.Color('#D97706'),
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0,
        roughness: 0.18,
      }),
      dripBead: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#DCEAF7'),
        emissive: new THREE.Color('#5B9BD5'),
        emissiveIntensity: 0.28,
        transparent: true,
        opacity: 0,
        roughness: 0.1,
      }),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((mat) => mat.dispose());
    };
  }, [materials]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const p = progressRef ? progressRef.current : 0;

    if (rootRef.current) {
      const targetScale = isMobile ? 0.72 : 1;
      rootRef.current.scale.setScalar(targetScale);

      // Subtle engineering camera-relative orbit driven by scroll progress + active scene
      const sceneFocusX =
        activeScene >= 4 ? -0.35 : activeScene === 3 ? -0.15 : activeScene === 2 ? 0.1 : 0.2;
      const sceneRotY =
        activeScene >= 4 ? -0.22 : activeScene === 3 ? -0.08 : activeScene === 2 ? 0.1 : 0.22;
      const scrollParallax = (p - 0.5) * 0.18;

      if (reducedMotion) {
        rootRef.current.position.x = sceneFocusX;
        rootRef.current.rotation.y = sceneRotY;
        rootRef.current.rotation.x = 0.08;
      } else {
        const lerpRate = Math.min(1, delta * 4.5);
        rootRef.current.position.x = THREE.MathUtils.lerp(
          rootRef.current.position.x,
          sceneFocusX,
          lerpRate
        );
        rootRef.current.rotation.y = THREE.MathUtils.lerp(
          rootRef.current.rotation.y,
          sceneRotY + scrollParallax,
          lerpRate
        );
        rootRef.current.rotation.x = 0.08 + Math.sin(t * 0.55) * 0.018;
      }
    }

    // Continuous laminar water movement inside the inspection sight-glass cutaway
    if (!reducedMotion) {
      const flowSpeed = leakActive ? 0.65 : 1.15;
      if (flowBandOneRef.current) {
        const x1 = ((t * flowSpeed) % 1.35) - 0.675;
        flowBandOneRef.current.position.x = x1;
      }
      if (flowBandTwoRef.current) {
        const x2 = (((t * flowSpeed) + 0.675) % 1.35) - 0.675;
        flowBandTwoRef.current.position.x = x2;
      }
      if (waterCoreRef.current) {
        waterCoreRef.current.position.y = Math.sin(t * 2.4) * 0.012;
      }
    }

    // Sensor LED indicator reflects nominal (#5B9BD5) vs controlled leak alert (#D97706)
    if (sensorLedRef.current) {
      const targetColor = leakActive ? '#D97706' : '#5B9BD5';
      materials.sensorLedNormal.color.set(targetColor);
      materials.sensorLedNormal.emissive.set(targetColor);
      materials.sensorLedNormal.emissiveIntensity =
        activeScene >= 3 || leakActive ? (reducedMotion ? 1.1 : 0.9 + Math.sin(t * 3.5) * 0.25) : 0.55;
    }

    // Valve handwheel rotates smoothly clockwise during Scene 5 isolation response
    if (valveWheelRef.current) {
      const targetValveRot = leakActive ? Math.PI * 1.4 : 0;
      valveWheelRef.current.rotation.y = reducedMotion
        ? targetValveRot
        : THREE.MathUtils.lerp(valveWheelRef.current.rotation.y, targetValveRot, Math.min(1, delta * 3));
    }

    // Controlled hairline flange seepage droplets in Scene 5 (restrained, realistic drip)
    const targetLeakOpacity = leakActive ? 0.72 : 0;
    materials.leakSeepage.opacity = THREE.MathUtils.lerp(
      materials.leakSeepage.opacity,
      targetLeakOpacity,
      Math.min(1, delta * 5)
    );
    materials.dripBead.opacity = THREE.MathUtils.lerp(
      materials.dripBead.opacity,
      leakActive ? 0.85 : 0,
      Math.min(1, delta * 5)
    );

    if (flangeLeakRingRef.current) {
      const pulse = reducedMotion ? 1 : 1 + Math.sin(t * 3) * 0.06;
      flangeLeakRingRef.current.scale.set(pulse, pulse, 1);
    }

    dripRefs.current.forEach((bead, idx) => {
      if (!bead) return;
      if (!leakActive) {
        bead.visible = false;
        return;
      }
      bead.visible = true;
      if (reducedMotion) {
        bead.position.y = -0.62 - idx * 0.14;
      } else {
        const cycle = (t * 0.75 + DRIP_OFFSETS[idx]) % 1;
        bead.position.y = -0.46 - cycle * 0.68;
        bead.scale.setScalar(0.85 + (1 - cycle) * 0.25);
      }
    });
  });

  return (
    <group ref={rootRef} position={[0.1, -0.1, 0]}>
      {/* Concrete / Slate Utility Trench Support Plinth & Saddle Cradles */}
      <mesh material={materials.plinthConcrete} position={[0, -1.16, 0]}>
        <boxGeometry args={[5.6, 0.18, 1.55]} />
      </mesh>
      {[-1.55, 1.55].map((xPos) => (
        <group key={xPos} position={[xPos, -0.76, 0]}>
          <mesh material={materials.flangeSteel}>
            <boxGeometry args={[0.28, 0.68, 0.72]} />
          </mesh>
          <mesh material={materials.flangeSteel} position={[0, 0.34, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.47, 0.47, 0.24, 28, 1, false, 0, Math.PI]} />
          </mesh>
        </group>
      ))}

      {/* Left Cast-Steel Transmission Pipe Span */}
      <mesh material={materials.brushedSteel} position={[-1.65, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.42, 0.42, 2.0, 36]} />
      </mesh>

      {/* Center Sight-Glass Engineering Inspection Window (Shows Physical Flowing Water Inside) */}
      <group position={[0, 0, 0]}>
        {/* Outer protective steel guard rails top & bottom */}
        <mesh material={materials.flangeSteel} position={[0, 0.43, 0]}>
          <boxGeometry args={[1.38, 0.06, 0.22]} />
        </mesh>
        <mesh material={materials.flangeSteel} position={[0, -0.43, 0]}>
          <boxGeometry args={[1.38, 0.06, 0.22]} />
        </mesh>

        {/* Tempered inspection glass barrel */}
        <mesh material={materials.sightGlass} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.4, 0.4, 1.38, 36, 1, true]} />
        </mesh>

        {/* Internal laminar water volume + subtle elongated current streaks */}
        <mesh ref={waterCoreRef} material={materials.flowingWater} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.36, 0.36, 1.36, 32]} />
        </mesh>
        <mesh ref={flowBandOneRef} material={materials.waterCurrentCrest} position={[-0.25, 0.12, 0.22]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.022, 0.42, 6, 12]} />
        </mesh>
        <mesh ref={flowBandTwoRef} material={materials.waterCurrentCrest} position={[0.3, -0.08, 0.26]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.018, 0.34, 6, 12]} />
        </mesh>
      </group>

      {/* Right Cast-Steel Transmission Pipe Span */}
      <mesh material={materials.brushedSteel} position={[1.65, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.42, 0.42, 2.0, 36]} />
      </mesh>

      {/* Bolted Steel Flange Joints (Left Flange A at x=-0.72, Right Flange B at x=+0.72) */}
      {[-0.72, 0.72].map((flangeX) => (
        <group key={flangeX} position={[flangeX, 0, 0]}>
          <mesh material={materials.flangeSteel} position={[-0.04, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.56, 0.56, 0.07, 36]} />
          </mesh>
          <mesh material={materials.flangeSteel} position={[0.04, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.56, 0.56, 0.07, 36]} />
          </mesh>
          {BOLT_ANGLES.map((angle, idx) => (
            <mesh
              key={idx}
              material={materials.stainlessFastener}
              position={[0, Math.cos(angle) * 0.49, Math.sin(angle) * 0.49]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.025, 0.025, 0.18, 6]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Controlled Hairline Leakage Collar & Drip Sequence at Flange Joint B (x = +0.72) */}
      <group position={[0.72, 0, 0]}>
        <mesh
          ref={flangeLeakRingRef}
          material={materials.leakSeepage}
          rotation={[0, Math.PI / 2, 0]}
        >
          <torusGeometry args={[0.575, 0.022, 12, 36]} />
        </mesh>
        {DRIP_OFFSETS.map((_, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              dripRefs.current[idx] = el;
            }}
            material={materials.dripBead}
            position={[0.02 * (idx % 2 === 0 ? 1 : -1), -0.5, 0.06]}
            visible={false}
          >
            <sphereGeometry args={[0.028, 12, 12]} />
          </mesh>
        ))}
        {/* Small localized puddle sheen on plinth when leak active */}
        <mesh material={materials.leakSeepage} position={[0, -1.06, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.26, 24]} />
        </mesh>
      </group>

      {/* Industrial Gate Valve Assembly (Mounted on Left Span x = -1.38) */}
      <group position={[-1.38, 0.42, 0]}>
        {/* Valve body bonnet neck */}
        <mesh material={materials.utilityNavy} position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.24, 0.3, 0.32, 24]} />
        </mesh>
        <mesh material={materials.flangeSteel} position={[0, 0.33, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 0.06, 24]} />
        </mesh>
        {/* Threaded brass stem */}
        <mesh material={materials.brassStem} position={[0, 0.52, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.36, 16]} />
        </mesh>
        {/* Spoked industrial gate valve handwheel */}
        <group ref={valveWheelRef} position={[0, 0.68, 0]}>
          <mesh material={materials.utilityNavy} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.3, 0.032, 12, 32]} />
          </mesh>
          <mesh material={materials.stainlessFastener}>
            <cylinderGeometry args={[0.065, 0.065, 0.05, 16]} />
          </mesh>
          {SPOKE_ANGLES.map((angle, idx) => (
            <mesh
              key={idx}
              material={materials.utilityNavy}
              position={[Math.cos(angle) * 0.14, 0, Math.sin(angle) * 0.14]}
              rotation={[0, -angle, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.018, 0.018, 0.28, 10]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Clamp-On AQUANEX Sensor Collar & Mechanical Pressure Manifold (Right Span x = +1.48) */}
      <group position={[1.48, 0, 0]}>
        {/* Stainless steel saddle clamp strap around pipe */}
        <mesh material={materials.stainlessFastener} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.435, 0.435, 0.16, 32, 1, true]} />
        </mesh>
        {/* Sensor housing mounted flush on top of saddle */}
        <mesh material={materials.sensorBody} position={[0, 0.52, 0]}>
          <boxGeometry args={[0.36, 0.22, 0.28]} />
        </mesh>
        <mesh material={materials.utilityNavy} position={[0, 0.64, 0]}>
          <boxGeometry args={[0.32, 0.04, 0.24]} />
        </mesh>
        {/* Compact telemetry antenna */}
        <mesh material={materials.flangeSteel} position={[0.1, 0.8, -0.06]}>
          <cylinderGeometry args={[0.015, 0.018, 0.3, 12]} />
        </mesh>
        {/* Restrained front status indicator dot */}
        <mesh ref={sensorLedRef} material={materials.sensorLedNormal} position={[0, 0.53, 0.145]}>
          <sphereGeometry args={[0.025, 14, 14]} />
        </mesh>

        {/* Pressure Gauge T-Manifold next to sensor */}
        <group position={[0.44, 0.42, 0]}>
          <mesh material={materials.brassStem} position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.22, 14]} />
          </mesh>
          <mesh material={materials.flangeSteel} position={[0, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.05, 24]} />
          </mesh>
          <mesh material={materials.stainlessFastener} position={[0, 0.26, 0.028]}>
            <circleGeometry args={[0.105, 24]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
