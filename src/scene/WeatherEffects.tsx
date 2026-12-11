import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { computeAtmospherePalette, journeyStore } from '../engine/journeyStore';

export function wrapHorizontal(value: number, min: number, max: number): number {
  const span = max - min;
  return ((((value - min) % span) + span) % span) + min;
}

/**
 * Tính độ sáng tia chớp dịu ở Chặng 3 (tối đa 0.45 để không gây chói mắt).
 */
export function computeLightningFlash(timeSec: number, rainFactor: number): number {
  if (rainFactor <= 0.15) return 0;
  const cycle = timeSec % 4.6;
  let pulse = 0;
  if (cycle > 1.8 && cycle < 2.12) {
    pulse = Math.sin(((cycle - 1.8) / 0.32) * Math.PI);
  } else if (cycle > 2.2 && cycle < 2.38) {
    pulse = Math.sin(((cycle - 2.2) / 0.18) * Math.PI) * 0.65;
  }
  return Math.min(0.45, Math.max(0, pulse * 0.45 * rainFactor));
}

const ROCK_COUNT = 22;
const RAIN_COUNT = 120;
const PETAL_COUNT = 55;
const FIREFLY_COUNT = 28;

export function WeatherEffects() {
  const rocksRef = useRef<THREE.InstancedMesh>(null);
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const petalsRef = useRef<THREE.InstancedMesh>(null);
  const firefliesRef = useRef<THREE.InstancedMesh>(null);
  const lightningRef = useRef<THREE.DirectionalLight>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  const rockSeeds = useMemo(
    () =>
      Array.from({ length: ROCK_COUNT }, (_, i) => ({
        x: -6 + (i / ROCK_COUNT) * 14,
        phase: (i * 0.37) % 1,
        speed: 0.45 + (i % 4) * 0.14,
        size: 0.08 + (i % 3) * 0.045,
      })),
    []
  );

  const rainSeeds = useMemo(
    () =>
      Array.from({ length: RAIN_COUNT }, (_, i) => ({
        x: -10 + ((i * 1.73) % 20),
        y: -2 + ((i * 2.41) % 8),
        z: -3.5 + (i % 6) * 0.9,
        speed: 7.5 + (i % 5) * 1.1,
      })),
    []
  );

  const petalSeeds = useMemo(
    () =>
      Array.from({ length: PETAL_COUNT }, (_, i) => ({
        x: -9 + ((i * 2.11) % 18),
        y: -1 + ((i * 1.37) % 6.5),
        z: -2 + (i % 5) * 0.7,
        speed: 0.9 + (i % 4) * 0.35,
        phase: i * 0.8,
      })),
    []
  );

  const fireflySeeds = useMemo(
    () =>
      Array.from({ length: FIREFLY_COUNT }, (_, i) => ({
        x: -7.5 + ((i * 1.97) % 15),
        y: -0.7 + ((i * 0.89) % 4.5),
        z: -1.5 + (i % 4) * 0.65,
        phase: i * 1.15,
      })),
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const atmo = computeAtmospherePalette(journeyStore.progress);

    // Stage 2: Small tumbling pebbles/rocks
    if (rocksRef.current) {
      const visible = atmo.rockfallFactor > 0.02;
      rocksRef.current.visible = visible;
      if (visible) {
        for (let i = 0; i < ROCK_COUNT; i++) {
          const r = rockSeeds[i];
          const fall = (r.phase + t * r.speed) % 1;
          const rx = r.x + fall * 1.3;
          const ry = 2.6 - fall * 3.8;
          dummy.position.set(rx, ry, -2.8);
          dummy.rotation.set(t * 2 + i, t * 1.5, i);
          dummy.scale.setScalar(r.size * atmo.rockfallFactor);
          dummy.updateMatrix();
          rocksRef.current.setMatrixAt(i, dummy.matrix);
        }
        rocksRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // Stage 3: Slanted soft rain & gentle lightning
    if (rainRef.current) {
      const visible = atmo.rainFactor > 0.02;
      rainRef.current.visible = visible;
      if (visible) {
        for (let i = 0; i < RAIN_COUNT; i++) {
          const drop = rainSeeds[i];
          drop.y -= drop.speed * dt;
          drop.x -= drop.speed * 0.22 * dt;
          if (drop.y < -2.4) {
            drop.y = 5.8;
            drop.x = -10 + ((i * 1.73 + t * 2) % 20);
          }
          dummy.position.set(drop.x, drop.y, drop.z);
          dummy.rotation.set(0, 0, -0.22);
          dummy.scale.set(0.018, 0.36 * atmo.rainFactor, 0.018);
          dummy.updateMatrix();
          rainRef.current.setMatrixAt(i, dummy.matrix);
        }
        rainRef.current.instanceMatrix.needsUpdate = true;
      }
    }
    if (lightningRef.current) {
      lightningRef.current.intensity = computeLightningFlash(t, atmo.rainFactor) * 4.5;
    }

    // Stage 4b: Drifting pastel flower petals
    if (petalsRef.current) {
      const visible = atmo.petalFactor > 0.02;
      petalsRef.current.visible = visible;
      if (visible) {
        for (let i = 0; i < PETAL_COUNT; i++) {
          const p = petalSeeds[i];
          const px = wrapHorizontal(p.x - t * p.speed, -10, 10);
          const py = p.y + Math.sin(t * 1.4 + p.phase) * 0.45;
          dummy.position.set(px, py, p.z);
          dummy.rotation.set(t + p.phase, t * 0.7, p.phase);
          dummy.scale.setScalar(0.075 * atmo.petalFactor);
          dummy.updateMatrix();
          petalsRef.current.setMatrixAt(i, dummy.matrix);
        }
        petalsRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // Stage 5: Warm golden fireflies around the night station
    if (firefliesRef.current) {
      const visible = atmo.fireflyFactor > 0.02;
      firefliesRef.current.visible = visible;
      if (visible) {
        for (let i = 0; i < FIREFLY_COUNT; i++) {
          const f = fireflySeeds[i];
          const pulse = 0.55 + 0.45 * Math.sin(t * 2.6 + f.phase);
          dummy.position.set(
            f.x + Math.sin(t * 0.7 + f.phase) * 0.35,
            f.y + Math.cos(t * 0.9 + f.phase) * 0.28,
            f.z
          );
          dummy.scale.setScalar(0.055 * pulse * atmo.fireflyFactor);
          dummy.updateMatrix();
          firefliesRef.current.setMatrixAt(i, dummy.matrix);
        }
        firefliesRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group>
      <directionalLight
        ref={lightningRef}
        position={[-4, 9, -6]}
        color="#dbe9ff"
        intensity={0}
      />

      {/* Stage 2: Small falling rocks */}
      <instancedMesh ref={rocksRef} args={[undefined, undefined, ROCK_COUNT]} visible={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#7d776f" roughness={0.95} />
      </instancedMesh>

      {/* Stage 3: Soft slanted rain streaks */}
      <instancedMesh ref={rainRef} args={[undefined, undefined, RAIN_COUNT]} visible={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#d8e6f2" transparent opacity={0.55} />
      </instancedMesh>

      {/* Stage 4b: Drifting pastel petals */}
      <instancedMesh ref={petalsRef} args={[undefined, undefined, PETAL_COUNT]} visible={false}>
        <planeGeometry args={[1.4, 0.85]} />
        <meshBasicMaterial color="#f8c8d8" side={THREE.DoubleSide} transparent opacity={0.88} />
      </instancedMesh>

      {/* Stage 5: Warm golden fireflies */}
      <instancedMesh
        ref={firefliesRef}
        args={[undefined, undefined, FIREFLY_COUNT]}
        visible={false}
      >
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#ffe499" transparent opacity={0.9} />
      </instancedMesh>
    </group>
  );
}
