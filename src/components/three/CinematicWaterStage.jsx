'use client';

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { WebGLCanvasWrapper } from './WebGLCanvasWrapper.jsx';
import { WaterSensorModel } from './WaterSensorModel.jsx';
import { SensorProbeModel } from './SensorProbeModel.jsx';
import { WaterDropletModel } from './WaterDropletModel.jsx';
import { WaterPipelineModel } from './WaterPipelineModel.jsx';
import { WaterParticles } from './WaterParticles.jsx';
import { MonitoringConnectors } from './MonitoringConnectors.jsx';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function CinematicCameraRig({ progressRef, isMobile }) {
  const { camera } = useThree();
  const desiredPos = useMemo(() => new THREE.Vector3(0, 0.25, 4.55), []);
  const desiredLook = useMemo(() => new THREE.Vector3(0, 0.05, 0), []);
  const currentLook = useRef(new THREE.Vector3(0, 0.05, 0));

  useFrame((_, delta) => {
    const p = progressRef?.current ?? 0;
    const zOffset = isMobile ? 0.95 : 0;

    if (p < 0.17) {
      const t = clamp01(p / 0.17);
      desiredPos.set(lerp(0, 0.12, t), lerp(0.28, 0.14, t), lerp(4.55, 3.55, t) + zOffset);
      desiredLook.set(0, lerp(0.05, 0.02, t), 0);
    } else if (p < 0.35) {
      const t = clamp01((p - 0.17) / 0.18);
      desiredPos.set(
        lerp(0.12, isMobile ? 0 : 0.05, t),
        lerp(0.14, -0.24, t),
        lerp(3.55, 3.2, t) + zOffset
      );
      desiredLook.set(lerp(0, isMobile ? 0 : -0.05, t), lerp(0.02, -0.32, t), 0);
    } else if (p < 0.52) {
      const t = clamp01((p - 0.35) / 0.17);
      desiredPos.set(
        lerp(isMobile ? 0 : 0.05, 0.0, t),
        lerp(-0.24, 0.12, t),
        lerp(3.2, 3.55, t) + zOffset
      );
      desiredLook.set(0, lerp(-0.32, 0.02, t), 0);
    } else if (p < 0.74) {
      const t = clamp01((p - 0.52) / 0.22);
      desiredPos.set(lerp(0, 0.42, t), lerp(0.14, 0.26, t), lerp(4.35, 4.15, t) + zOffset);
      desiredLook.set(lerp(-0.15, 0.22, t), lerp(0.02, 0.05, t), 0);
    } else {
      const t = clamp01((p - 0.74) / 0.26);
      desiredPos.set(lerp(0.42, 0, t), lerp(0.26, 0.48, t), lerp(4.15, 5.2, t) + zOffset);
      desiredLook.set(0, 0.1, 0);
    }

    const damp = 1 - Math.exp(-delta * 6.2);
    camera.position.lerp(desiredPos, damp);
    currentLook.current.lerp(desiredLook, damp);
    camera.lookAt(currentLook.current);
  });

  return null;
}

/**
 * Unified Three.js cinematic stage synchronizing the camera, water monitoring hardware node,
 * three sensor probes, glass water droplet, and smart tank/pipeline directly to ScrollTrigger progress.
 */
export function CinematicWaterStage({ progressRef, isMobile = false }) {
  return (
    <WebGLCanvasWrapper
      className="h-full w-full"
      camera={{ position: [0, 0.25, 4.55], fov: 42 }}
    >
      <fog attach="fog" args={['#071526', 6.5, 13.5]} />
      <pointLight position={[2.2, 2.4, 2.8]} intensity={2.3} color="#5B9BD5" distance={10} />
      <pointLight position={[-2.6, 1.2, 2.2]} intensity={1.4} color="#DCEAF7" distance={9} />

      <CinematicCameraRig progressRef={progressRef} isMobile={isMobile} />

      <WaterSensorModel progressRef={progressRef} isMobile={isMobile} />
      <SensorProbeModel progressRef={progressRef} isMobile={isMobile} />
      <WaterDropletModel progressRef={progressRef} isMobile={isMobile} />
      <WaterPipelineModel progressRef={progressRef} isMobile={isMobile}>
        <WaterParticles count={isMobile ? 28 : 64} />
        <MonitoringConnectors progressRef={progressRef} />
      </WaterPipelineModel>
    </WebGLCanvasWrapper>
  );
}
