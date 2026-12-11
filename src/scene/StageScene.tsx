import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { computeAtmospherePalette, journeyStore } from '../engine/journeyStore';
import { Train3D } from './Train3D';
import { StationScene } from './StationScene';
import { DioramaWorld } from './DioramaWorld';
import { WeatherEffects } from './WeatherEffects';

function SceneLighting() {
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const dirRef = useRef<THREE.DirectionalLight>(null);
  const tempColorRef = useRef(new THREE.Color());

  useFrame(({ scene }) => {
    const atmo = computeAtmospherePalette(journeyStore.progress);
    const dim = 1 - atmo.tunnelDarkness * 0.72;
    if (ambientRef.current) {
      ambientRef.current.intensity = (0.55 + atmo.lightIntensity * 0.35) * dim;
    }
    if (dirRef.current) {
      dirRef.current.intensity = atmo.lightIntensity * 0.9 * dim;
    }
    if (scene.fog instanceof THREE.Fog) {
      tempColorRef.current.set(atmo.fogColor);
      scene.fog.color.copy(tempColorRef.current);
    }
  });

  return (
    <>
      <fog attach="fog" args={['#efeae0', 14, 34]} />
      <ambientLight ref={ambientRef} intensity={0.85} color="#fff7ec" />
      <directionalLight
        ref={dirRef}
        position={[6, 10, 8]}
        intensity={1.1}
        color="#fff2dc"
      />
    </>
  );
}

export interface StageSceneProps {
  worldSlot?: React.ReactNode;
  weatherSlot?: React.ReactNode;
}

export function StageScene({ worldSlot, weatherSlot }: StageSceneProps) {
  const [contextLost, setContextLost] = useState(false);
  const [maxDpr, setMaxDpr] = useState(1.5);

  useEffect(() => {
    const updateDpr = () => {
      const longest = Math.max(window.innerWidth, window.innerHeight);
      setMaxDpr(longest < 1000 ? 1.5 : 1.75);
    };
    updateDpr();
    window.addEventListener('resize', updateDpr);
    return () => window.removeEventListener('resize', updateDpr);
  }, []);

  if (contextLost) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#eef3ee] p-6 text-center text-[#2c332e]">
        <p className="text-sm">Trình duyệt vừa tạm nghỉ đồ họa 3D.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-full bg-[#4e6b5b] px-4 py-1.5 text-xs font-medium text-[#faf6ef]"
        >
          Chạm để tải lại chuyến tàu
        </button>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 w-full h-full">
      <Canvas
        dpr={[1, maxDpr]}
        camera={{ position: [0, 1.12, 11.5], fov: 36, near: 0.1, far: 60 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          const onLost = (e: Event) => {
            e.preventDefault();
            setContextLost(true);
          };
          const onRestored = () => {
            setContextLost(false);
          };
          canvas.addEventListener('webglcontextlost', onLost);
          canvas.addEventListener('webglcontextrestored', onRestored);
        }}
      >
        <SceneLighting />
        {worldSlot ?? <DioramaWorld />}
        <StationScene />
        <Train3D />
        {weatherSlot ?? <WeatherEffects />}
      </Canvas>
    </div>
  );
}
