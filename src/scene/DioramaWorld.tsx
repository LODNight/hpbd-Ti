import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { computeAtmospherePalette, journeyStore } from '../engine/journeyStore';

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
  const t12 = smoothstep(0.24, 0.31, p); // meadow -> mountains
  const t23 = smoothstep(0.43, 0.5, p); // mountains -> storm
  const t34 = smoothstep(0.68, 0.74, p); // storm -> flower meadow (crossfaded inside dark tunnel!)
  const t45 = smoothstep(0.85, 0.92, p); // flower meadow -> starry night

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
 * Lớp phông nền hội họa 5 chặng (Nano Banana) kết hợp parallax nhẹ + crossfade mượt
 * đặt phía trước lớp trời gradient để tạo chiều sâu sách nổi 2.5D.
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
      // Subtle horizontal panoramic drift across the journey without ever exposing edges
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
      uNight: { value: 0 },
      uTime: { value: 0 },
    }),
    []
  );

  useFrame((state) => {
    const atmo = computeAtmospherePalette(journeyStore.progress);
    if (matRef.current) {
      topColor.set(atmo.skyTop);
      bottomColor.set(atmo.skyBottom);
      matRef.current.uniforms.uTop.value.copy(topColor);
      matRef.current.uniforms.uBottom.value.copy(bottomColor);
      matRef.current.uniforms.uNight.value = atmo.nightFactor;
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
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
          uniform float uNight;
          uniform float uTime;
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

function Hut({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.36, 0]}>
        <boxGeometry args={[0.92, 0.72, 0.52]} />
        <meshStandardMaterial color="#efe3cf" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.92, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.78, 0.56, 4]} />
        <meshStandardMaterial color="#b9755e" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.22, 0.27]}>
        <planeGeometry args={[0.22, 0.4]} />
        <meshStandardMaterial color="#6e5445" roughness={0.9} />
      </mesh>
      <mesh position={[0.26, 0.44, 0.27]}>
        <planeGeometry args={[0.16, 0.16]} />
        <meshStandardMaterial color="#ffe8ad" emissive="#ffd170" emissiveIntensity={0.65} />
      </mesh>
    </group>
  );
}

function MeadowGrassPatch({ offsetX, spanX = 48 }: { offsetX: number; spanX?: number }) {
  const tuftCount = 150;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tufts = useMemo(() => {
    const palette = ['#6f9c64', '#85b272', '#9ac47f', '#5d8a58', '#b5d18c'];
    return Array.from({ length: tuftCount }, (_, i) => {
      const seed = Math.sin(i * 19.317) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const x = offsetX + (i / tuftCount) * spanX;
      const y = -0.92 + frac * 0.42;
      const z = 0.22 + (i % 4) * 0.12;
      const h = 0.22 + (i % 5) * 0.055;
      const w = 0.09 + (i % 3) * 0.025;
      return {
        x,
        y,
        z,
        h,
        w,
        color: new THREE.Color(palette[i % palette.length]),
        phase: i * 0.63,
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
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < tuftCount; i++) {
      const g = tufts[i];
      dummy.position.set(g.x, g.y, g.z);
      dummy.rotation.set(0, 0, Math.sin(t * 1.65 + g.phase) * 0.16);
      dummy.scale.set(g.w, g.h, 1);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, tuftCount]}>
      <coneGeometry args={[1, 2.2, 3]} />
      <meshStandardMaterial roughness={0.85} />
    </instancedMesh>
  );
}

function FlowerMeadowPatch({ offsetX, spanX = 32 }: { offsetX: number; spanX?: number }) {
  const flowerCount = 130;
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
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < flowerCount; i++) {
      const f = flowers[i];
      dummy.position.set(f.x + Math.sin(t * 1.4 + f.phase) * 0.04, f.y, f.z);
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

function createCliffOverhangShape(isExit: boolean): THREE.Shape {
  const dir = isExit ? -1 : 1;
  const s = new THREE.Shape();
  // Rocky cliff rising steeply on the cave side and sloping organically into the mountain
  s.moveTo(-2.2 * dir, 1.55);
  s.lineTo(-1.55 * dir, 1.85);
  s.lineTo(-0.85 * dir, 2.55);
  s.lineTo(0.15 * dir, 3.6);
  s.lineTo(1.6 * dir, 4.65);
  s.lineTo(3.8 * dir, 5.1);
  s.lineTo(5.6 * dir, 4.2);
  s.lineTo(6.2 * dir, -2.2);
  s.lineTo(1.15 * dir, -2.2);
  // Natural arched rocky cave mouth opening on the track side
  s.quadraticCurveTo(1.25 * dir, 1.35, -0.35 * dir, 1.48);
  s.quadraticCurveTo(-1.35 * dir, 1.52, -2.2 * dir, 1.55);
  s.closePath();
  return s;
}

function createCliffBackWallShape(isExit: boolean): THREE.Shape {
  const dir = isExit ? -1 : 1;
  const s = new THREE.Shape();
  s.moveTo(-2.6 * dir, -2.2);
  s.lineTo(-1.8 * dir, 0.9);
  s.lineTo(-0.9 * dir, 2.35);
  s.lineTo(0.35 * dir, 3.75);
  s.lineTo(1.9 * dir, 4.8);
  s.lineTo(4.2 * dir, 5.15);
  s.lineTo(6.2 * dir, 4.25);
  s.lineTo(6.4 * dir, -2.2);
  s.closePath();
  return s;
}

/**
 * Vách núi đá tự nhiên có cửa hang để đoàn tàu đi vào (Chặng 4a) và chui ra thảo nguyên hoa (Chặng 4b).
 * Tách thành 2 lớp trước/sau đường ray (z = -0.25 và z = +0.96) để đoàn tàu thật sự chui vào lòng núi.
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

  const overhangGeo = useMemo(() => new THREE.ShapeGeometry(createCliffOverhangShape(isExit)), [isExit]);
  const backWallGeo = useMemo(() => new THREE.ShapeGeometry(createCliffBackWallShape(isExit)), [isExit]);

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
    groupRef.current.visible = Math.abs(offsetX) < 24;
  });

  return (
    <group ref={groupRef} position={[0, -0.95, 0]}>
      {/* Back rocky cliff silhouette & deep cave mouth behind the train (z = -0.25) */}
      <mesh geometry={backWallGeo} position={[0, 0, -0.28]}>
        <meshStandardMaterial color={isExit ? '#5d6b64' : '#4f5a63'} roughness={0.96} />
      </mesh>
      {/* Deep dark cave opening behind rails */}
      <mesh position={[0.15 * dir, 0.55, -0.22]}>
        <circleGeometry args={[1.45, 18, 0, Math.PI]} />
        <meshBasicMaterial color="#11151d" />
      </mesh>
      <mesh position={[0.15 * dir, -0.2, -0.22]}>
        <planeGeometry args={[2.9, 1.55]} />
        <meshBasicMaterial color="#11151d" />
      </mesh>

      {/* Front overhanging mountainside cliff brow in front of the train (z = +0.98) */}
      <mesh geometry={overhangGeo} position={[0, 0, 0.98]}>
        <meshStandardMaterial color={isExit ? '#6a7a6f' : '#58646e'} roughness={0.94} />
      </mesh>
      {/* Faceted boulders framing the cliff corner */}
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
      {/* Soft mossy/grassy tuft on top edge of cliff */}
      <mesh position={[0.9 * dir, 3.0, 1.05]} rotation={[0, 0, isExit ? 0.35 : -0.35]}>
        <boxGeometry args={[2.1, 0.22, 0.16]} />
        <meshStandardMaterial color={isExit ? '#8bb07c' : '#687d6d'} roughness={0.9} />
      </mesh>
    </group>
  );
}

export function DioramaWorld() {
  const midLayerRef = useRef<THREE.Group>(null);
  const trackTiesRef = useRef<THREE.InstancedMesh>(null);
  const tunnelOverlayMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const tunnelCeilingMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const groundMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempGroundTint = useMemo(() => new THREE.Color('#dbe8d2'), []);
  const TIE_COUNT = 56;

  // Painterly Nano Banana tileable grass textures (one for scrolling foreground ground, one for rolling hills)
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

  useEffect(() => {
    return () => {
      groundGrassTex.dispose();
      hillGrassTex.dispose();
    };
  }, [groundGrassTex, hillGrassTex]);

  // Midground pop-up hills scaled cleanly for WORLD_SPAN = 220 (depthFactor = 0.64 => 140.8 units total)
  const meadowHillGeo = useMemo(() => {
    const pts: [number, number][] = [
      [-14, -0.9],
      [-2, -0.25],
      [10, -0.55],
      [22, -0.15],
      [34, -0.5],
      [44, -0.95],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  const cragHillGeo = useMemo(() => {
    const pts: [number, number][] = [
      [36, -1.0],
      [44, 0.85],
      [52, 0.1],
      [60, 1.35],
      [68, 0.3],
      [76, 1.1],
      [84, 0.25],
      [90, -1.0],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  const flowerHillGeo = useMemo(() => {
    const pts: [number, number][] = [
      [98, -1.0],
      [106, -0.1],
      [114, -0.45],
      [122, -0.05],
      [130, -0.35],
      [140, -0.95],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  useEffect(() => {
    return () => {
      meadowHillGeo.dispose();
      cragHillGeo.dispose();
      flowerHillGeo.dispose();
    };
  }, [meadowHillGeo, cragHillGeo, flowerHillGeo]);

  useFrame(() => {
    const p = journeyStore.progress;
    const atmo = computeAtmospherePalette(p);

    if (midLayerRef.current) {
      midLayerRef.current.position.x = computeParallaxX(p, 0.64);
    }

    // Tunnel interior darkness sits BEHIND the train (z=-0.35) so train lights glow warmly
    if (tunnelOverlayMatRef.current) {
      tunnelOverlayMatRef.current.opacity = atmo.tunnelDarkness * 0.9;
    }
    if (tunnelCeilingMatRef.current) {
      tunnelCeilingMatRef.current.opacity = atmo.tunnelDarkness * 0.94;
    }

    // Scroll painterly foreground grass texture smoothly at railway speed & adapt tint to atmosphere
    groundGrassTex.offset.x = (p * WORLD_SPAN) * 0.35;
    if (groundMatRef.current) {
      if (atmo.nightFactor > 0.2) {
        tempGroundTint.set('#6d7d94');
      } else if (atmo.rainFactor > 0.2) {
        tempGroundTint.set('#8ea1a8');
      } else if (atmo.rockfallFactor > 0.2) {
        tempGroundTint.set('#adb8ad');
      } else {
        tempGroundTint.set('#f4f9ee');
      }
      groundMatRef.current.color.lerp(tempGroundTint, 0.08);
    }

    // Repeating wooden railway sleepers scrolling at full foreground speed
    if (trackTiesRef.current) {
      const scroll = (p * WORLD_SPAN) % 0.6;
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

      {/* === MIDGROUND POP-UP LAYER (z = -5.5): Translucent depth accents layered over painted backdrops === */}
      <group ref={midLayerRef} position={[0, -0.65, -5.5]}>
        {/* Stage 1: Lush painted rolling meadow, swaying grass tufts & cozy wooden huts */}
        <mesh geometry={meadowHillGeo} position={[0, 0, 0]}>
          <meshStandardMaterial map={hillGrassTex} color="#edf5e6" roughness={0.9} />
        </mesh>
        <MeadowGrassPatch offsetX={-10} spanX={52} />
        <Hut position={[11, -0.65, 0.6]} />
        <Hut position={[23, -0.45, 0.5]} />
        <Hut position={[34, -0.62, 0.7]} />

        {/* Stage 2 & 3: Low foreground rocky crags */}
        <mesh geometry={cragHillGeo} position={[0, 0, 0.2]}>
          <meshStandardMaterial color="#67757f" roughness={0.94} transparent opacity={0.88} />
        </mesh>

        {/* Stage 4b: Lush Pastel Flower Meadow (progress 0.73 - 0.87 => x ~ 102..136) */}
        <mesh geometry={flowerHillGeo} position={[0, 0, 0.1]}>
          <meshStandardMaterial map={hillGrassTex} color="#f5fae9" roughness={0.86} />
        </mesh>
        <MeadowGrassPatch offsetX={98} spanX={38} />
        <FlowerMeadowPatch offsetX={102} spanX={34} />
      </group>

      {/* === FOREGROUND PAINTED MEADOW GROUND & RAILWAY TRACK === */}
      <mesh position={[0, -2.05, 0.1]}>
        <planeGeometry args={[40, 2.05]} />
        <meshStandardMaterial ref={groundMatRef} map={groundGrassTex} color="#f4f9ee" roughness={0.94} />
      </mesh>
      {/* Steel Rails */}
      <mesh position={[0, -1.11, 0.68]}>
        <boxGeometry args={[36, 0.04, 0.05]} />
        <meshStandardMaterial color="#586166" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[0, -1.11, 0.12]}>
        <boxGeometry args={[36, 0.04, 0.05]} />
        <meshStandardMaterial color="#586166" metalness={0.4} roughness={0.5} />
      </mesh>
      {/* Scrolling wooden sleepers */}
      <instancedMesh ref={trackTiesRef} args={[undefined, undefined, TIE_COUNT]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#735b49" roughness={0.9} />
      </instancedMesh>

      {/* === MOUNTAINSIDE CLIFF CAVE ENTRANCE (0.60) & EXIT INTO FLOWER MEADOW (0.73) === */}
      <MountainCavePortal anchorProgress={0.6} isExit={false} />
      <MountainCavePortal anchorProgress={0.73} isExit={true} />

      {/* === TUNNEL INTERIOR DARKENING (behind Train3D so headlamp & windows glow brightly) === */}
      <mesh position={[0, 2.1, -0.35]}>
        <planeGeometry args={[30, 16]} />
        <meshBasicMaterial
          ref={tunnelOverlayMatRef}
          color="#10141d"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
      {/* Foreground tunnel roof frame above the train */}
      <mesh position={[0, 3.65, 1.35]}>
        <planeGeometry args={[30, 4.4]} />
        <meshBasicMaterial
          ref={tunnelCeilingMatRef}
          color="#141821"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
