import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { journeyStore } from '../engine/journeyStore';
import { detectQualityTier, isWebGLSupported } from '../engine/deviceProfile';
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
  const lastSyncedProgressRef = useRef(-1);

  useEffect(() => {
    camera.lookAt(0, 2.08, 0);
  }, [camera]);

  useFrame(({ scene }) => {
    if (journeyStore.progress !== lastSyncedProgressRef.current) {
      lastSyncedProgressRef.current = journeyStore.progress;
      journeyStore.refreshAtmosphere();
    }
    const atmo = journeyStore.atmosphere;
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

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export interface StageSceneProps {
  worldSlot?: React.ReactNode;
  weatherSlot?: React.ReactNode;
}

export function StageScene({ worldSlot, weatherSlot }: StageSceneProps) {
  const [webglAvailable] = useState(() => isWebGLSupported());
  const [contextLost, setContextLost] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [maxDpr, setMaxDpr] = useState(1.5);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    journeyStore.qualityTier = detectQualityTier();
    const updateDpr = () => {
      const longest = Math.max(window.innerWidth, window.innerHeight);
      const cap = journeyStore.qualityTier === 'performance' ? 1.25 : 1.5;
      setMaxDpr(longest < 1000 ? cap : 1.75);
    };
    updateDpr();
    window.addEventListener('resize', updateDpr);
    return () => window.removeEventListener('resize', updateDpr);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    return () => {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
    };
  }, [sceneReady]);

  const fallbackUi = (
    <div
      data-testid="webgl-fallback"
      className="absolute inset-0 flex flex-col items-center justify-end bg-gradient-to-b from-[#b7d4df] via-[#e7efe7] to-[#87aa7e] p-6 pb-16 text-center text-[#2c332e]"
    >
      <p className="dialogue-glass max-w-md rounded-2xl px-4 py-2 text-xs leading-relaxed">
        Thiết bị hiện chưa bật đồ họa 3D WebGL — bạn vẫn có thể kéo qua trái để xem toàn bộ ảnh kỷ niệm và lời chúc nhé.
      </p>
    </div>
  );

  if (!webglAvailable) {
    return fallbackUi;
  }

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
    <div className="relative h-full w-full">
      {!sceneReady && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#eef3ee]">
          <span className="dialogue-glass rounded-full px-4 py-1.5 text-xs text-[#4b5750]">
            Đang chuẩn bị chuyến tàu...
          </span>
        </div>
      )}
      <WebGLErrorBoundary fallback={fallbackUi}>
        <div className="absolute inset-0 h-full w-full">
          <Canvas
            dpr={[1, maxDpr]}
            camera={{ position: [0, 2.08, 11.5], fov: 36, near: 0.1, far: 60 }}
            gl={{ antialias: journeyStore.qualityTier !== 'performance', powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              canvasRef.current = gl.domElement;
              setSceneReady(true);
            }}
          >
            <SceneLighting />
            {worldSlot ?? <DioramaWorld />}
            <StationScene />
            <Train3D />
            {weatherSlot ?? <WeatherEffects />}
          </Canvas>
        </div>
      </WebGLErrorBoundary>
    </div>
  );
}
