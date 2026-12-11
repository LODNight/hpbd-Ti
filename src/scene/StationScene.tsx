import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CHAPTER_STATIONS, type StationTheme } from '../data/journey';
import { journeyStore } from '../engine/journeyStore';

const STATION_WORLD_SPAN = 220;

export type StationVisualTheme = 'start' | StationTheme | 'final-corner';

interface StationThemePalette {
  signBg: string;
  signBorder: string;
  signTitle: string;
  signSubtitle: string;
  platformColor: string;
  wallColor: string;
  pillarColor: string;
  roofColor: string;
  lampColor: string;
  emissiveIntensity: number;
  darkTheme: boolean;
}

const STATION_THEME_PALETTES: Record<StationVisualTheme, StationThemePalette> = {
  start: {
    signBg: '#faf5ea',
    signBorder: '#6c8b74',
    signTitle: '#2c332e',
    signSubtitle: '#5f6f64',
    platformColor: '#b79f85',
    wallColor: '#f1e9db',
    pillarColor: '#58695e',
    roofColor: '#a86755',
    lampColor: '#ffca66',
    emissiveIntensity: 1.1,
    darkTheme: false,
  },
  meadow: {
    signBg: '#faf6ec',
    signBorder: '#73956f',
    signTitle: '#2c332e',
    signSubtitle: '#5c7361',
    platformColor: '#bfa78a',
    wallColor: '#f5efe2',
    pillarColor: '#5d7463',
    roofColor: '#b3715a',
    lampColor: '#ffd478',
    emissiveIntensity: 1.15,
    darkTheme: false,
  },
  mountains: {
    signBg: '#eef0f2',
    signBorder: '#7d736a',
    signTitle: '#2f3236',
    signSubtitle: '#63686e',
    platformColor: '#7a7570',
    wallColor: '#c9c5be',
    pillarColor: '#4c5157',
    roofColor: '#665b55',
    lampColor: '#f5c782',
    emissiveIntensity: 1.45,
    darkTheme: false,
  },
  flowers: {
    signBg: '#fff8f2',
    signBorder: '#c8848c',
    signTitle: '#3b2d30',
    signSubtitle: '#7a5d63',
    platformColor: '#c4a98f',
    wallColor: '#f7ece6',
    pillarColor: '#73655c',
    roofColor: '#bf7974',
    lampColor: '#ffd78c',
    emissiveIntensity: 1.2,
    darkTheme: false,
  },
  birthday: {
    signBg: '#2b3248',
    signBorder: '#d9ad64',
    signTitle: '#f7dca4',
    signSubtitle: '#d6dce8',
    platformColor: '#7d695b',
    wallColor: '#4e5266',
    pillarColor: '#423d4a',
    roofColor: '#6a4854',
    lampColor: '#ffcf6e',
    emissiveIntensity: 2.35,
    darkTheme: true,
  },
  special: {
    signBg: '#202940',
    signBorder: '#9b8ec4',
    signTitle: '#ebe6f7',
    signSubtitle: '#b8c3d9',
    platformColor: '#695b54',
    wallColor: '#3f465e',
    pillarColor: '#313647',
    roofColor: '#4a435c',
    lampColor: '#ffc875',
    emissiveIntensity: 2.15,
    darkTheme: true,
  },
  'final-corner': {
    signBg: '#1c2336',
    signBorder: '#c99b5b',
    signTitle: '#f5d9a0',
    signSubtitle: '#bcc7da',
    platformColor: '#635349',
    wallColor: '#383d4f',
    pillarColor: '#2d2b36',
    roofColor: '#463845',
    lampColor: '#ffc570',
    emissiveIntensity: 1.85,
    darkTheme: true,
  },
};

export function computeStationOffsetX(progress: number, anchorProgress: number): number {
  return (anchorProgress - progress) * STATION_WORLD_SPAN;
}

function createSignTexture(
  title: string,
  subtitle: string,
  palette: StationThemePalette
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = palette.signBg;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = palette.signBorder;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 140);

    ctx.fillStyle = palette.signTitle;
    ctx.font = title.length > 20 ? '600 28px Georgia, serif' : '600 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 66);

    ctx.fillStyle = palette.signSubtitle;
    ctx.font = '500 21px sans-serif';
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
  theme: StationVisualTheme;
}

function StationBuilding({ anchorProgress, title, subtitle, theme }: StationBuildingProps) {
  const groupRef = useRef<THREE.Group>(null);
  const lampLightRef = useRef<THREE.PointLight>(null);
  const palette = STATION_THEME_PALETTES[theme];

  const signTexture = useMemo(
    () => createSignTexture(title, subtitle, palette),
    [title, subtitle, palette]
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
      if (theme === 'final-corner') {
        lampLightRef.current.intensity = 0.55 + atmo.nightFactor * 1.4;
      } else if (palette.darkTheme) {
        lampLightRef.current.intensity = 0.9 + atmo.nightFactor * 3.4;
      } else {
        lampLightRef.current.intensity = 0.9;
      }
    }
  });

  return (
    <group ref={groupRef} position={[0, -1.12, -1.15]}>
      {/* Wooden platform — shared railway architecture & scale */}
      <mesh position={[0, 0.08, 0.3]}>
        <boxGeometry args={[9.5, 0.22, 1.8]} />
        <meshStandardMaterial color={palette.platformColor} roughness={0.85} />
      </mesh>
      {/* Back wall */}
      <mesh position={[0, 1.3, -0.35]}>
        <boxGeometry args={[7.4, 2.25, 0.3]} />
        <meshStandardMaterial color={palette.wallColor} roughness={0.8} />
      </mesh>
      {/* Canopy pillars */}
      {[-3.2, -1.0, 1.0, 3.2].map((px, i) => (
        <mesh key={i} position={[px, 1.35, 0.72]}>
          <boxGeometry args={[0.14, 2.35, 0.14]} />
          <meshStandardMaterial color={palette.pillarColor} roughness={0.7} />
        </mesh>
      ))}
      {/* Sloped Canopy Roof */}
      <mesh position={[0, 2.55, 0.25]} rotation={[0.14, 0, 0]}>
        <boxGeometry args={[8.4, 0.18, 2.1]} />
        <meshStandardMaterial color={palette.roofColor} roughness={0.7} />
      </mesh>
      {/* Station Signboard */}
      <mesh position={[0, 2.1, 0.82]}>
        <planeGeometry args={[3.4, 0.96]} />
        <meshStandardMaterial map={signTexture} roughness={0.6} />
      </mesh>
      {/* Warm Hanging Lamps */}
      {[-2.2, 2.2].map((lx, i) => (
        <group key={i} position={[lx, 2.15, 0.75]}>
          <mesh>
            <sphereGeometry args={[0.14, 10, 10]} />
            <meshStandardMaterial
              color="#fff1c4"
              emissive={palette.lampColor}
              emissiveIntensity={palette.emissiveIntensity}
            />
          </mesh>
        </group>
      ))}

      {/* Subtle environment props distinguishing each station while preserving scale */}
      {(theme === 'meadow' || theme === 'flowers') && (
        <>
          {[-2.6, 2.6].map((fx, i) => (
            <group key={i} position={[fx, 0.24, 0.9]}>
              <mesh>
                <boxGeometry args={[0.75, 0.2, 0.26]} />
                <meshStandardMaterial color="#876b54" roughness={0.88} />
              </mesh>
              <mesh position={[-0.18, 0.16, 0]}>
                <sphereGeometry args={[0.11, 8, 8]} />
                <meshStandardMaterial color={theme === 'flowers' ? '#f2a6ba' : '#85ab79'} roughness={0.75} />
              </mesh>
              <mesh position={[0.14, 0.17, 0.02]}>
                <sphereGeometry args={[0.1, 8, 8]} />
                <meshStandardMaterial color={theme === 'flowers' ? '#f9df87' : '#6c9665'} roughness={0.75} />
              </mesh>
            </group>
          ))}
        </>
      )}

      {(theme === 'mountains' || theme === 'special') && (
        <group position={[2.4, 0.22, 0.45]}>
          {/* Quiet platform bench */}
          <mesh position={[0, 0.26, 0]}>
            <boxGeometry args={[1.3, 0.08, 0.42]} />
            <meshStandardMaterial color={theme === 'special' ? '#6b5344' : '#786d65'} roughness={0.86} />
          </mesh>
          <mesh position={[-0.5, 0.13, 0]}>
            <boxGeometry args={[0.08, 0.26, 0.34]} />
            <meshStandardMaterial color="#4e4742" roughness={0.9} />
          </mesh>
          <mesh position={[0.5, 0.13, 0]}>
            <boxGeometry args={[0.08, 0.26, 0.34]} />
            <meshStandardMaterial color="#4e4742" roughness={0.9} />
          </mesh>
        </group>
      )}

      {theme === 'birthday' && (
        <>
          {/* Warm miniature festoon lantern lights along the eaves */}
          {[-3.4, -2.55, -1.7, -0.85, 0.85, 1.7, 2.55, 3.4].map((bx, i) => (
            <mesh key={i} position={[bx, 2.38, 1.15]}>
              <sphereGeometry args={[0.075, 8, 8]} />
              <meshStandardMaterial
                color="#fff3ce"
                emissive={i % 2 === 0 ? '#ffcf6b' : '#f59c9c'}
                emissiveIntensity={2.1}
              />
            </mesh>
          ))}
        </>
      )}

      {theme === 'final-corner' && (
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

      <pointLight
        ref={lampLightRef}
        position={[0, 2.1, 1.3]}
        color={palette.lampColor}
        intensity={1.2}
        distance={10}
        decay={1.8}
      />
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
        theme="start"
      />
      {CHAPTER_STATIONS.map((s) => (
        <StationBuilding
          key={s.id}
          anchorProgress={s.anchorProgress}
          title={s.stationName.toUpperCase()}
          subtitle={`Chặng ${s.order} · ${s.chapterTitle}`}
          theme={s.theme}
        />
      ))}
      <StationBuilding
        anchorProgress={0.985}
        title="GÓC NHỎ CUỐI SÂN GA"
        subtitle="Điểm dừng hành trình"
        theme="final-corner"
      />
    </>
  );
}
