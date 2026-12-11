import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { journeyStore } from '../engine/journeyStore';

export function computeWheelAngleDelta(velocity: number, dt: number): number {
  if (!Number.isFinite(velocity) || velocity === 0) return 0;
  return -velocity * dt * 440;
}

export function computeDoorSlideX(doorOpenProgress: number): number {
  const clamped = Math.min(Math.max(Number.isFinite(doorOpenProgress) ? doorOpenProgress : 0, 0), 1);
  return 0.02 + clamped * 0.42;
}

const SMOKE_COUNT = 16;

interface SmokePuff {
  x: number;
  y: number;
  z: number;
  age: number;
  life: number;
  scale: number;
}

export function Train3D() {
  const trainGroupRef = useRef<THREE.Group>(null);
  const wheelsRef = useRef<(THREE.Group | null)[]>([]);
  const doorMeshRef = useRef<THREE.Mesh>(null);
  const doorAnchorRef = useRef<THREE.Object3D>(null);
  const doorGlowRef = useRef<THREE.PointLight>(null);
  const headLightRef = useRef<THREE.PointLight>(null);
  const crystalBounceLightRef = useRef<THREE.PointLight>(null);
  const smokeRef = useRef<THREE.InstancedMesh>(null);

  const { camera, size } = useThree();
  const tempVec = useMemo(() => new THREE.Vector3(), []);
  const tempObj = useMemo(() => new THREE.Object3D(), []);

  const puffs = useMemo<SmokePuff[]>(
    () =>
      Array.from({ length: SMOKE_COUNT }, (_, i) => ({
        x: 2.08,
        y: 1.24,
        z: 0,
        age: (i / SMOKE_COUNT) * 2.2,
        life: 1.8 + (i % 4) * 0.28,
        scale: 0.14 + (i % 3) * 0.04,
      })),
    []
  );

  useFrame((state, delta) => {
    const dt = journeyStore.isPaused ? 0 : Math.min(delta, 0.05);
    const p = journeyStore.progress;
    const v = journeyStore.velocity;
    const atmo = journeyStore.atmosphere;

    // Gentle chugging bob synced with movement
    if (trainGroupRef.current && !journeyStore.isPaused) {
      const speedMag = Math.min(Math.abs(v) * 40, 1);
      const bob = Math.sin(state.clock.elapsedTime * (4 + speedMag * 10)) * (0.008 + speedMag * 0.022);
      trainGroupRef.current.position.y = -1.06 + bob;
    }

    // Rotate all wheels proportionally to drag velocity
    const wheelDelta = computeWheelAngleDelta(v, dt);
    if (wheelDelta !== 0) {
      for (const w of wheelsRef.current) {
        if (w) w.rotation.z += wheelDelta;
      }
    }

    // Stage 5 sliding carriage door + warm interior glow
    const doorOpen = journeyStore.doorOpenProgress;
    if (doorMeshRef.current) {
      doorMeshRef.current.position.x = computeDoorSlideX(doorOpen);
    }
    if (doorGlowRef.current) {
      doorGlowRef.current.intensity = doorOpen * 3.2;
    }

    // Headlamp brightens in tunnel and at nightfall
    if (headLightRef.current) {
      const darkNeed = Math.max(atmo.tunnelDarkness, atmo.nightFactor);
      headLightRef.current.intensity = 0.4 + darkNeed * 4.2;
    }

    // Subtle lavender-blue crystal glow reflected on train roof & cars inside Crystal Cave
    if (crystalBounceLightRef.current) {
      crystalBounceLightRef.current.intensity = atmo.crystalCaveFactor * 1.65;
    }

    // Project Stage 5 door world position into screen coordinates for EndingCard launch
    if (doorAnchorRef.current && p > 0.82) {
      doorAnchorRef.current.getWorldPosition(tempVec);
      tempVec.project(camera);
      journeyStore.doorScreenPos = {
        x: (tempVec.x * 0.5 + 0.5) * size.width,
        y: (-tempVec.y * 0.5 + 0.5) * size.height,
      };
    }

    // Soft instanced steam puffs rising from chimney
    if (smokeRef.current) {
      const speedBoost = 0.6 + Math.min(Math.abs(v) * 55, 2.2);
      for (let i = 0; i < SMOKE_COUNT; i++) {
        const puff = puffs[i];
        puff.age += dt * speedBoost;
        if (puff.age >= puff.life) {
          puff.age = 0;
          puff.x = 2.08;
          puff.y = 1.24;
          puff.z = (Math.random() - 0.5) * 0.08;
        }
        const t = puff.age / puff.life;
        const px = puff.x - t * (1.2 + speedBoost * 0.95);
        const py = puff.y + t * 1.15 + Math.sin(t * 5 + i) * 0.05;
        const sc = puff.scale * (0.45 + t * 2.1) * (1 - t * 0.72);
        tempObj.position.set(px, py, puff.z);
        tempObj.scale.setScalar(Math.max(sc, 0.001));
        tempObj.updateMatrix();
        smokeRef.current.setMatrixAt(i, tempObj.matrix);
      }
      smokeRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const wheelPositions: [number, number, number][] = [
    // Locomotive wheels
    [2.1, 0.22, 0.36],
    [1.45, 0.24, 0.36],
    [0.75, 0.28, 0.36],
    // Carriage 1 wheels
    [-0.15, 0.22, 0.36],
    [-1.45, 0.22, 0.36],
    // Carriage 2 wheels
    [-2.55, 0.22, 0.36],
    [-3.85, 0.22, 0.36],
  ];

  return (
    <group ref={trainGroupRef} position={[-0.25, -1.06, 0.4]}>
      <pointLight
        ref={crystalBounceLightRef}
        position={[0, 2.25, 1.4]}
        color="#b8d4ff"
        intensity={0}
        distance={8}
        decay={1.8}
      />
      {/* === LOCOMOTIVE === */}
      <group position={[1.45, 0, 0]}>
        {/* Chassis */}
        <mesh position={[0, 0.3, 0]}>
          <boxGeometry args={[2.1, 0.16, 0.76]} />
          <meshStandardMaterial color="#3c4844" roughness={0.75} />
        </mesh>
        {/* Boiler */}
        <mesh position={[0.28, 0.68, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.31, 0.31, 1.32, 16]} />
          <meshStandardMaterial color="#557566" roughness={0.55} />
        </mesh>
        {/* Boiler brass bands */}
        <mesh position={[0.58, 0.68, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.322, 0.322, 0.06, 16]} />
          <meshStandardMaterial color="#d4b06a" roughness={0.35} metalness={0.3} />
        </mesh>
        <mesh position={[0.0, 0.68, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.322, 0.322, 0.06, 16]} />
          <meshStandardMaterial color="#d4b06a" roughness={0.35} metalness={0.3} />
        </mesh>
        {/* Chimney */}
        <mesh position={[0.63, 1.06, 0]}>
          <cylinderGeometry args={[0.11, 0.085, 0.44, 12]} />
          <meshStandardMaterial color="#3c4844" roughness={0.7} />
        </mesh>
        {/* Cab */}
        <mesh position={[-0.62, 0.82, 0]}>
          <boxGeometry args={[0.76, 0.88, 0.76]} />
          <meshStandardMaterial color="#5c7e6e" roughness={0.55} />
        </mesh>
        {/* Cab roof */}
        <mesh position={[-0.62, 1.3, 0]}>
          <boxGeometry args={[0.92, 0.09, 0.88]} />
          <meshStandardMaterial color="#b46b57" roughness={0.65} />
        </mesh>
        {/* Cab warm glowing window */}
        <mesh position={[-0.62, 0.9, 0.385]}>
          <planeGeometry args={[0.42, 0.34]} />
          <meshStandardMaterial
            color="#ffe5a3"
            emissive="#ffca6b"
            emissiveIntensity={1.15}
            roughness={0.3}
          />
        </mesh>
        {/* Cowcatcher */}
        <mesh position={[1.1, 0.25, 0]} rotation={[0, 0, -0.45]}>
          <boxGeometry args={[0.3, 0.16, 0.62]} />
          <meshStandardMaterial color="#3c4844" roughness={0.8} />
        </mesh>
        {/* Warm Headlamp */}
        <mesh position={[0.97, 0.72, 0]}>
          <sphereGeometry args={[0.085, 12, 12]} />
          <meshStandardMaterial
            color="#fff3c4"
            emissive="#ffd57a"
            emissiveIntensity={2.2}
          />
        </mesh>
        <pointLight
          ref={headLightRef}
          position={[1.35, 0.72, 0.25]}
          color="#ffe19e"
          intensity={1.2}
          distance={7}
          decay={1.8}
        />
      </group>

      {/* === PASSENGER CARRIAGE 1 (WITH ANIMATED STAGE 5 SLIDING DOOR) === */}
      <group position={[-0.8, 0, 0]}>
        {/* Coupling */}
        <mesh position={[1.18, 0.3, 0]}>
          <boxGeometry args={[0.34, 0.07, 0.12]} />
          <meshStandardMaterial color="#3c4844" roughness={0.8} />
        </mesh>
        {/* Base */}
        <mesh position={[0, 0.29, 0]}>
          <boxGeometry args={[2.06, 0.14, 0.74]} />
          <meshStandardMaterial color="#46524e" roughness={0.75} />
        </mesh>
        {/* Body */}
        <mesh position={[0, 0.78, 0]}>
          <boxGeometry args={[2.0, 0.84, 0.72]} />
          <meshStandardMaterial color="#e8dfd0" roughness={0.6} />
        </mesh>
        {/* Lower sage trim */}
        <mesh position={[0, 0.49, 0.365]}>
          <planeGeometry args={[1.98, 0.25]} />
          <meshStandardMaterial color="#678776" roughness={0.65} />
        </mesh>
        {/* Roof */}
        <mesh position={[0, 1.24, 0]}>
          <boxGeometry args={[2.12, 0.1, 0.84]} />
          <meshStandardMaterial color="#b46b57" roughness={0.65} />
        </mesh>
        {/* Left & Right glowing passenger windows */}
        <mesh position={[-0.64, 0.86, 0.366]}>
          <planeGeometry args={[0.36, 0.34]} />
          <meshStandardMaterial
            color="#ffeaaf"
            emissive="#ffc96b"
            emissiveIntensity={1.1}
          />
        </mesh>
        <mesh position={[0.68, 0.86, 0.366]}>
          <planeGeometry args={[0.34, 0.34]} />
          <meshStandardMaterial
            color="#ffeaaf"
            emissive="#ffc96b"
            emissiveIntensity={1.1}
          />
        </mesh>

        {/* === ANIMATED SLIDING DOOR GAP (CENTER OF CARRIAGE 1) === */}
        {/* Warm golden interior revealed behind sliding door */}
        <mesh position={[0.02, 0.76, 0.364]}>
          <planeGeometry args={[0.42, 0.72]} />
          <meshStandardMaterial
            color="#fff2c2"
            emissive="#ffd278"
            emissiveIntensity={1.85}
          />
        </mesh>
        {/* Anchor object projected to CSS px for EndingCard flight origin */}
        <object3D ref={doorAnchorRef} position={[0.02, 0.78, 0.42]} />
        <pointLight
          ref={doorGlowRef}
          position={[0.02, 0.78, 0.85]}
          color="#ffd885"
          intensity={0}
          distance={4.5}
          decay={2}
        />
        {/* Sliding door leaf (starts closed at x=0.02, slides right to x=0.44 as doorOpenProgress 0 -> 1) */}
        <mesh ref={doorMeshRef} position={[0.02, 0.76, 0.376]}>
          <boxGeometry args={[0.44, 0.74, 0.03]} />
          <meshStandardMaterial color="#7d5c48" roughness={0.65} />
        </mesh>
      </group>

      {/* === PASSENGER CARRIAGE 2 === */}
      <group position={[-3.2, 0, 0]}>
        <mesh position={[1.18, 0.3, 0]}>
          <boxGeometry args={[0.34, 0.07, 0.12]} />
          <meshStandardMaterial color="#3c4844" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.29, 0]}>
          <boxGeometry args={[2.06, 0.14, 0.74]} />
          <meshStandardMaterial color="#46524e" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.78, 0]}>
          <boxGeometry args={[2.0, 0.84, 0.72]} />
          <meshStandardMaterial color="#e8dfd0" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.49, 0.365]}>
          <planeGeometry args={[1.98, 0.25]} />
          <meshStandardMaterial color="#678776" roughness={0.65} />
        </mesh>
        <mesh position={[0, 1.24, 0]}>
          <boxGeometry args={[2.12, 0.1, 0.84]} />
          <meshStandardMaterial color="#b46b57" roughness={0.65} />
        </mesh>
        {[-0.55, 0, 0.55].map((wx, idx) => (
          <mesh key={idx} position={[wx, 0.86, 0.366]}>
            <planeGeometry args={[0.38, 0.34]} />
            <meshStandardMaterial
              color="#ffeaaf"
              emissive="#ffc96b"
              emissiveIntensity={1.1}
            />
          </mesh>
        ))}
      </group>

      {/* === ROTATING WHEELS (group rotates around Z axle without Euler wobble) === */}
      {wheelPositions.map((pos, idx) => {
        const radius = idx === 2 ? 0.26 : 0.21;
        return (
          <group
            key={idx}
            ref={(el) => {
              wheelsRef.current[idx] = el;
            }}
            position={pos}
          >
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[radius, radius, 0.08, 12]} />
              <meshStandardMaterial color="#3a332f" roughness={0.65} />
            </mesh>
            {/* Brass spoke bar so rotation is crisp and visible */}
            <mesh position={[0, 0, 0.045]}>
              <boxGeometry args={[radius * 1.45, 0.045, 0.015]} />
              <meshStandardMaterial color="#d4b06a" roughness={0.4} />
            </mesh>
          </group>
        );
      })}

      {/* === SOFT INSTANCED STEAM PUFFS === */}
      <instancedMesh ref={smokeRef} args={[undefined, undefined, SMOKE_COUNT]}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshStandardMaterial color="#f9f5ee" transparent opacity={0.62} roughness={1} />
      </instancedMesh>
    </group>
  );
}
