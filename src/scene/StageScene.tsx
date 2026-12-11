import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { computeAtmospherePalette, journeyStore } from '../engine/journeyStore';
import { Train3D } from './Train3D';
import { StationScene } from './StationScene';
import { DioramaWorld } from './DioramaWorld';
import { WeatherEffects } from './WeatherEffects';

function SceneLighting() {
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const dirRef = useRef<THREE.DirectionalLight>(null);
  const fogColorRef = useRef(new THREE.Color());
  const sunColorRef = useRef(new THREE.Color());
  const hemiSkyRef = useRef(new THREE.Color());
  const hemiGroundRef = useRef(new THREE.Color());
  const { camera } = useThree();

  // Keep camera level horizontally so the train sits cleanly near the bottom edge
  // and the 58%-horizon backdrops fill 100% of the viewport down to the bottom edge.
  useEffect(() => {
    camera.lookAt(0, 2.08, 0);
  }, [camera]);

  useFrame(({ scene }) => {
    const atmo = computeAtmospherePalette(journeyStore.progress);
    const dim = 1 - atmo.tunnelDarkness * 0.74;
    if (ambientRef.current) {
      ambientRef.current.intensity = (0.35 + atmo.lightIntensity * 0.22) * dim;
    }
    if (hemiRef.current) {
      hemiSkyRef.current.set(atmo.hemiSkyColor);
      hemiGroundRef.current.set(atmo.hemiGroundColor);
      hemiRef.current.color.copy(hemiSkyRef.current);
      hemiRef.current.groundColor.copy(hemiGroundRef.current);
      hemiRef.current.intensity = (0.55 + atmo.lightIntensity * 0.25) * dim;
    }
    if (dirRef.current) {
      dirRef.current.position.set(atmo.sunPosition[0], atmo.sunPosition[1], atmo.sunPosition[2]);
      sunColorRef.current.set(atmo.sunColor);
      dirRef.current.color.copy(sunColorRef.current);
      dirRef.current.intensity = atmo.lightIntensity * 0.92 * dim;
    }
    if (scene.fog instanceof THREE.Fog) {
      fogColorRef.current.set(atmo.fogColor);
      scene.fog.color.copy(fogColorRef.current);
    }
  });

  return (
    <>
      <fog attach="fog" args={['#efeae0', 14, 34]} />
      <ambientLight ref={ambientRef} intensity={0.6} color="#fff7ec" />
      <hemisphereLight ref={hemiRef} args={['#cfe5f2', '#89a878', 0.85]} />
      <directionalLight
        ref={dirRef}
        position={[-9, 5.5, 6]}
        intensity={1.05}
        color="#fff0cf"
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
        camera={{ position: [0, 2.08, 11.5], fov: 36, near: 0.1, far: 60 }}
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
