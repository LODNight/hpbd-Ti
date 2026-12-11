import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { computeAtmospherePalette, journeyStore } from '../engine/journeyStore';

export const WORLD_SPAN = 110;

export function computeParallaxX(
  progress: number,
  depthFactor: number,
  worldSpan = WORLD_SPAN
): number {
  return -progress * worldSpan * depthFactor;
}

function createMountainShape(peaks: [number, number][], baseY = -3): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(peaks[0][0], baseY);
  for (const [x, y] of peaks) {
    shape.lineTo(x, y);
  }
  shape.lineTo(peaks[peaks.length - 1][0], baseY);
  shape.closePath();
  return shape;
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
    <mesh position={[0, 1.5, -18]}>
      <planeGeometry args={[64, 24]} />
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

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          void main() {
            vec3 col = mix(uBottom, uTop, smoothstep(0.1, 0.92, vUv.y));
            if (uNight > 0.15 && vUv.y > 0.35) {
              vec2 grid = floor(vUv * vec2(70.0, 32.0));
              float rnd = hash(grid);
              if (rnd > 0.965) {
                float twinkle = 0.55 + 0.45 * sin(uTime * 2.2 + rnd * 40.0);
                col += vec3(1.0, 0.95, 0.82) * twinkle * uNight * 0.7;
              }
            }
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
      {/* Cabin wall */}
      <mesh position={[0, 0.36, 0]}>
        <boxGeometry args={[0.92, 0.72, 0.52]} />
        <meshStandardMaterial color="#efe3cf" roughness={0.85} />
      </mesh>
      {/* Warm roof */}
      <mesh position={[0, 0.92, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.78, 0.56, 4]} />
        <meshStandardMaterial color="#b9755e" roughness={0.8} />
      </mesh>
      {/* Door */}
      <mesh position={[0, 0.22, 0.27]}>
        <planeGeometry args={[0.22, 0.4]} />
        <meshStandardMaterial color="#6e5445" roughness={0.9} />
      </mesh>
      {/* Tiny warm window */}
      <mesh position={[0.26, 0.44, 0.27]}>
        <planeGeometry args={[0.16, 0.16]} />
        <meshStandardMaterial color="#ffe8ad" emissive="#ffd170" emissiveIntensity={0.65} />
      </mesh>
    </group>
  );
}

function FlowerMeadowPatch({ offsetX }: { offsetX: number }) {
  const flowerCount = 90;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const flowers = useMemo(() => {
    const palette = ['#f4a7b9', '#fbe28c', '#fff9f0', '#cbb4e8', '#f6c29f'];
    return Array.from({ length: flowerCount }, (_, i) => {
      const seed = Math.sin(i * 12.9898) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const x = offsetX + (i / flowerCount) * 18 - 2;
      const y = -0.75 + frac * 0.85;
      const z = 0.25 + (i % 4) * 0.1;
      const scale = 0.09 + (i % 4) * 0.035;
      return { x, y, z, scale, color: new THREE.Color(palette[i % palette.length]), phase: i * 0.7 };
    });
  }, [offsetX]);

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

export function DioramaWorld() {
  const farMountainsRef = useRef<THREE.Group>(null);
  const midLayerRef = useRef<THREE.Group>(null);
  const trackTiesRef = useRef<THREE.InstancedMesh>(null);
  const tunnelOverlayMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const TIE_COUNT = 56;

  // Far mountain ridge silhouette spanning the whole parallax width
  const farRidgeGeo = useMemo(() => {
    const peaks: [number, number][] = [
      [-16, 0.2],
      [-8, 2.3],
      [-2, 1.0],
      [4, 2.9],
      [10, 1.5],
      [15, 3.8], // Stage 2 denser tall peaks
      [19, 2.2],
      [23, 4.4],
      [27, 2.5],
      [31, 4.1],
      [36, 2.6], // Stage 3 storm peaks
      [41, 3.6],
      [46, 1.6],
      [52, 2.3], // Stage 4b flower meadow distant hills
      [59, 1.4],
      [66, 2.1],
      [74, 0.8],
    ];
    return new THREE.ShapeGeometry(createMountainShape(peaks, -3.5));
  }, []);

  // Midground rolling meadow + rocky crags + flower hills
  const meadowHillGeo = useMemo(() => {
    const pts: [number, number][] = [
      [-12, -0.8],
      [-4, 0.15],
      [4, -0.35],
      [11, 0.3],
      [18, -0.45],
      [24, -0.9],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  const cragHillGeo = useMemo(() => {
    const pts: [number, number][] = [
      [17, -1.0],
      [21, 1.5],
      [24, 0.45],
      [27, 2.2],
      [30, 0.7],
      [33, 1.9],
      [37, 0.6],
      [41, 1.4],
      [45, -1.0],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  const flowerHillGeo = useMemo(() => {
    const pts: [number, number][] = [
      [44, -1.0],
      [49, 0.35],
      [54, -0.15],
      [60, 0.45],
      [66, -0.1],
      [73, -0.85],
    ];
    return new THREE.ShapeGeometry(createMountainShape(pts, -3.5));
  }, []);

  const tunnelCeilingMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useEffect(() => {
    return () => {
      farRidgeGeo.dispose();
      meadowHillGeo.dispose();
      cragHillGeo.dispose();
      flowerHillGeo.dispose();
    };
  }, [farRidgeGeo, meadowHillGeo, cragHillGeo, flowerHillGeo]);

  useFrame(() => {
    const p = journeyStore.progress;
    const atmo = computeAtmospherePalette(p);

    if (farMountainsRef.current) {
      farMountainsRef.current.position.x = computeParallaxX(p, 0.32);
    }
    if (midLayerRef.current) {
      midLayerRef.current.position.x = computeParallaxX(p, 0.64);
    }

    // Tunnel interior darkness sits BEHIND the train (z=-0.35) so train lights glow warmly
    if (tunnelOverlayMatRef.current) {
      tunnelOverlayMatRef.current.opacity = atmo.tunnelDarkness * 0.88;
    }
    if (tunnelCeilingMatRef.current) {
      tunnelCeilingMatRef.current.opacity = atmo.tunnelDarkness * 0.92;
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

      {/* === FAR PARALLAX LAYER (z = -11): Distant misty mountains & paper clouds === */}
      <group ref={farMountainsRef} position={[0, -0.6, -11]}>
        <mesh geometry={farRidgeGeo}>
          <meshStandardMaterial color="#9eb3b9" roughness={0.95} />
        </mesh>
        {/* Soft paper clouds */}
        {[-3, 6, 14, 24, 34, 48, 57].map((cx, i) => (
          <group key={i} position={[cx, 3.1 + (i % 3) * 0.55, 0.4]}>
            <mesh>
              <circleGeometry args={[0.75, 16]} />
              <meshBasicMaterial color="#fbf8f2" transparent opacity={0.78} />
            </mesh>
            <mesh position={[0.65, -0.1, 0]}>
              <circleGeometry args={[0.55, 16]} />
              <meshBasicMaterial color="#fbf8f2" transparent opacity={0.78} />
            </mesh>
            <mesh position={[-0.6, -0.12, 0]}>
              <circleGeometry args={[0.52, 16]} />
              <meshBasicMaterial color="#fbf8f2" transparent opacity={0.78} />
            </mesh>
          </group>
        ))}
      </group>

      {/* === MIDGROUND POP-UP LAYER (z = -5.5): Meadow + Huts, Crags, Tunnel Portal, Flower Meadow === */}
      <group ref={midLayerRef} position={[0, -0.6, -5.5]}>
        {/* Stage 1: Wide gentle grass meadow & little huts */}
        <mesh geometry={meadowHillGeo} position={[0, 0, 0]}>
          <meshStandardMaterial color="#8eb084" roughness={0.9} />
        </mesh>
        <Hut position={[6.5, -0.52, 0.6]} />
        <Hut position={[12.8, -0.22, 0.5]} />
        <Hut position={[16.2, -0.58, 0.7]} />

        {/* Stage 2 & 3: Dense rocky mountains */}
        <mesh geometry={cragHillGeo} position={[0, 0, 0.2]}>
          <meshStandardMaterial color="#6e7c85" roughness={0.92} />
        </mesh>

        {/* Stage 4a: Stone Tunnel Entrance & Exit Portals (progress ~0.62 -> 0.70 => x ~ 43.6 .. 49.3) */}
        <group position={[43.8, -0.55, 1.5]}>
          <mesh position={[0, 1.35, 0]}>
            <boxGeometry args={[4.4, 3.4, 1.2]} />
            <meshStandardMaterial color="#4e545c" roughness={0.95} />
          </mesh>
          {/* Dark arched tunnel mouth */}
          <mesh position={[0, 0.75, 0.65]}>
            <circleGeometry args={[1.35, 20, 0, Math.PI]} />
            <meshBasicMaterial color="#181c24" />
          </mesh>
          <mesh position={[0, 0.1, 0.65]}>
            <planeGeometry args={[2.7, 1.35]} />
            <meshBasicMaterial color="#181c24" />
          </mesh>
        </group>

        {/* Stage 4b: Lush Pastel Flower Meadow */}
        <mesh geometry={flowerHillGeo} position={[0, 0, 0.1]}>
          <meshStandardMaterial color="#9ec18c" roughness={0.88} />
        </mesh>
        <FlowerMeadowPatch offsetX={48} />
      </group>

      {/* === FOREGROUND GROUND & RAILWAY TRACK === */}
      <mesh position={[0, -2.05, 0.1]}>
        <planeGeometry args={[40, 1.85]} />
        <meshStandardMaterial color="#6d7c66" roughness={0.95} />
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

      {/* === TUNNEL INTERIOR DARKENING (behind Train3D so headlamp & windows glow brightly) === */}
      <mesh position={[0, 1.2, -0.35]}>
        <planeGeometry args={[28, 14]} />
        <meshBasicMaterial
          ref={tunnelOverlayMatRef}
          color="#10141d"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
      {/* Foreground tunnel roof frame above the train */}
      <mesh position={[0, 2.55, 1.35]}>
        <planeGeometry args={[28, 4.4]} />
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
