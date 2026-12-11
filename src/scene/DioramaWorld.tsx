import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { journeyStore } from '../engine/journeyStore';

export const WORLD_SPAN = 220;

export const STAGE_BACKDROP_URLS = [
  '/backgrounds/stage-1-meadow.jpg',
  '/backgrounds/stage-2-mountains.jpg',
  '/backgrounds/stage-3-storm.jpg',
  '/backgrounds/stage-4-flowers.jpg',
  '/backgrounds/stage-5-night.jpg',
] as const;

export const GRASS_TEXTURE_URL = '/backgrounds/grass-meadow-texture.jpg';

export function computeParallaxX(
  progress: number,
  depthFactor: number,
  worldSpan = WORLD_SPAN
): number {
  return -progress * worldSpan * depthFactor;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

/**
 * Tính trọng số crossfade mượt [0..1] cho 5 bức phông nền hội họa theo tiến độ `progress`.
 */
export function computeBackdropWeights(progress: number): [number, number, number, number, number] {
  const p = Math.min(Math.max(Number.isFinite(progress) ? progress : 0, 0), 1);
  const t12 = smoothstep(0.11, 0.145, p); // Chặng 1 meadow -> Chặng 2A grand canyon
  const t23 = smoothstep(0.225, 0.265, p); // Chặng 2A grand canyon -> Chặng 2B calm sea & storm
  // Swap overcast storm sky -> pastel flower meadow completely inside the Luminous Crystal Cave (0.49 - 0.53)
  // so GA NHỮNG VẤT VẢ (0.441) stays on its misty rocky mountain backdrop without premature flowers.
  const t34 = smoothstep(0.49, 0.53, p);
  const t45 = smoothstep(0.665, 0.705, p); // Chặng 3 outdoor flower meadow -> Chặng 4 birthday & Chặng 5 night

  const w1 = 1 - t12;
  const w2 = t12 * (1 - t23);
  const w3 = t23 * (1 - t34);
  const w4 = t34 * (1 - t45);
  const w5 = t45;

  return [w1, w2, w3, w4, w5];
}

function createMountainShape(peaks: [number, number][], baseY = -3.5): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(peaks[0][0], baseY);
  for (const [x, y] of peaks) {
    shape.lineTo(x, y);
  }
  shape.lineTo(peaks[peaks.length - 1][0], baseY);
  shape.closePath();
  return shape;
}

/**
 * Lớp phông nền hội họa 5 chặng (Nano Banana) kết hợp parallax nhẹ + crossfade mượt.
 */
function StorybookBackdrop() {
  const groupRef = useRef<THREE.Group>(null);
  const matRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    return STAGE_BACKDROP_URLS.map((url) => {
      const tex = loader.load(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      return tex;
    });
  }, []);

  useEffect(() => {
    return () => {
      for (const tex of textures) {
        tex.dispose();
      }
    };
  }, [textures]);

  useFrame(() => {
    const p = journeyStore.progress;
    const weights = computeBackdropWeights(p);
    if (groupRef.current) {
      groupRef.current.position.x = (0.5 - p) * 5.5;
    }
    for (let i = 0; i < 5; i++) {
      const mat = matRefs.current[i];
      if (!mat) continue;
      const w = weights[i];
      mat.opacity = w;
      mat.visible = w > 0.005;
    }
  });

  return (
    <group ref={groupRef} position={[0, 2.35, -16]}>
      {textures.map((tex, idx) => (
        <mesh key={idx} position={[0, 0, idx * 0.02]}>
          <planeGeometry args={[44, 21]} />
          <meshBasicMaterial
            ref={(el) => {
              matRefs.current[idx] = el;
            }}
            map={tex}
            transparent
            opacity={idx === 0 ? 1 : 0}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function SkyBackdrop() {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const topColor = useMemo(() => new THREE.Color('#b7d4df'), []);
  const bottomColor = useMemo(() => new THREE.Color('#f7efe1'), []);

  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color('#b7d4df') },
      uBottom: { value: new THREE.Color('#f7efe1') },
    }),
    []
  );

  useFrame(() => {
    const atmo = journeyStore.atmosphere;
    if (matRef.current) {
      topColor.set(atmo.skyTop);
      bottomColor.set(atmo.skyBottom);
      matRef.current.uniforms.uTop.value.copy(topColor);
      matRef.current.uniforms.uBottom.value.copy(bottomColor);
    }
  });

  return (
    <mesh position={[0, 2.2, -18.5]}>
      <planeGeometry args={[70, 28]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        depthWrite={false}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uTop;
          uniform vec3 uBottom;
          varying vec2 vUv;
          void main() {
            vec3 col = mix(uBottom, uTop, smoothstep(0.1, 0.92, vUv.y));
            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  );
}

/**
 * Ngôi nhà nhỏ phong cách đồng quê Ghibli với mái ngói, ống khói nhẹ, cửa sổ sáng ấm và hàng cây.
 */
function Cottage({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  const smokeRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!smokeRef.current) return;
    const t = state.clock.elapsedTime;
    smokeRef.current.position.y = 1.38 + ((t * 0.25) % 0.45);
    smokeRef.current.position.x = 0.34 - ((t * 0.12) % 0.22);
    const fade = 1 - ((t * 0.25) % 0.45) / 0.45;
    smokeRef.current.scale.setScalar(0.12 + (1 - fade) * 0.16);
  });

  return (
    <group position={position} scale={scale}>
      {/* Stone foundation */}
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[1.38, 0.16, 0.72]} />
        <meshStandardMaterial color="#8f897e" roughness={0.95} />
      </mesh>
      {/* Cream plaster cottage walls */}
      <mesh position={[0, 0.52, 0]}>
        <boxGeometry args={[1.28, 0.76, 0.64]} />
        <meshStandardMaterial color="#f5ebd8" roughness={0.85} />
      </mesh>
      {/* Wooden timber trim beams */}
      <mesh position={[-0.62, 0.52, 0.325]}>
        <boxGeometry args={[0.07, 0.76, 0.03]} />
        <meshStandardMaterial color="#7d5c46" roughness={0.85} />
      </mesh>
      <mesh position={[0.62, 0.52, 0.325]}>
        <boxGeometry args={[0.07, 0.76, 0.03]} />
        <meshStandardMaterial color="#7d5c46" roughness={0.85} />
      </mesh>
      {/* Pitched overhanging terracotta roof */}
      <mesh position={[0, 1.12, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.08, 0.64, 4]} />
        <meshStandardMaterial color="#b96d57" roughness={0.78} />
      </mesh>
      {/* Brick chimney + drifting wisp of smoke */}
      <mesh position={[0.34, 1.24, -0.05]}>
        <boxGeometry args={[0.16, 0.34, 0.16]} />
        <meshStandardMaterial color="#9c6855" roughness={0.9} />
      </mesh>
      <mesh ref={smokeRef} position={[0.34, 1.48, -0.05]}>
        <sphereGeometry args={[1, 7, 7]} />
        <meshBasicMaterial color="#fbf8f2" transparent opacity={0.55} />
      </mesh>
      {/* Wooden front door */}
      <mesh position={[-0.24, 0.38, 0.33]}>
        <planeGeometry args={[0.26, 0.48]} />
        <meshStandardMaterial color="#6e503f" roughness={0.9} />
      </mesh>
      {/* Warm glowing windows */}
      <mesh position={[0.28, 0.54, 0.33]}>
        <planeGeometry args={[0.28, 0.24]} />
        <meshStandardMaterial color="#ffebb5" emissive="#ffd175" emissiveIntensity={0.85} />
      </mesh>
      {/* Soft cypress tree next to cottage */}
      <group position={[-0.95, 0, -0.1]}>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.05, 0.07, 0.5, 6]} />
          <meshStandardMaterial color="#6f5341" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.72, 0]}>
          <coneGeometry args={[0.3, 0.95, 7]} />
          <meshStandardMaterial color="#588059" roughness={0.88} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Cánh đồng cỏ lượn lờ trong gió: sóng gió lan truyền liên tục theo trục X.
 */
function MeadowGrassPatch({ offsetX, spanX = 48 }: { offsetX: number; spanX?: number }) {
  const tuftCount = journeyStore.qualityTier === 'performance' ? 96 : 175;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tufts = useMemo(() => {
    const palette = ['#68995e', '#7fb06d', '#98c47c', '#588653', '#b3d188'];
    return Array.from({ length: tuftCount }, (_, i) => {
      const seed = Math.sin(i * 19.317) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const x = offsetX + (i / tuftCount) * spanX;
      const y = -0.94 + frac * 0.44;
      const z = 0.22 + (i % 4) * 0.12;
      const h = 0.24 + (i % 5) * 0.06;
      const w = 0.085 + (i % 3) * 0.025;
      return {
        x,
        y,
        z,
        h,
        w,
        color: new THREE.Color(palette[i % palette.length]),
      };
    });
  }, [offsetX, spanX]);

  useEffect(() => {
    if (!meshRef.current) return;
    for (let i = 0; i < tuftCount; i++) {
      meshRef.current.setColorAt(i, tufts[i].color);
    }
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  }, [tufts]);

  useFrame((state) => {
    if (!meshRef.current || journeyStore.isPaused) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < tuftCount; i++) {
      const g = tufts[i];
      // Traveling wind wave rippling smoothly across the meadow
      const gust = Math.sin(t * 2.5 - g.x * 0.48) * 0.26 + Math.sin(t * 1.1 - g.x * 0.18) * 0.12;
      dummy.position.set(g.x + gust * 0.08, g.y, g.z);
      dummy.rotation.set(0, 0, -0.08 + gust);
      dummy.scale.set(g.w, g.h, 1);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, tuftCount]}>
      <coneGeometry args={[1, 2.3, 3]} />
      <meshStandardMaterial roughness={0.85} />
    </instancedMesh>
  );
}

function FlowerMeadowPatch({ offsetX, spanX = 52 }: { offsetX: number; spanX?: number }) {
  const flowerCount = journeyStore.qualityTier === 'performance' ? 92 : 170;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const flowers = useMemo(() => {
    const palette = ['#f4a7b9', '#fbe28c', '#fff9f0', '#cbb4e8', '#f6c29f'];
    return Array.from({ length: flowerCount }, (_, i) => {
      const seed = Math.sin(i * 12.9898) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const x = offsetX + (i / flowerCount) * spanX - 2;
      const y = -0.82 + frac * 0.85;
      const z = 0.25 + (i % 4) * 0.1;
      const scale = 0.085 + (i % 4) * 0.035;
      return { x, y, z, scale, color: new THREE.Color(palette[i % palette.length]), phase: i * 0.7 };
    });
  }, [offsetX, spanX]);

  useEffect(() => {
    if (!meshRef.current) return;
    for (let i = 0; i < flowerCount; i++) {
      meshRef.current.setColorAt(i, flowers[i].color);
    }
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  }, [flowers]);

  useFrame((state) => {
    if (!meshRef.current || journeyStore.isPaused) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < flowerCount; i++) {
      const f = flowers[i];
      const sway = Math.sin(t * 2.1 - f.x * 0.35 + f.phase * 0.2) * 0.06;
      dummy.position.set(f.x + sway, f.y, f.z);
      dummy.scale.setScalar(f.scale);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, flowerCount]}>
      <circleGeometry args={[1, 6]} />
      <meshStandardMaterial roughness={0.65} />
    </instancedMesh>
  );
}

/**
 * Mặt biển Chặng 3 (không núi): ban đầu biển lặng sóng, sau đó sóng dâng lớn dần theo scroll
 * kết hợp bọt sóng trắng khi bước vào giông bão.
 */
function OceanWaves() {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uStorm: { value: 0 },
      uScroll: { value: 0 },
    }),
    []
  );

  useFrame((state) => {
    if (!matRef.current) return;
    const p = journeyStore.progress;
    const atmo = journeyStore.atmosphere;
    if (!journeyStore.isPaused) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
    matRef.current.uniforms.uOpacity.value = atmo.oceanFactor;
    matRef.current.uniforms.uStorm.value = atmo.weatherIntensity;
    matRef.current.uniforms.uScroll.value = p * 35.0;
    matRef.current.visible = atmo.oceanFactor > 0.01;
  });

  return (
    <mesh position={[0, -0.55, -2.1]}>
      <planeGeometry args={[32, 4.4]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform float uOpacity;
          uniform float uStorm;
          uniform float uScroll;
          varying vec2 vUv;

          void main() {
            if (uOpacity <= 0.01) discard;

            // Calm gentle ripples when uStorm ~ 0, surging tall waves as uStorm -> 1
            float amp1 = mix(0.018, 0.14, uStorm);
            float amp2 = mix(0.014, 0.11, uStorm);
            float amp3 = mix(0.01, 0.085, uStorm);
            float speed = mix(0.9, 2.9, uStorm);

            float x = vUv.x * 16.0 + uScroll;

            // 3 layered ocean wave horizons
            float hBack = 0.66 + sin(x * 0.9 + uTime * speed * 0.7) * amp3;
            float hMid  = 0.50 + sin(x * 1.35 - uTime * speed * 1.1) * amp2 + cos(x * 2.4 + uTime * speed) * amp2 * 0.35;
            float hFore = 0.32 + sin(x * 1.85 + uTime * speed * 1.45) * amp1 + sin(x * 3.2 - uTime * speed * 1.2) * amp1 * 0.35;

            vec3 deepCol = mix(vec3(0.38, 0.55, 0.65), vec3(0.18, 0.29, 0.39), uStorm);
            vec3 midCol  = mix(vec3(0.45, 0.64, 0.73), vec3(0.24, 0.37, 0.48), uStorm);
            vec3 foreCol = mix(vec3(0.32, 0.51, 0.62), vec3(0.16, 0.27, 0.36), uStorm);
            vec3 foamCol = vec3(0.88, 0.94, 0.98);

            vec3 col = vec3(0.0);
            float alpha = 0.0;

            if (vUv.y < hBack) {
              col = deepCol;
              alpha = 0.85;
              float foam = smoothstep(0.018, 0.0, abs(vUv.y - hBack)) * (0.25 + uStorm * 0.55);
              col = mix(col, foamCol, foam);
            }
            if (vUv.y < hMid) {
              col = midCol;
              alpha = 0.92;
              float foam = smoothstep(0.022, 0.0, abs(vUv.y - hMid)) * (0.3 + uStorm * 0.65);
              col = mix(col, foamCol, foam);
            }
            if (vUv.y < hFore) {
              col = foreCol;
              alpha = 0.96;
              float foam = smoothstep(0.026, 0.0, abs(vUv.y - hFore)) * (0.35 + uStorm * 0.72);
              col = mix(col, foamCol, foam);
            }

            if (alpha <= 0.01) discard;
            gl_FragColor = vec4(col, alpha * uOpacity);
          }
        `}
      />
    </mesh>
  );
}

function createCaveButtressShape(isExit: boolean): THREE.Shape {
  const dir = isExit ? -1 : 1;
  const s = new THREE.Shape();
  // Organic rocky cliff buttress curving seamlessly from ground level into the overhead arch
  s.moveTo(-2.3 * dir, -1.6);
  s.lineTo(-1.85 * dir, 0.55);
  s.lineTo(-1.35 * dir, 2.05);
  s.lineTo(-0.45 * dir, 3.3);
  s.lineTo(1.25 * dir, 4.55);
  s.lineTo(1.25 * dir, 2.25);
  s.quadraticCurveTo(-0.35 * dir, 2.05, -0.85 * dir, 0.85);
  s.lineTo(-0.95 * dir, -1.6);
  s.closePath();
  return s;
}

function createTunnelRoofArchShape(isExit: boolean, span = 5.6): THREE.Shape {
  const dir = isExit ? -1 : 1;
  const s = new THREE.Shape();
  // Cutaway overhead rocky roof arch (y >= 2.15) trimmed to meet cleanly at tunnel midpoint
  s.moveTo(-2.0 * dir, 1.55);
  s.lineTo(-1.3 * dir, 2.25);
  s.lineTo(-0.35 * dir, 3.35);
  s.lineTo(1.2 * dir, 4.7);
  s.lineTo(Math.min(3.2, span * 0.55) * dir, 5.85);
  s.lineTo(span * dir, 6.15);
  s.lineTo(span * dir, 2.42);
  s.lineTo(1.35 * dir, 2.3);
  s.quadraticCurveTo(0.05 * dir, 2.02, -1.1 * dir, 1.65);
  s.closePath();
  return s;
}

function createCrystalRoofArchShape(isExit: boolean, span = 9.3): THREE.Shape {
  const dir = isExit ? -1 : 1;
  const s = new THREE.Shape();
  // Overhead rocky cave arch only (y >= 2.25) trimmed cleanly to meet at midpoint 0.517
  s.moveTo(-2.0 * dir, 1.58);
  s.lineTo(-1.35 * dir, 2.22);
  s.lineTo(-0.45 * dir, 3.25);
  s.lineTo(1.2 * dir, 4.4);
  s.lineTo(3.4 * dir, 5.75);
  s.lineTo(span * dir, 6.15);
  s.lineTo(span * dir, 2.45);
  s.lineTo(1.55 * dir, 2.35);
  s.quadraticCurveTo(0.15 * dir, 2.0, -1.1 * dir, 1.68);
  s.closePath();
  return s;
}

/**
 * Vách núi đá tự nhiên cho cửa hầm Chặng 2 hoặc vòm Hang Pha Lê Chặng 3.
 * Dùng trụ vách đá cong tự nhiên (không khối hộp thô) và vòm mái cắt lớp ở z = 0.98.
 */
function MountainCavePortal({
  anchorProgress,
  isExit = false,
  tone = 'rock',
}: {
  anchorProgress: number;
  isExit?: boolean;
  tone?: 'rock' | 'crystal';
}) {
  const groupRef = useRef<THREE.Group>(null);
  const dir = isExit ? -1 : 1;
  const isCrystal = tone === 'crystal';

  const overhangGeo = useMemo(
    () =>
      new THREE.ShapeGeometry(
        isCrystal ? createCrystalRoofArchShape(isExit, 9.3) : createTunnelRoofArchShape(isExit, 5.6)
      ),
    [isCrystal, isExit]
  );
  const buttressGeo = useMemo(
    () => new THREE.ShapeGeometry(createCaveButtressShape(isExit)),
    [isExit]
  );

  useEffect(() => {
    return () => {
      overhangGeo.dispose();
      buttressGeo.dispose();
    };
  }, [overhangGeo, buttressGeo]);

  useFrame(() => {
    if (!groupRef.current) return;
    const offsetX = (anchorProgress - journeyStore.progress) * WORLD_SPAN;
    groupRef.current.position.x = offsetX;
    groupRef.current.visible = Math.abs(offsetX) < 34;
  });

  const backColor = isCrystal ? '#4d5678' : isExit ? '#566266' : '#4a545e';
  const frontColor = isCrystal ? '#606b91' : isExit ? '#637073' : '#55616b';

  return (
    <group ref={groupRef} position={[0, -0.95, 0]}>
      {/* Seamless curved rocky cliff buttress behind the tracks (no gaps or boxy pillars) */}
      <mesh geometry={buttressGeo} position={[0, 0, -0.65]}>
        <meshStandardMaterial color={backColor} roughness={0.95} />
      </mesh>

      {/* Overhead cutaway rocky roof arch */}
      <mesh geometry={overhangGeo} position={[0, 0, 0.98]}>
        <meshStandardMaterial color={frontColor} roughness={0.94} />
      </mesh>
      <mesh position={[-0.95 * dir, 1.88, 1.06]} rotation={[0.2, 0.3, -0.25]}>
        <dodecahedronGeometry args={[0.45, 0]} />
        <meshStandardMaterial color={isCrystal ? '#7e89b3' : isExit ? '#74827d' : '#64707a'} roughness={0.92} />
      </mesh>
      <mesh position={[0.55 * dir, 2.48, 1.08]} rotation={[0.1, -0.4, 0.2]}>
        <dodecahedronGeometry args={[0.62, 0]} />
        <meshStandardMaterial color={isCrystal ? '#606b91' : isExit ? '#637170' : '#535f69'} roughness={0.95} />
      </mesh>
      {isCrystal && (
        <>
          <mesh position={[-0.45 * dir, 1.92, 1.12]} rotation={[0.1, 0.2, -0.35]}>
            <octahedronGeometry args={[0.28, 0]} />
            <meshStandardMaterial color="#a8d8ff" emissive="#88c2ff" emissiveIntensity={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0.2 * dir, 2.15, 1.14]} rotation={[-0.1, 0.4, 0.25]}>
            <octahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial color="#d9c2ff" emissive="#b89aff" emissiveIntensity={0.7} roughness={0.3} />
          </mesh>
        </>
      )}
    </group>
  );
}

/**
 * Không gian bên trong Đường Hầm Đá Chặng 2C (0.366 -> 0.414):
 * Vòm đá cắt lớp hình núi thấp phía sau đường ray (không nhô góc vuông lên trời),
 * kết hợp khung vòm gỗ và đèn tường vàng ấm để đoàn tàu luôn rõ ràng.
 */
function RockTunnelEnvironment() {
  const groupRef = useRef<THREE.Group>(null);
  const ribPositions = useMemo(() => [-3.2, -1.6, 0, 1.6, 3.2], []);
  const sconcePositions = useMemo(() => [-2.8, -0.95, 0.95, 2.8], []);

  const backVaultGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-6.2, -1.5);
    s.lineTo(-5.5, 1.65);
    s.lineTo(-3.4, 2.85);
    s.lineTo(0, 3.15);
    s.lineTo(3.4, 2.85);
    s.lineTo(5.5, 1.65);
    s.lineTo(6.2, -1.5);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, []);

  useEffect(() => {
    return () => {
      backVaultGeo.dispose();
    };
  }, [backVaultGeo]);

  useFrame(() => {
    if (!groupRef.current) return;
    const offsetX = (0.39 - journeyStore.progress) * WORLD_SPAN;
    groupRef.current.position.x = offsetX;
    groupRef.current.visible = Math.abs(offsetX) < 28;
  });

  return (
    <group ref={groupRef} visible={false}>
      {/* Arched cutaway slate-stone back wall (stays neatly beneath rocky mountain silhouette) */}
      <mesh geometry={backVaultGeo} position={[0, 0, -1.55]}>
        <meshStandardMaterial color="#3c4757" emissive="#1d2430" emissiveIntensity={0.45} roughness={0.94} />
      </mesh>
      {/* Lower stone masonry dado along track level */}
      <mesh position={[0, -0.78, -1.42]}>
        <planeGeometry args={[11.6, 1.25]} />
        <meshStandardMaterial color="#4a5668" emissive="#222a36" emissiveIntensity={0.35} roughness={0.93} />
      </mesh>
      {/* Timber & stone support arch ribs for 2.5D architectural parallax */}
      {ribPositions.map((rx) => (
        <group key={rx} position={[rx, 0, -1.18]}>
          <mesh position={[0, 0.52, 0]}>
            <boxGeometry args={[0.32, 3.4, 0.26]} />
            <meshStandardMaterial color="#574d45" roughness={0.9} />
          </mesh>
          <mesh position={[0, 2.22, 0.14]}>
            <boxGeometry args={[1.05, 0.28, 0.34]} />
            <meshStandardMaterial color="#665b52" roughness={0.88} />
          </mesh>
        </group>
      ))}
      {/* Warm tunnel wall sconces softly illuminating the stone behind the train */}
      {sconcePositions.map((sx) => (
        <group key={sx} position={[sx, 1.08, -1.12]}>
          <mesh>
            <boxGeometry args={[0.14, 0.22, 0.12]} />
            <meshStandardMaterial color="#6e5a47" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.04, 0.08]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshBasicMaterial color="#ffe2a8" />
          </mesh>
          <mesh position={[0, 0.04, 0.04]}>
            <circleGeometry args={[0.72, 16]} />
            <meshBasicMaterial color="#ffd48a" transparent opacity={0.28} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Hang Pha Lê Phát Sáng của Chặng 3 (0.470 -> 0.558):
 * Không gian màu nước pastel xanh lam / tím nhạt / hồng / vàng ấm với vòm đá nhiều lớp,
 * cụm tinh thể đa mũi bám vách đá & phản chiếu dịu trên đường ray, mở ra nắng sớm thảo nguyên.
 */
function CrystalCaveEnvironment() {
  const groupRef = useRef<THREE.Group>(null);
  const vaultMatRef = useRef<THREE.ShaderMaterial>(null);
  const crystalRef = useRef<THREE.InstancedMesh>(null);
  const sheenMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const exitGlowMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const isPerfTier = journeyStore.qualityTier === 'performance';
  const clusterCount = isPerfTier ? 12 : 20;
  const spiresPerCluster = 3;
  const crystalCount = clusterCount * spiresPerCluster;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);
  const archPositions = useMemo(() => [-6.0, -3.6, -1.2, 1.2, 3.6, 6.0], []);

  const vaultUniforms = useMemo(
    () => ({
      uOpacity: { value: 0 },
    }),
    []
  );

  const crystalSeeds = useMemo(() => {
    const palette = ['#8ecae6', '#cbb7ff', '#f4acb7', '#ffe3a3', '#a0e7e5'];
    const list: {
      x: number;
      y: number;
      z: number;
      scaleW: number;
      scaleH: number;
      tilt: number;
      phase: number;
      color: string;
    }[] = [];

    for (let c = 0; c < clusterCount; c++) {
      const seed = Math.sin(c * 17.431 + 1.3) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const isCeiling = c % 3 !== 0;
      const baseX = -8.6 + (c / Math.max(clusterCount - 1, 1)) * 17.2;
      const baseY = isCeiling ? 2.22 + frac * 0.95 : -0.82 + frac * 0.32;
      const baseZ = isCeiling ? -0.95 + (c % 3) * 0.35 : -1.18;
      const baseColor = palette[c % palette.length];

      for (let s = 0; s < spiresPerCluster; s++) {
        const spread = s === 0 ? 0 : s === 1 ? -1 : 1;
        const heightMult = s === 0 ? 1.0 : 0.66;
        const scaleW = (0.14 + (c % 3) * 0.045) * (s === 0 ? 1 : 0.78);
        const scaleH = (0.48 + (c % 4) * 0.14) * heightMult;
        const tilt = spread * 0.38 + (frac - 0.5) * 0.2 + (isCeiling ? Math.PI : 0);
        list.push({
          x: baseX + spread * 0.18,
          y: baseY + (isCeiling ? -0.05 : 0.05) * Math.abs(spread),
          z: baseZ + s * 0.06,
          scaleW,
          scaleH,
          tilt,
          phase: c * 0.72 + s * 0.4,
          color: s === 2 ? palette[(c + 1) % palette.length] : baseColor,
        });
      }
    }
    return list;
  }, [clusterCount]);

  useEffect(() => {
    if (!crystalRef.current) return;
    for (let i = 0; i < crystalCount; i++) {
      tempColor.set(crystalSeeds[i].color);
      crystalRef.current.setColorAt(i, tempColor);
    }
    if (crystalRef.current.instanceColor) {
      crystalRef.current.instanceColor.needsUpdate = true;
    }
  }, [crystalCount, crystalSeeds, tempColor]);

  useFrame((state) => {
    const p = journeyStore.progress;
    const atmo = journeyStore.atmosphere;
    const f = atmo.crystalCaveFactor;

    if (groupRef.current) {
      groupRef.current.position.x = (0.517 - p) * WORLD_SPAN;
      groupRef.current.visible = f > 0.005 || atmo.crystalExitLight > 0.005;
    }
    if (vaultMatRef.current) {
      vaultMatRef.current.uniforms.uOpacity.value = f * 0.94;
    }
    if (sheenMatRef.current) {
      sheenMatRef.current.opacity = f * 0.28;
    }
    if (exitGlowMatRef.current) {
      exitGlowMatRef.current.opacity = atmo.crystalExitLight * 0.44;
    }
    if (crystalRef.current && f > 0.005) {
      const t = journeyStore.isPaused ? 0 : state.clock.elapsedTime;
      for (let i = 0; i < crystalCount; i++) {
        const c = crystalSeeds[i];
        const pulse = 0.93 + Math.sin(t * 1.4 + c.phase) * 0.07;
        dummy.position.set(c.x, c.y, c.z);
        dummy.rotation.set(0, c.phase * 0.4, c.tilt);
        dummy.scale.set(c.scaleW * f * pulse, c.scaleH * f * pulse, c.scaleW * f * pulse);
        dummy.updateMatrix();
        crystalRef.current.setMatrixAt(i, dummy.matrix);
      }
      crystalRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      {/* Soft luminous watercolor cave vault trimmed to 0.470..0.558 */}
      <mesh position={[0, 1.85, -2.2]}>
        <planeGeometry args={[21.5, 11.5]} />
        <shaderMaterial
          ref={vaultMatRef}
          uniforms={vaultUniforms}
          transparent
          depthWrite={false}
          vertexShader={`
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform float uOpacity;
            varying vec2 vUv;
            void main() {
              if (uOpacity <= 0.005) discard;
              vec3 ceilingCol = vec3(0.21, 0.28, 0.44);
              vec3 midCol = vec3(0.41, 0.39, 0.59);
              vec3 glowCol = vec3(0.59, 0.62, 0.82);
              vec3 col = mix(glowCol, midCol, smoothstep(0.0, 0.5, vUv.y));
              col = mix(col, ceilingCol, smoothstep(0.55, 1.0, vUv.y));
              float edgeSoft = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
              gl_FragColor = vec4(col, uOpacity * edgeSoft);
            }
          `}
        />
      </mesh>

      {/* Recessed stone cave rib arches tucked cleanly inside the cavern vault */}
      {archPositions.map((ax) => (
        <group key={ax} position={[ax, 0, -1.65]}>
          <mesh position={[0, 0.85, 0]}>
            <boxGeometry args={[0.52, 3.9, 0.28]} />
            <meshStandardMaterial color="#3c4466" roughness={0.94} />
          </mesh>
          <mesh position={[0, 2.7, 0.12]}>
            <boxGeometry args={[1.35, 0.44, 0.32]} />
            <meshStandardMaterial color="#465078" roughness={0.92} />
          </mesh>
        </group>
      ))}

      {/* Lower stone crystal shelf anchoring floor clusters */}
      <mesh position={[0, -1.02, -1.28]}>
        <boxGeometry args={[19.4, 0.52, 0.45]} />
        <meshStandardMaterial color="#4a5378" roughness={0.95} />
      </mesh>

      {/* Clustered multi-spire pastel crystals anchored to ceiling & rock shelves */}
      <instancedMesh ref={crystalRef} args={[undefined, undefined, crystalCount]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.26} metalness={0.1} emissive="#9db5ff" emissiveIntensity={0.68} />
      </instancedMesh>

      {/* Subtle crystal reflection sheen on tracks & wet stone */}
      <mesh position={[0, -1.08, 0.42]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[19.8, 1.15]} />
        <meshBasicMaterial
          ref={sheenMatRef}
          color="#c5dcff"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>

      {/* Natural daylight welcoming beam at cave exit (right end of crystal cavern) */}
      <mesh position={[9.4, 1.5, -1.0]}>
        <circleGeometry args={[4.2, 24]} />
        <meshBasicMaterial
          ref={exitGlowMatRef}
          color="#fff4db"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/**
 * Tia nắng ấm nhẹ (trái vào buổi sáng Chặng 1, phải lúc hoàng hôn thảo nguyên hoa Chặng 4b)
 * giúp ánh sáng trên tàu 3D hòa quyện với tranh nền Nano Banana.
 */
function AtmosphericSunbeam() {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const beamColorRef = useRef(new THREE.Color('#fff2cf'));

  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color('#fff2cf') },
      uOpacity: { value: 0 },
      uSide: { value: -1 },
    }),
    []
  );

  useFrame(() => {
    if (!matRef.current) return;
    if (journeyStore.qualityTier === 'performance') {
      matRef.current.visible = false;
      return;
    }
    const atmo = journeyStore.atmosphere;
    beamColorRef.current.set(atmo.sunbeamColor);
    matRef.current.uniforms.uColor.value.copy(beamColorRef.current);
    matRef.current.uniforms.uOpacity.value = atmo.sunbeamOpacity;
    matRef.current.uniforms.uSide.value = atmo.sunbeamSide;
    matRef.current.visible = atmo.sunbeamOpacity > 0.005;
  });

  return (
    <mesh position={[0, 2.0, 1.45]}>
      <planeGeometry args={[34, 18]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uColor;
          uniform float uOpacity;
          uniform float uSide;
          varying vec2 vUv;

          void main() {
            if (uOpacity <= 0.005) discard;
            vec2 origin = vec2(uSide < 0.0 ? 0.12 : 0.88, 0.92);
            vec2 delta = vUv - origin;
            float dist = length(delta);
            float radial = smoothstep(0.95, 0.05, dist);
            float angle = atan(delta.y, delta.x);
            float ray = 0.65 + 0.35 * sin(angle * 10.0 + uSide * 1.5);
            float alpha = radial * ray * uOpacity;
            gl_FragColor = vec4(uColor, alpha);
          }
        `}
      />
    </mesh>
  );
}

/**
 * Lớp sương mờ dịu giữa ranh giới các chặng ngoài trời giúp chuyển cảnh mượt không gãy.
 */
function TransitionMistVeil() {
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const veilColorRef = useRef(new THREE.Color('#ead4b8'));

  useFrame(() => {
    if (!matRef.current) return;
    if (journeyStore.qualityTier === 'performance') {
      matRef.current.visible = false;
      return;
    }
    const atmo = journeyStore.atmosphere;
    veilColorRef.current.set(atmo.transitionVeilColor);
    matRef.current.color.copy(veilColorRef.current);
    matRef.current.opacity = atmo.transitionVeilOpacity;
    matRef.current.visible = atmo.transitionVeilOpacity > 0.005;
  });

  return (
    <mesh position={[0, 2.0, 1.5]}>
      <planeGeometry args={[32, 16]} />
      <meshBasicMaterial
        ref={matRef}
        color="#ead4b8"
        transparent
        opacity={0}
        depthWrite={false}
      />
    </mesh>
  );
}

export function DioramaWorld() {
  const farMountainsRef = useRef<THREE.Group>(null);
  const stage1MountainsMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const midLayerRef = useRef<THREE.Group>(null);
  const trackTiesRef = useRef<THREE.InstancedMesh>(null);
  const tunnelOverlayMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const tunnelCeilingMatRef = useRef<THREE.ShaderMaterial>(null);
  const exitBloomMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const groundMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const tunnelCeilingUniforms = useMemo(
    () => ({
      uOpacity: { value: 0 },
    }),
    []
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempGroundTint = useMemo(() => new THREE.Color('#f4f9ee'), []);
  const tempBrightBase = useMemo(() => new THREE.Color('#f7faf2'), []);
  const TIE_COUNT = 56;

  // Painterly Nano Banana tileable grass textures
  const { groundGrassTex, hillGrassTex } = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const gTex = loader.load(GRASS_TEXTURE_URL);
    gTex.colorSpace = THREE.SRGBColorSpace;
    gTex.wrapS = THREE.RepeatWrapping;
    gTex.wrapT = THREE.RepeatWrapping;
    gTex.repeat.set(14, 1.2);

    const hTex = loader.load(GRASS_TEXTURE_URL);
    hTex.colorSpace = THREE.SRGBColorSpace;
    hTex.wrapS = THREE.RepeatWrapping;
    hTex.wrapT = THREE.RepeatWrapping;
    hTex.repeat.set(0.2, 0.25);

    return { groundGrassTex: gTex, hillGrassTex: hTex };
  }, []);

  // Stage 1 distant soft mountains (only in Chặng 1, cleanly absent in Chặng 2B ocean!)
  const stage1MountainsGeo = useMemo(() => {
    const pts: [number, number][] = [
      [-10, -0.5],
      [-2, 1.4],
      [4, 0.5],
      [9, 2.2],
      [14, 0.9],
      [19, 1.9],
      [25, -0.5],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  // Stage 1 rolling meadow hills (progress 0.00 - 0.13 => midLayer x ~ -12..24)
  const meadowHillGeo = useMemo(() => {
    const pts: [number, number][] = [
      [-12, -0.9],
      [-2, -0.2],
      [5, -0.5],
      [11, -0.15],
      [18, -0.45],
      [24, -0.95],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  // Stage 2A Grand Canyon layered sandstone walls (progress 0.13 - 0.245 => midLayer x ~ 16..39)
  const canyonBackGeo = useMemo(() => {
    const pts: [number, number][] = [
      [16, -1.0],
      [20, 1.4],
      [24, 1.45],
      [27, 0.55],
      [30, 2.1],
      [33, 2.05],
      [35, 0.85],
      [37, 1.55],
      [39, -1.0],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  const canyonFrontGeo = useMemo(() => {
    const pts: [number, number][] = [
      [17, -1.0],
      [21, 0.65],
      [25, 0.6],
      [28, -0.25],
      [31, 0.95],
      [34.2, 0.72],
      [36.8, 0.05],
      [38.8, -0.55],
      [41.0, -1.35],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  // Coastal rocky headland ramping organically from Stormy Sea into Part 2 Rock Tunnel (p ~ 0.345..0.385)
  const seaToTunnelCliffGeo = useMemo(() => {
    const pts: [number, number][] = [
      [47.5, -1.35],
      [49.6, -0.25],
      [51.4, 0.95],
      [53.4, 2.35],
      [55.6, 2.75],
      [57.2, 1.9],
      [57.8, -1.35],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  // Tall misty rocky mountain pass ridge framing GA CHÔNG CHÊNH (0.441) and masking painted ocean horizon below
  const mountainStationRidgeGeo = useMemo(() => {
    const pts: [number, number][] = [
      [54.5, -1.35],
      [57.5, 2.6],
      [60.2, 3.75],
      [63.0, 2.85],
      [65.8, 4.15],
      [69.0, 3.35],
      [72.5, 2.15],
      [75.5, -1.35],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  const mountainStationForeGeo = useMemo(() => {
    const pts: [number, number][] = [
      [55.5, -1.35],
      [58.8, 1.45],
      [62.4, 1.85],
      [66.2, 1.65],
      [70.2, 2.05],
      [74.2, 0.85],
      [76.0, -1.35],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  // Stage 3 Outdoor Flower Meadow (after crystal cave exit 0.558 - 0.675 => midLayer x ~ 76..104)
  const flowerHillGeo = useMemo(() => {
    const pts: [number, number][] = [
      [76, -1.0],
      [81, -0.15],
      [86, -0.4],
      [91, -0.05],
      [96, -0.35],
      [100, -0.1],
      [104, -0.95],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  useEffect(() => {
    return () => {
      groundGrassTex.dispose();
      hillGrassTex.dispose();
      stage1MountainsGeo.dispose();
      meadowHillGeo.dispose();
      canyonBackGeo.dispose();
      canyonFrontGeo.dispose();
      seaToTunnelCliffGeo.dispose();
      mountainStationRidgeGeo.dispose();
      mountainStationForeGeo.dispose();
      flowerHillGeo.dispose();
    };
  }, [
    groundGrassTex,
    hillGrassTex,
    stage1MountainsGeo,
    meadowHillGeo,
    canyonBackGeo,
    canyonFrontGeo,
    seaToTunnelCliffGeo,
    mountainStationRidgeGeo,
    mountainStationForeGeo,
    flowerHillGeo,
  ]);

  useFrame(() => {
    const p = journeyStore.progress;
    const atmo = journeyStore.atmosphere;

    if (farMountainsRef.current) {
      farMountainsRef.current.position.x = computeParallaxX(p, 0.32);
    }
    if (stage1MountainsMatRef.current) {
      const mFade = 1 - smoothstep(0.105, 0.14, p);
      stage1MountainsMatRef.current.opacity = 0.78 * mFade;
      stage1MountainsMatRef.current.visible = mFade > 0.01;
    }
    if (midLayerRef.current) {
      midLayerRef.current.position.x = computeParallaxX(p, 0.64);
    }

    if (tunnelOverlayMatRef.current) {
      tunnelOverlayMatRef.current.opacity = atmo.tunnelDarkness * 0.28;
    }
    if (tunnelCeilingMatRef.current) {
      tunnelCeilingMatRef.current.uniforms.uOpacity.value = atmo.tunnelDarkness * 0.54;
      tunnelCeilingMatRef.current.visible = atmo.tunnelDarkness > 0.005;
    }
    if (exitBloomMatRef.current) {
      exitBloomMatRef.current.opacity = Math.max(
        atmo.tunnelExitBloom * 0.34,
        atmo.crystalExitLight * 0.45
      );
    }

    // Scroll painterly foreground ground texture smoothly & harmonize tint naturally (dark in night, bright in day)
    groundGrassTex.offset.x = p * WORLD_SPAN * 0.93;
    if (groundMatRef.current) {
      const brightMix = 0.45 * Math.min(atmo.lightIntensity, 1.15) * (1 - atmo.nightFactor * 0.85);
      tempGroundTint.set(atmo.hemiGroundColor).lerp(tempBrightBase, brightMix);
      groundMatRef.current.color.copy(tempGroundTint);
    }

    if (trackTiesRef.current) {
      const scroll = (p * WORLD_SPAN * 2.67) % 0.6;
      for (let i = 0; i < TIE_COUNT; i++) {
        const tx = -16 + i * 0.6 - scroll;
        dummy.position.set(tx, -1.16, 0.4);
        dummy.scale.set(0.18, 0.06, 0.95);
        dummy.updateMatrix();
        trackTiesRef.current.setMatrixAt(i, dummy.matrix);
      }
      trackTiesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <SkyBackdrop />
      <StorybookBackdrop />

      {/* === FAR PARALLAX LAYER (z = -10): Soft distant mountains for Stage 1, dissolving softly into Stage 2 mist === */}
      <group ref={farMountainsRef} position={[0, -0.5, -10]}>
        <mesh geometry={stage1MountainsGeo}>
          <meshStandardMaterial
            ref={stage1MountainsMatRef}
            color="#8fa8ac"
            roughness={0.95}
            transparent
            opacity={0.78}
          />
        </mesh>
      </group>

      {/* === MIDGROUND POP-UP LAYER (z = -5.5): Cottages, Wind Meadow, Grand Canyon, Extended Flower Meadow === */}
      <group ref={midLayerRef} position={[0, -0.65, -5.5]}>
        {/* Stage 1: Wind-swept meadow, detailed cozy cottages */}
        <mesh geometry={meadowHillGeo} position={[0, 0, 0]}>
          <meshStandardMaterial map={hillGrassTex} color="#edf5e6" roughness={0.9} />
        </mesh>
        <MeadowGrassPatch offsetX={-10} spanX={32} />
        <Cottage position={[3.8, -0.68, 0.55]} scale={0.95} />
        <Cottage position={[10.2, -0.45, 0.45]} scale={1.08} />
        <Cottage position={[16.0, -0.62, 0.6]} scale={0.9} />

        {/* Stage 2: Grand Canyon layered sandstone walls stepping down into the coast */}
        <mesh geometry={canyonBackGeo} position={[0, 0, -0.4]}>
          <meshStandardMaterial color="#b98664" roughness={0.95} transparent opacity={0.9} />
        </mesh>
        <mesh geometry={canyonFrontGeo} position={[0, 0, 0.25]}>
          <meshStandardMaterial color="#9e6d50" roughness={0.94} />
        </mesh>

        {/* Stage 2B -> 2C coastal cliff ramp leading from Stormy Sea into the Rock Tunnel */}
        <mesh geometry={seaToTunnelCliffGeo} position={[0, 0, 0.1]}>
          <meshStandardMaterial color="#58646e" roughness={0.95} />
        </mesh>

        {/* Misty mountain pass ridges behind GA CHÔNG CHÊNH (0.441) bridging Rock Tunnel & Crystal Cave */}
        <mesh geometry={mountainStationRidgeGeo} position={[0, 0, -0.55]}>
          <meshStandardMaterial color="#737f8c" roughness={0.95} />
        </mesh>
        <mesh geometry={mountainStationForeGeo} position={[0, 0, 0.05]}>
          <meshStandardMaterial color="#5c6773" roughness={0.95} />
        </mesh>

        {/* Stage 3 Outdoor Segment (after Crystal Cave exit 0.558): Lush Pastel Flower Meadow */}
        <mesh geometry={flowerHillGeo} position={[0, 0, 0.1]}>
          <meshStandardMaterial map={hillGrassTex} color="#f5fae9" roughness={0.86} />
        </mesh>
        <MeadowGrassPatch offsetX={77} spanX={27} />
        <FlowerMeadowPatch offsetX={78} spanX={26} />
      </group>

      {/* === STAGE 3 OPEN OCEAN WAVES (Calm -> Surging Storm Waves with Scroll, NO mountains) === */}
      <OceanWaves />

      {/* === FOREGROUND PAINTED GROUND & RAILWAY TRACK === */}
      <mesh position={[0, -2.35, 0.1]}>
        <planeGeometry args={[44, 2.5]} />
        <meshStandardMaterial
          ref={groundMatRef}
          map={groundGrassTex}
          color="#f4f9ee"
          roughness={0.94}
        />
      </mesh>
      <mesh position={[0, -1.11, 0.68]}>
        <boxGeometry args={[36, 0.04, 0.05]} />
        <meshStandardMaterial color="#586166" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[0, -1.11, 0.12]}>
        <boxGeometry args={[36, 0.04, 0.05]} />
        <meshStandardMaterial color="#586166" metalness={0.4} roughness={0.5} />
      </mesh>
      <instancedMesh ref={trackTiesRef} args={[undefined, undefined, TIE_COUNT]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#735b49" roughness={0.9} />
      </instancedMesh>

      {/* === PART 2 CUTAWAY ROCK TUNNEL (0.366 -> 0.414) BEFORE GA CHÔNG CHÊNH (0.441) === */}
      <RockTunnelEnvironment />
      <MountainCavePortal anchorProgress={0.366} isExit={false} />
      <MountainCavePortal anchorProgress={0.414} isExit={true} />

      {/* === PART 3 LUMINOUS CRYSTAL CAVE (0.476 -> 0.558, cleanly right of GA CHÔNG CHÊNH) === */}
      <CrystalCaveEnvironment />
      <MountainCavePortal anchorProgress={0.476} isExit={false} tone="crystal" />
      <MountainCavePortal anchorProgress={0.558} isExit={true} tone="crystal" />

      {/* === TUNNEL INTERIOR DARKENING (soft feathered gradient, no hard horizontal seam) === */}
      <mesh position={[0, 2.1, -0.35]}>
        <planeGeometry args={[36, 18]} />
        <meshBasicMaterial
          ref={tunnelOverlayMatRef}
          color="#10141d"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 2.0, 1.35]}>
        <planeGeometry args={[36, 18]} />
        <shaderMaterial
          ref={tunnelCeilingMatRef}
          uniforms={tunnelCeilingUniforms}
          transparent
          depthWrite={false}
          vertexShader={`
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform float uOpacity;
            varying vec2 vUv;
            void main() {
              if (uOpacity <= 0.005) discard;
              // Softly darkens upper rock roof & side edges while keeping train lamps crisp
              float topDark = smoothstep(0.38, 0.85, vUv.y);
              float edgeDark = smoothstep(0.28, 0.5, abs(vUv.x - 0.5));
              float alpha = clamp(max(topDark, edgeDark * 0.75), 0.0, 1.0) * uOpacity;
              gl_FragColor = vec4(0.06, 0.08, 0.12, alpha);
            }
          `}
        />
      </mesh>
      {/* Warm golden sunlight bloom washing gently across the screen when emerging from cave */}
      <mesh position={[0, 2.1, 1.55]}>
        <planeGeometry args={[30, 16]} />
        <meshBasicMaterial
          ref={exitBloomMatRef}
          color="#fff1d4"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
      <AtmosphericSunbeam />
      <TransitionMistVeil />
    </group>
  );
}
