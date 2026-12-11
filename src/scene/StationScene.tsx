import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { journeyStore } from '../engine/journeyStore';

const STATION_WORLD_SPAN = 220;

export function computeStationOffsetX(progress: number, anchorProgress: number): number {
  return (anchorProgress - progress) * STATION_WORLD_SPAN;
}

function createSignTexture(title: string, subtitle: string, darkTheme: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = darkTheme ? '#283247' : '#faf5ea';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = darkTheme ? '#d6ae6c' : '#6c8b74';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 140);

    ctx.fillStyle = darkTheme ? '#f6d89c' : '#2c332e';
    ctx.font = darkTheme ? '600 32px Georgia, serif' : '600 38px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 68);

    ctx.fillStyle = darkTheme ? '#c4cfe2' : '#5f6f64';
    ctx.font = '500 22px sans-serif';
    ctx.fillText(subtitle, 256, 118);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface StationBuildingProps {
  anchorProgress: number;
  title: string;
  subtitle: string;
  isArrival?: boolean;
  isFinalCorner?: boolean;
}

function StationBuilding({
  anchorProgress,
  title,
  subtitle,
  isArrival = false,
  isFinalCorner = false,
}: StationBuildingProps) {
  const groupRef = useRef<THREE.Group>(null);
  const lampLightRef = useRef<THREE.PointLight>(null);

  const signTexture = useMemo(
    () => createSignTexture(title, subtitle, isArrival),
    [title, subtitle, isArrival]
  );

  useEffect(() => {
    return () => {
      signTexture.dispose();
    };
  }, [signTexture]);

  useFrame(() => {
    const p = journeyStore.progress;
    const offsetX = computeStationOffsetX(p, anchorProgress);
    if (groupRef.current) {
      groupRef.current.position.x = offsetX;
      groupRef.current.visible = Math.abs(offsetX) < 22;
    }
    if (lampLightRef.current) {
      const atmo = journeyStore.atmosphere;
      if (isFinalCorner) {
        lampLightRef.current.intensity = 0.55 + atmo.nightFactor * 1.4;
      } else {
        lampLightRef.current.intensity = isArrival ? 0.8 + atmo.nightFactor * 3.8 : 0.9;
      }
    }
  });

  return (
    <group ref={groupRef} position={[0, -1.12, -1.15]}>
      {/* Wooden platform */}
      <mesh position={[0, 0.08, 0.3]}>
        <boxGeometry args={[9.5, 0.22, 1.8]} />
        <meshStandardMaterial color={isArrival ? '#6e5c52' : '#b79f85'} roughness={0.85} />
      </mesh>
      {/* Back wall */}
      <mesh position={[0, 1.3, -0.35]}>
        <boxGeometry args={[7.4, 2.25, 0.3]} />
        <meshStandardMaterial color={isArrival ? '#4a4e61' : '#f1e9db'} roughness={0.8} />
      </mesh>
      {/* Canopy pillars */}
      {[-3.2, -1.0, 1.0, 3.2].map((px, i) => (
        <mesh key={i} position={[px, 1.35, 0.72]}>
          <boxGeometry args={[0.14, 2.35, 0.14]} />
          <meshStandardMaterial color={isArrival ? '#3a3742' : '#58695e'} roughness={0.7} />
        </mesh>
      ))}
      {/* Sloped Canopy Roof */}
      <mesh position={[0, 2.55, 0.25]} rotation={[0.14, 0, 0]}>
        <boxGeometry args={[8.4, 0.18, 2.1]} />
        <meshStandardMaterial color={isArrival ? '#52404f' : '#a86755'} roughness={0.7} />
      </mesh>
      {/* Station Signboard */}
      <mesh position={[0, 2.1, 0.82]}>
        <planeGeometry args={[3.2, 0.96]} />
        <meshStandardMaterial map={signTexture} roughness={0.6} />
      </mesh>
      {/* Warm Hanging Lamps */}
      {[-2.2, 2.2].map((lx, i) => (
        <group key={i} position={[lx, 2.15, 0.75]}>
          <mesh>
            <sphereGeometry args={[0.14, 10, 10]} />
            <meshStandardMaterial
              color="#fff1c4"
              emissive="#ffca66"
              emissiveIntensity={isArrival ? 2.4 : 1.1}
            />
          </mesh>
        </group>
      ))}
      <pointLight
        ref={lampLightRef}
        position={[0, 2.1, 1.3]}
        color="#ffd788"
        intensity={1.2}
        distance={10}
        decay={1.8}
      />
      {isFinalCorner && (
        <group position={[3.35, 0.24, 0.72]}>
          {/* Small wooden table at the quiet station corner */}
          <mesh position={[0, 0.36, 0]}>
            <boxGeometry args={[0.95, 0.07, 0.55]} />
            <meshStandardMaterial color="#6e533e" roughness={0.85} />
          </mesh>
          <mesh position={[-0.36, 0.18, 0]}>
            <boxGeometry args={[0.07, 0.36, 0.42]} />
            <meshStandardMaterial color="#594230" roughness={0.9} />
          </mesh>
          <mesh position={[0.36, 0.18, 0]}>
            <boxGeometry args={[0.07, 0.36, 0.42]} />
            <meshStandardMaterial color="#594230" roughness={0.9} />
          </mesh>
          {/* Folded cream handwritten letter waiting in warm corner light */}
          <mesh position={[0, 0.415, 0.03]} rotation={[-Math.PI / 2, 0, -0.18]}>
            <planeGeometry args={[0.36, 0.26]} />
            <meshStandardMaterial
              color="#fbf3e1"
              emissive="#f5d59c"
              emissiveIntensity={0.35}
              roughness={0.8}
            />
          </mesh>
          <pointLight position={[0, 0.95, 0.35]} color="#ffcf82" intensity={1.15} distance={4.5} decay={2} />
        </group>
      )}
    </group>
  );
}

export function StationScene() {
  return (
    <>
      <StationBuilding
        anchorProgress={0}
        title="GA KHỞI HÀNH"
        subtitle="Dành riêng cho em, Ti"
        isArrival={false}
      />
      <StationBuilding
        anchorProgress={0.785}
        title="CHÚC MỪNG SINH NHẬT"
        subtitle="Chặng 4 · Dành cho Ti"
        isArrival={true}
      />
      <StationBuilding
        anchorProgress={0.99}
        title="GÓC NHỎ CUỐI SÂN GA"
        subtitle="Điểm dừng hành trình"
        isArrival={true}
        isFinalCorner={true}
      />
    </>
  );
}
