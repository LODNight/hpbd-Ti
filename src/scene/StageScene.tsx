import { useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { computeAtmospherePalette, journeyStore } from '../engine/journeyStore';
import { Train3D } from './Train3D';
import { StationScene } from './StationScene';
import { DioramaWorld } from './DioramaWorld';
import { WeatherEffects } from './WeatherEffects';

function SceneLighting() {
  const [ambientRef, setAmbientRef] = useState<THREE.AmbientLight | null>(null);
  const [dirRef, setDirRef] = useState<THREE.DirectionalLight | null>(null);
  const tempColor = new THREE.Color();

  useFrame(({ scene }) => {
    const atmo = computeAtmospherePalette(journeyStore.progress);
    const dim = 1 - atmo.tunnelDarkness * 0.75;
    if (ambientRef) {
      ambientRef.intensity = (0.55 + atmo.lightIntensity * 0.35) * dim;
    }
    if (dirRef) {
      dirRef.intensity = atmo.lightIntensity * 0.9 * dim;
    }
    if (scene.fog instanceof THREE.Fog) {
      tempColor.set(atmo.fogColor);
      scene.fog.color.copy(tempColor);
    }
  });

  return (
    <>
      <fog attach="fog" args={['#efeae0', 14, 34]} />
      <ambientLight ref={setAmbientRef} intensity={0.85} color="#fff7ec" />
      <directionalLight
        ref={setDirRef}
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
      <div className="absolute inset-0 flex items-center justify-center bg-[#eef3ee] text-[#2c332e] p-6 text-center">
        <p className="text-sm">
          Trình duyệt vừa tạm nghỉ đồ họa 3D. Chạm để tải lại chuyến tàu nhé.
        </p>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 w-full h-full">
      <Canvas
        dpr={[1, maxDpr]}
        camera={{ position: [0, 1.35, 11.5], fov: 36, near: 0.1, far: 60 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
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
