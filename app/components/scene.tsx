"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
} from "three";
import { useMemo, useRef } from "react";

type SceneProps = {
  reducedMotion: boolean;
};

function seededRandom(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

function makeRing(count: number, start: number, end: number, seed: number) {
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    const angle = seededRandom(index + seed) * Math.PI * 2;
    const radius =
      start + seededRandom(index + seed + 1) * Math.max(end - start, 0);
    const scatter = (seededRandom(index + seed + 2) - 0.5) * 0.18;
    positions[index * 3] = Math.cos(angle) * radius;
    positions[index * 3 + 1] = Math.sin(angle) * radius * 0.2 + scatter;
    positions[index * 3 + 2] = (seededRandom(index + seed + 3) - 0.5) * 0.52;
  }
  const buffer = new BufferGeometry();
  buffer.setAttribute("position", new BufferAttribute(positions, 3));
  return buffer;
}

function StarField() {
  const geometry = useMemo(() => {
    const positions = new Float32Array(760 * 3);
    for (let index = 0; index < 760; index += 1) {
      const radius = 7 + seededRandom(index + 1) * 24;
      const theta = seededRandom(index + 2) * Math.PI * 2;
      const phi = Math.acos(2 * seededRandom(index + 3) - 1);
      positions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[index * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[index * 3 + 2] = radius * Math.cos(phi);
    }
    const buffer = new BufferGeometry();
    buffer.setAttribute("position", new BufferAttribute(positions, 3));
    return buffer;
  }, []);

  return (
    <points geometry={geometry}>
      <pointsMaterial
        color="#fff5df"
        size={0.024}
        sizeAttenuation
        transparent
        opacity={0.58}
      />
    </points>
  );
}

function AccretionDust({ reducedMotion }: SceneProps) {
  const outer = useRef<Group>(null);
  const inner = useRef<Group>(null);

  const outerGeometry = useMemo(() => makeRing(440, 1.25, 3.8, 41), []);
  const innerGeometry = useMemo(() => makeRing(260, 0.92, 2.25, 401), []);

  useFrame((state, delta) => {
    if (!outer.current || !inner.current || reducedMotion) return;
    outer.current.rotation.z += delta * 0.012;
    inner.current.rotation.z -= delta * 0.027;
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 0.55) * 0.018;
    inner.current.scale.setScalar(pulse);
  });

  return (
    <group rotation={[0, 0, -0.18]} position={[0, 0, 0.25]}>
      <group ref={outer}>
        <points geometry={outerGeometry}>
          <pointsMaterial
            color="#e8b995"
            size={0.018}
            sizeAttenuation
            transparent
            opacity={0.36}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </points>
      </group>
      <group ref={inner}>
        <points geometry={innerGeometry}>
          <pointsMaterial
            color="#fff8e7"
            size={0.026}
            sizeAttenuation
            transparent
            opacity={0.55}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </points>
      </group>
    </group>
  );
}

function Scene(props: SceneProps) {
  return (
    <>
      <fog attach="fog" args={["#050607", 12, 32]} />
      <StarField />
      <AccretionDust {...props} />
    </>
  );
}

export function CosmicCanvas(props: SceneProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 7], fov: 46, near: 0.1, far: 60 }}
      gl={{
        antialias: false,
        alpha: true,
        powerPreference: "high-performance",
      }}
      fallback={<div className="scene-fallback" />}
    >
      <Scene {...props} />
    </Canvas>
  );
}
