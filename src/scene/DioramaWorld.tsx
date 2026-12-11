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
  const t12 = smoothstep(0.115, 0.165, p); // Chặng 1 meadow -> Chặng 2A grand canyon
  const t23 = smoothstep(0.245, 0.295, p); // Chặng 2A grand canyon -> Chặng 2B calm sea & storm
  // Swap ocean storm -> flower meadow completely inside the darkest center of the tunnel (0.42 - 0.45)
  const t34 = smoothstep(0.42, 0.45, p);
  const t45 = smoothstep(0.65, 0.7, p); // Chặng 3 flower meadow -> Chặng 4 birthday & Chặng 5 starry night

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

function createCliffOverhangShape(isExit: boolean): THREE.Shape {
  const dir = isExit ? -1 : 1;
  const s = new THREE.Shape();
  // Rocky cliff rising steeply on the cave side and extending wide across the mountainside
  s.moveTo(-2.2 * dir, 1.55);
  s.lineTo(-1.55 * dir, 1.9);
  s.lineTo(-0.85 * dir, 2.75);
  s.lineTo(0.15 * dir, 4.1);
  s.lineTo(1.8 * dir, 5.8);
  s.lineTo(4.2 * dir, 7.2);
  s.lineTo(18.0 * dir, 7.2);
  s.lineTo(18.0 * dir, -3.2);
  s.lineTo(1.15 * dir, -3.2);
  s.quadraticCurveTo(1.25 * dir, 1.35, -0.35 * dir, 1.48);
  s.quadraticCurveTo(-1.35 * dir, 1.52, -2.2 * dir, 1.55);
  s.closePath();
  return s;
}

function createCliffBackWallShape(isExit: boolean): THREE.Shape {
  const dir = isExit ? -1 : 1;
  const s = new THREE.Shape();
  s.moveTo(-2.6 * dir, -3.2);
  s.lineTo(-1.8 * dir, 0.9);
  s.lineTo(-0.9 * dir, 2.55);
  s.lineTo(0.35 * dir, 4.2);
  s.lineTo(1.9 * dir, 5.8);
  s.lineTo(4.4 * dir, 7.2);
  s.lineTo(18.0 * dir, 7.2);
  s.lineTo(18.0 * dir, -3.2);
  s.closePath();
  return s;
}

/**
 * Vách núi đá tự nhiên có cửa hang để đoàn tàu đi vào (0.59) và lướt ra thảo nguyên hoa (0.69).
 */
function MountainCavePortal({
  anchorProgress,
  isExit = false,
}: {
  anchorProgress: number;
  isExit?: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const dir = isExit ? -1 : 1;

  const overhangGeo = useMemo(
    () => new THREE.ShapeGeometry(createCliffOverhangShape(isExit)),
    [isExit]
  );
  const backWallGeo = useMemo(
    () => new THREE.ShapeGeometry(createCliffBackWallShape(isExit)),
    [isExit]
  );

  useEffect(() => {
    return () => {
      overhangGeo.dispose();
      backWallGeo.dispose();
    };
  }, [overhangGeo, backWallGeo]);

  useFrame(() => {
    if (!groupRef.current) return;
    const offsetX = (anchorProgress - journeyStore.progress) * WORLD_SPAN;
    groupRef.current.position.x = offsetX;
    groupRef.current.visible = Math.abs(offsetX) < 36;
  });

  return (
    <group ref={groupRef} position={[0, -0.95, 0]}>
      <mesh geometry={backWallGeo} position={[0, 0, -0.28]}>
        <meshStandardMaterial color={isExit ? '#5d6b64' : '#4f5a63'} roughness={0.96} />
      </mesh>
      <mesh position={[0.15 * dir, 0.55, -0.22]}>
        <circleGeometry args={[1.45, 18, 0, Math.PI]} />
        <meshBasicMaterial color="#11151d" />
      </mesh>
      <mesh position={[0.15 * dir, -0.2, -0.22]}>
        <planeGeometry args={[2.9, 1.55]} />
        <meshBasicMaterial color="#11151d" />
      </mesh>

      <mesh geometry={overhangGeo} position={[0, 0, 0.98]}>
        <meshStandardMaterial color={isExit ? '#6a7a6f' : '#58646e'} roughness={0.94} />
      </mesh>
      <mesh position={[-0.95 * dir, 1.72, 1.06]} rotation={[0.2, 0.3, -0.25]}>
        <dodecahedronGeometry args={[0.52, 0]} />
        <meshStandardMaterial color={isExit ? '#748276' : '#64707a'} roughness={0.95} />
      </mesh>
      <mesh position={[0.55 * dir, 2.35, 1.08]} rotation={[0.1, -0.4, 0.2]}>
        <dodecahedronGeometry args={[0.72, 0]} />
        <meshStandardMaterial color={isExit ? '#637369' : '#535f69'} roughness={0.95} />
      </mesh>
      <mesh position={[1.55 * dir, -0.05, 1.06]} rotation={[0.3, 0.2, 0.4]}>
        <dodecahedronGeometry args={[0.62, 0]} />
        <meshStandardMaterial color={isExit ? '#707d73' : '#5f6a73'} roughness={0.95} />
      </mesh>
      <mesh position={[0.9 * dir, 3.0, 1.05]} rotation={[0, 0, isExit ? 0.35 : -0.35]}>
        <boxGeometry args={[2.1, 0.22, 0.16]} />
        <meshStandardMaterial color={isExit ? '#8bb07c' : '#687d6d'} roughness={0.9} />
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

  // Stage 1 rolling meadow hills (progress 0.00 - 0.14 => midLayer x ~ -12..26)
  const meadowHillGeo = useMemo(() => {
    const pts: [number, number][] = [
      [-12, -0.9],
      [-2, -0.2],
      [6, -0.5],
      [13, -0.15],
      [20, -0.45],
      [26, -0.95],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  // Stage 2A Grand Canyon layered sandstone walls (progress 0.14 - 0.27 => midLayer x ~ 17..42)
  const canyonBackGeo = useMemo(() => {
    const pts: [number, number][] = [
      [17, -1.0],
      [21, 1.4],
      [25, 1.45],
      [28, 0.55],
      [31, 2.1],
      [35, 2.05],
      [37, 0.85],
      [40, 1.55],
      [42, -1.0],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  const canyonFrontGeo = useMemo(() => {
    const pts: [number, number][] = [
      [18, -1.0],
      [22, 0.65],
      [26, 0.6],
      [29, -0.25],
      [33, 0.95],
      [37, 0.9],
      [40, -0.15],
      [42, -1.0],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  // Stage 3 Extended lush flower meadow (progress 0.48 - 0.67 => midLayer x ~ 64..100)
  const flowerHillGeo = useMemo(() => {
    const pts: [number, number][] = [
      [64, -1.0],
      [70, -0.1],
      [76, -0.4],
      [82, -0.05],
      [88, -0.35],
      [94, -0.1],
      [100, -0.95],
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
      flowerHillGeo.dispose();
    };
  }, [
    groundGrassTex,
    hillGrassTex,
    stage1MountainsGeo,
    meadowHillGeo,
    canyonBackGeo,
    canyonFrontGeo,
    flowerHillGeo,
  ]);

  useFrame(() => {
    const p = journeyStore.progress;
    const atmo = journeyStore.atmosphere;

    if (farMountainsRef.current) {
      farMountainsRef.current.position.x = computeParallaxX(p, 0.32);
    }
    if (stage1MountainsMatRef.current) {
      const mFade = 1 - smoothstep(0.11, 0.16, p);
      stage1MountainsMatRef.current.opacity = 0.78 * mFade;
      stage1MountainsMatRef.current.visible = mFade > 0.01;
    }
    if (midLayerRef.current) {
      midLayerRef.current.position.x = computeParallaxX(p, 0.64);
    }

    if (tunnelOverlayMatRef.current) {
      tunnelOverlayMatRef.current.opacity = atmo.tunnelDarkness * 0.94;
    }
    if (tunnelCeilingMatRef.current) {
      tunnelCeilingMatRef.current.uniforms.uOpacity.value = atmo.tunnelDarkness * 0.72;
      tunnelCeilingMatRef.current.visible = atmo.tunnelDarkness > 0.005;
    }
    if (exitBloomMatRef.current) {
      exitBloomMatRef.current.opacity = atmo.tunnelExitBloom * 0.44;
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
        <MeadowGrassPatch offsetX={-10} spanX={34} />
        <Cottage position={[4.5, -0.68, 0.55]} scale={0.95} />
        <Cottage position={[11.5, -0.45, 0.45]} scale={1.08} />
        <Cottage position={[18.0, -0.62, 0.6]} scale={0.9} />

        {/* Stage 2: Grand Canyon layered sandstone walls (no falling rocks) */}
        <mesh geometry={canyonBackGeo} position={[0, 0, -0.4]}>
          <meshStandardMaterial color="#b98664" roughness={0.95} transparent opacity={0.9} />
        </mesh>
        <mesh geometry={canyonFrontGeo} position={[0, 0, 0.25]}>
          <meshStandardMaterial color="#9e6d50" roughness={0.94} />
        </mesh>

        {/* Stage 2B Ocean Waves rendered below */}

        {/* Stage 3: Extended lush Pastel Flower Meadow (progress 0.48 - 0.67) */}
        <mesh geometry={flowerHillGeo} position={[0, 0, 0.1]}>
          <meshStandardMaterial map={hillGrassTex} color="#f5fae9" roughness={0.86} />
        </mesh>
        <MeadowGrassPatch offsetX={65} spanX={34} />
        <FlowerMeadowPatch offsetX={66} spanX={33} />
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

      {/* === MOUNTAINSIDE CLIFF CAVE ENTRANCE (0.40) & EXIT BEFORE GA NHỮNG VẤT VẢ (0.454) === */}
      <MountainCavePortal anchorProgress={0.4} isExit={false} />
      <MountainCavePortal anchorProgress={0.454} isExit={true} />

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
