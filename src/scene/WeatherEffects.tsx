import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { journeyStore } from '../engine/journeyStore';

export function wrapHorizontal(value: number, min: number, max: number): number {
  const span = max - min;
  return ((((value - min) % span) + span) % span) + min;
}

/**
 * Tính độ sáng tia chớp dịu ở Chặng 3 theo biến thống nhất weatherIntensity (tối đa 0.45).
 */
export function computeLightningFlash(timeSec: number, weatherIntensity: number): number {
  if (weatherIntensity <= 0.25) return 0;
  const cycle = timeSec % 4.6;
  let pulse = 0;
  if (cycle > 1.8 && cycle < 2.12) {
    pulse = Math.sin(((cycle - 1.8) / 0.32) * Math.PI);
  } else if (cycle > 2.2 && cycle < 2.38) {
    pulse = Math.sin(((cycle - 2.2) / 0.18) * Math.PI) * 0.65;
  }
  return Math.min(0.45, Math.max(0, pulse * 0.45 * weatherIntensity));
}

const DUST_COUNT = 110;
const RAIN_COUNT = 160;
const CRYSTAL_COUNT = 44;
const PETAL_COUNT = 65;
const FIREFLY_COUNT = 28;

export function WeatherEffects() {
  const isPerfTier = journeyStore.qualityTier === 'performance';
  const dustCount = isPerfTier ? 60 : DUST_COUNT;
  const rainCount = isPerfTier ? 90 : RAIN_COUNT;
  const crystalCount = isPerfTier ? 22 : CRYSTAL_COUNT;
  const petalCount = isPerfTier ? 36 : PETAL_COUNT;
  const fireflyCount = isPerfTier ? 16 : FIREFLY_COUNT;

  const dustRef = useRef<THREE.InstancedMesh>(null);
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const crystalRef = useRef<THREE.InstancedMesh>(null);
  const petalsRef = useRef<THREE.InstancedMesh>(null);
  const firefliesRef = useRef<THREE.InstancedMesh>(null);
  const lightningRef = useRef<THREE.DirectionalLight>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Stage 2: Swirling canyon sand & dust particles (replaces falling rocks)
  const dustSeeds = useMemo(
    () =>
      Array.from({ length: dustCount }, (_, i) => ({
        x: -10 + ((i * 1.91) % 20),
        y: -1.4 + ((i * 0.73) % 5.6),
        z: -3.2 + (i % 6) * 0.85,
        speed: 2.2 + (i % 5) * 0.75,
        size: 0.06 + (i % 4) * 0.045,
        phase: i * 0.65,
      })),
    [dustCount]
  );

  const rainSeeds = useMemo(
    () =>
      Array.from({ length: rainCount }, (_, i) => ({
        x: -10 + ((i * 1.73) % 20),
        y: -2 + ((i * 2.41) % 8),
        z: -3.5 + (i % 6) * 0.9,
        speed: 7.0 + (i % 5) * 1.35,
      })),
    [rainCount]
  );

  const petalSeeds = useMemo(
    () =>
      Array.from({ length: petalCount }, (_, i) => ({
        x: -9 + ((i * 2.11) % 18),
        y: -1 + ((i * 1.37) % 6.5),
        z: -2 + (i % 5) * 0.7,
        speed: 0.9 + (i % 4) * 0.35,
        phase: i * 0.8,
      })),
    [petalCount]
  );

  // Part 3 Crystal Cave: Gentle luminous floating crystal dust
  const crystalSeeds = useMemo(
    () =>
      Array.from({ length: crystalCount }, (_, i) => ({
        x: -8.5 + ((i * 1.83) % 17),
        y: -0.6 + ((i * 1.19) % 5.0),
        z: -1.8 + (i % 4) * 0.65,
        phase: i * 0.92,
        speed: 0.45 + (i % 3) * 0.2,
      })),
    [crystalCount]
  );

  const fireflySeeds = useMemo(
    () =>
      Array.from({ length: fireflyCount }, (_, i) => ({
        x: -7.5 + ((i * 1.97) % 15),
        y: -0.7 + ((i * 0.89) % 4.5),
        z: -1.5 + (i % 4) * 0.65,
        phase: i * 1.15,
      })),
    [fireflyCount]
  );

  useFrame((state, delta) => {
    const dt = journeyStore.isPaused ? 0 : Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const atmo = journeyStore.atmosphere;
    const weather = atmo.weatherIntensity;

    // Stage 2: Swirling canyon sand & dust haze
    if (dustRef.current) {
      const visible = atmo.dustFactor > 0.02;
      dustRef.current.visible = visible;
      if (visible && !journeyStore.isPaused) {
        for (let i = 0; i < dustCount; i++) {
          const d = dustSeeds[i];
          const dx = wrapHorizontal(d.x - t * d.speed, -11, 11);
          const dy = d.y + Math.sin(t * 1.8 + d.phase) * 0.25;
          dummy.position.set(dx, dy, d.z);
          dummy.rotation.set(0, 0, -0.08);
          dummy.scale.set(d.size * 2.6 * atmo.dustFactor, d.size * 0.7 * atmo.dustFactor, 1);
          dummy.updateMatrix();
          dustRef.current.setMatrixAt(i, dummy.matrix);
        }
        dustRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // Stage 3: Escalating windswept rain & soft lightning synchronized via weatherIntensity
    if (rainRef.current) {
      const visible = weather > 0.02;
      rainRef.current.visible = visible;
      if (visible && !journeyStore.isPaused) {
        const windSlant = 0.16 + weather * 0.32;
        const speedMult = 0.65 + weather * 0.85;
        for (let i = 0; i < rainCount; i++) {
          const drop = rainSeeds[i];
          drop.y -= drop.speed * speedMult * dt;
          drop.x -= drop.speed * windSlant * speedMult * dt;
          if (drop.y < -2.4) {
            drop.y = 5.8;
            drop.x = wrapHorizontal(drop.x + 12, -10, 10);
          }
          dummy.position.set(drop.x, drop.y, drop.z);
          dummy.rotation.set(0, 0, -windSlant);
          dummy.scale.set(0.018, (0.22 + weather * 0.28) * weather, 0.018);
          dummy.updateMatrix();
          rainRef.current.setMatrixAt(i, dummy.matrix);
        }
        rainRef.current.instanceMatrix.needsUpdate = true;
      }
    }
    if (lightningRef.current) {
      lightningRef.current.intensity = computeLightningFlash(t, weather) * 4.5;
    }

    // Part 3A: Gentle luminous floating crystal particles inside Crystal Cave
    if (crystalRef.current) {
      const visible = atmo.crystalCaveFactor > 0.02;
      crystalRef.current.visible = visible;
      if (visible && !journeyStore.isPaused) {
        for (let i = 0; i < crystalCount; i++) {
          const c = crystalSeeds[i];
          const cx = wrapHorizontal(c.x - t * c.speed, -9.5, 9.5);
          const cy = c.y + Math.sin(t * 1.2 + c.phase) * 0.32;
          const shimmer = 0.6 + 0.4 * Math.sin(t * 2.4 + c.phase);
          dummy.position.set(cx, cy, c.z);
          dummy.rotation.set(t * 0.4, c.phase, t * 0.5);
          dummy.scale.setScalar(0.055 * shimmer * atmo.crystalCaveFactor);
          dummy.updateMatrix();
          crystalRef.current.setMatrixAt(i, dummy.matrix);
        }
        crystalRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // Stage 3 Outdoor: Drifting pastel flower petals
    if (petalsRef.current) {
      const visible = atmo.petalFactor > 0.02;
      petalsRef.current.visible = visible;
      if (visible && !journeyStore.isPaused) {
        for (let i = 0; i < petalCount; i++) {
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
      if (visible && !journeyStore.isPaused) {
        for (let i = 0; i < fireflyCount; i++) {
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

      {/* Stage 2: Canyon blowing sand & warm dust haze */}
      <instancedMesh ref={dustRef} args={[undefined, undefined, dustCount]} visible={false}>
        <circleGeometry args={[1, 8]} />
        <meshBasicMaterial color="#e6c79c" transparent opacity={0.42} depthWrite={false} />
      </instancedMesh>

      {/* Stage 3: Escalating windswept rain streaks over open ocean */}
      <instancedMesh ref={rainRef} args={[undefined, undefined, rainCount]} visible={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#d8e6f2" transparent opacity={0.58} />
      </instancedMesh>

      {/* Part 3A: Luminous Crystal Cave floating sparkles */}
      <instancedMesh
        ref={crystalRef}
        args={[undefined, undefined, crystalCount]}
        visible={false}
      >
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#d4e4ff" transparent opacity={0.8} depthWrite={false} />
      </instancedMesh>

      {/* Part 3C: Drifting pastel petals */}
      <instancedMesh ref={petalsRef} args={[undefined, undefined, petalCount]} visible={false}>
        <planeGeometry args={[1.4, 0.85]} />
        <meshBasicMaterial color="#f8c8d8" side={THREE.DoubleSide} transparent opacity={0.88} />
      </instancedMesh>

      {/* Stage 5: Warm golden fireflies */}
      <instancedMesh
        ref={firefliesRef}
        args={[undefined, undefined, fireflyCount]}
        visible={false}
      >
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#ffe499" transparent opacity={0.9} />
      </instancedMesh>
    </group>
  );
}
