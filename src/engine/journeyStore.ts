import {
  DIALOGUE_BEATS,
  JOURNEY_STAGES,
  type DialogueBeat,
  type MemoryPhoto,
  type StageId,
} from '../data/journey';

export interface AtmospherePalette {
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  lightIntensity: number;
  sunPosition: [number, number, number];
  sunColor: string;
  hemiSkyColor: string;
  hemiGroundColor: string;
  transitionVeilColor: string;
  transitionVeilOpacity: number;
  sunbeamColor: string;
  sunbeamOpacity: number;
  sunbeamSide: number;
  tunnelDarkness: number;
  /** Ánh sáng vàng dịu ùa ra khi tàu vừa thoát khỏi cửa hang sang thảo nguyên hoa */
  tunnelExitBloom: number;
  nightFactor: number;
  dustFactor: number;
  oceanFactor: number;
  /** Sóng & mưa gió tăng dần theo scroll từ biển lặng (0.42–0.47) -> giông bão lớn (0.52–0.58) */
  rainFactor: number;
  petalFactor: number;
  fireflyFactor: number;
}

export interface MemoryTransform {
  visible: boolean;
  x: number;
  y: number;
  rotateDeg: number;
  scale: number;
  opacity: number;
}

export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

export function stepInertia(
  current: number,
  target: number,
  dt: number,
  damping = 7.5
): { next: number; velocity: number } {
  const safeDt = Math.min(Math.max(Number.isFinite(dt) ? dt : 0.016, 0.001), 0.05);
  const safeCurrent = clampProgress(current);
  const safeTarget = clampProgress(target);
  const alpha = 1 - Math.exp(-damping * safeDt);
  const diff = safeTarget - safeCurrent;
  const step = Math.abs(diff) < 0.00002 ? diff : diff * alpha;
  const next = clampProgress(safeCurrent + step);
  const velocity = step / safeDt;
  return { next, velocity };
}

export function getStageAtProgress(progress: number): StageId {
  const p = clampProgress(progress);
  for (const stage of JOURNEY_STAGES) {
    if (p >= stage.start && p < stage.end) {
      return stage.id;
    }
  }
  return 'station-end';
}

export function getDialogueAtProgress(progress: number): DialogueBeat | null {
  const p = clampProgress(progress);
  if (p < 0.03) return null;
  let active: DialogueBeat | null = null;
  for (const beat of DIALOGUE_BEATS) {
    if (p >= beat.at) {
      active = beat;
    } else {
      break;
    }
  }
  return active;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

function bell(p: number, start: number, peakStart: number, peakEnd: number, end: number): number {
  if (p <= start || p >= end) return 0;
  if (p < peakStart) return smoothstep(start, peakStart, p);
  if (p > peakEnd) return 1 - smoothstep(peakEnd, end, p);
  return 1;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpHex(a: string, b: string, t: number): string {
  const clamped = Math.min(Math.max(t, 0), 1);
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const r = Math.round(ar + (br - ar) * clamped);
  const g = Math.round(ag + (bg - ag) * clamped);
  const bl = Math.round(ab + (bb - ab) * clamped);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

interface PaletteStop {
  at: number;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  lightIntensity: number;
  sunPosition: [number, number, number];
  sunColor: string;
  hemiSkyColor: string;
  hemiGroundColor: string;
}

const PALETTE_STOPS: PaletteStop[] = [
  {
    at: 0.0,
    skyTop: '#b7d4df',
    skyBottom: '#f7efe1',
    fogColor: '#efeae0',
    lightIntensity: 1.15,
    sunPosition: [-9, 5.5, 6],
    sunColor: '#fff0cf',
    hemiSkyColor: '#cfe5f2',
    hemiGroundColor: '#89a878',
  },
  {
    at: 0.15,
    skyTop: '#a8cfdc',
    skyBottom: '#f4eedf',
    fogColor: '#eaf0e7',
    lightIntensity: 1.2,
    sunPosition: [-9, 5.5, 6],
    sunColor: '#fff0cf',
    hemiSkyColor: '#cfe5f2',
    hemiGroundColor: '#89a878',
  },
  {
    at: 0.33,
    skyTop: '#c49d7e',
    skyBottom: '#eddac3',
    fogColor: '#dfc6ab',
    lightIntensity: 1.05,
    sunPosition: [-4, 11, 7],
    sunColor: '#ffd6a3',
    hemiSkyColor: '#e6c6a5',
    hemiGroundColor: '#c49570',
  },
  {
    at: 0.45,
    skyTop: '#7e99ab',
    skyBottom: '#c9d7df',
    fogColor: '#b5c6d1',
    lightIntensity: 0.92,
    sunPosition: [-1, 9, 6],
    sunColor: '#dce8f0',
    hemiSkyColor: '#a6c0cf',
    hemiGroundColor: '#6d8a99',
  },
  {
    at: 0.55,
    skyTop: '#4a5f73',
    skyBottom: '#8196a6',
    fogColor: '#697d8e',
    lightIntensity: 0.68,
    sunPosition: [2, 8, 5],
    sunColor: '#9fb4c7',
    hemiSkyColor: '#687d91',
    hemiGroundColor: '#485c6b',
  },
  {
    at: 0.64,
    skyTop: '#1c222b',
    skyBottom: '#29303b',
    fogColor: '#1f242d',
    lightIntensity: 0.35,
    sunPosition: [0, 6, 4],
    sunColor: '#4a5263',
    hemiSkyColor: '#262c38',
    hemiGroundColor: '#1d222b',
  },
  {
    at: 0.79,
    skyTop: '#c4dff0',
    skyBottom: '#fce8dc',
    fogColor: '#f6ebe2',
    lightIntensity: 1.28,
    sunPosition: [9.5, 4.8, 6.5],
    sunColor: '#ffd89b',
    hemiSkyColor: '#ffdcc4',
    hemiGroundColor: '#94b57c',
  },
  {
    at: 0.92,
    skyTop: '#4e5478',
    skyBottom: '#c98f79',
    fogColor: '#7a687c',
    lightIntensity: 0.72,
    sunPosition: [7, 3.8, 5.5],
    sunColor: '#e6a68a',
    hemiSkyColor: '#63698f',
    hemiGroundColor: '#4e5266',
  },
  {
    at: 1.0,
    skyTop: '#1a2238',
    skyBottom: '#34415e',
    fogColor: '#252f47',
    lightIntensity: 0.45,
    sunPosition: [-7, 8.5, 5],
    sunColor: '#9eb8e0',
    hemiSkyColor: '#283557',
    hemiGroundColor: '#2c374f',
  },
];

export function computeAtmospherePalette(progress: number): AtmospherePalette {
  const p = clampProgress(progress);
  let prev = PALETTE_STOPS[0];
  let next = PALETTE_STOPS[PALETTE_STOPS.length - 1];
  for (let i = 0; i < PALETTE_STOPS.length - 1; i++) {
    if (p >= PALETTE_STOPS[i].at && p <= PALETTE_STOPS[i + 1].at) {
      prev = PALETTE_STOPS[i];
      next = PALETTE_STOPS[i + 1];
      break;
    }
  }
  const span = Math.max(next.at - prev.at, 0.0001);
  const t = smoothstep(0, 1, (p - prev.at) / span);

  const sunPosition: [number, number, number] = [
    prev.sunPosition[0] + (next.sunPosition[0] - prev.sunPosition[0]) * t,
    prev.sunPosition[1] + (next.sunPosition[1] - prev.sunPosition[1]) * t,
    prev.sunPosition[2] + (next.sunPosition[2] - prev.sunPosition[2]) * t,
  ];

  // Soft atmospheric mist veil cushioning the 3 open-air stage boundaries
  const veil12 = bell(p, 0.18, 0.215, 0.225, 0.26);
  const veil23 = bell(p, 0.36, 0.395, 0.405, 0.44);
  const veil45 = bell(p, 0.84, 0.875, 0.885, 0.92);
  let transitionVeilColor = '#ead4b8';
  let transitionVeilOpacity = 0;
  if (veil12 >= veil23 && veil12 >= veil45 && veil12 > 0) {
    transitionVeilColor = '#ead4b8';
    transitionVeilOpacity = veil12 * 0.22;
  } else if (veil23 >= veil12 && veil23 >= veil45 && veil23 > 0) {
    transitionVeilColor = '#cad8df';
    transitionVeilOpacity = veil23 * 0.22;
  } else if (veil45 > 0) {
    transitionVeilColor = '#9a8aa0';
    transitionVeilOpacity = veil45 * 0.22;
  }

  // Morning meadow beam (left -1) and golden-hour flower meadow beam (right +1)
  const beamMorning = bell(p, 0.02, 0.08, 0.16, 0.21);
  const beamGolden = bell(p, 0.7, 0.74, 0.83, 0.87);
  let sunbeamColor = '#fff2cf';
  let sunbeamOpacity = 0;
  let sunbeamSide = -1;
  if (beamGolden >= beamMorning && beamGolden > 0) {
    sunbeamColor = '#ffd99e';
    sunbeamOpacity = beamGolden * 0.32;
    sunbeamSide = 1;
  } else if (beamMorning > 0) {
    sunbeamColor = '#fff2cf';
    sunbeamOpacity = beamMorning * 0.24;
    sunbeamSide = -1;
  }

  return {
    skyTop: lerpHex(prev.skyTop, next.skyTop, t),
    skyBottom: lerpHex(prev.skyBottom, next.skyBottom, t),
    fogColor: lerpHex(prev.fogColor, next.fogColor, t),
    lightIntensity: prev.lightIntensity + (next.lightIntensity - prev.lightIntensity) * t,
    sunPosition,
    sunColor: lerpHex(prev.sunColor, next.sunColor, t),
    hemiSkyColor: lerpHex(prev.hemiSkyColor, next.hemiSkyColor, t),
    hemiGroundColor: lerpHex(prev.hemiGroundColor, next.hemiGroundColor, t),
    transitionVeilColor,
    transitionVeilOpacity,
    sunbeamColor,
    sunbeamOpacity,
    sunbeamSide,
    dustFactor: bell(p, 0.21, 0.26, 0.37, 0.41),
    // Keep ocean alive smoothly until the train is sheltered inside the mountain cliff (0.61)
    oceanFactor: bell(p, 0.39, 0.42, 0.575, 0.61),
    // Calm ocean first (0.40-0.44), then waves + rain + wind + lightning intensify from 0.44
    rainFactor: bell(p, 0.44, 0.51, 0.565, 0.605),
    // Silky-smooth S-curve darkness inside the cave (peak dark 0.61 - 0.66 where backdrop swaps invisibly)
    tunnelDarkness: bell(p, 0.57, 0.61, 0.66, 0.705),
    // Warm golden light bloom as the train emerges from the cave into the flower meadow
    tunnelExitBloom: bell(p, 0.665, 0.69, 0.7, 0.74),
    petalFactor: bell(p, 0.685, 0.72, 0.855, 0.89),
    nightFactor: smoothstep(0.87, 0.94, p),
    fireflyFactor: smoothstep(0.88, 0.94, p),
  };
}

/**
 * Tính vị trí "tờ báo bay lên" trong tầng trên (0–52% chiều cao màn hình)
 * dựa trên khoảng cách từ `progress` hiện tại tới `photo.appearAt`.
 */
export function computeMemoryTransform(
  photo: MemoryPhoto,
  progress: number,
  viewportW: number,
  viewportH: number
): MemoryTransform {
  const windowHalf = 0.068;
  const rel = (progress - photo.appearAt) / windowHalf; // -1 (entering right) .. 0 (center) .. +1 (exiting left)
  if (rel < -1.15 || rel > 1.15) {
    return { visible: false, x: 0, y: 0, rotateDeg: photo.tiltDeg, scale: 0.9, opacity: 0 };
  }

  // Horizontal sweep: enters from right (~88% width) to left (~-12% width)
  const normX = 0.5 - rel * 0.48;
  const x = normX * viewportW;

  // Larger centered newspaper cards gliding cleanly across the middle band (between top dialogue and bottom-edge train)
  const estimatedCardH = Math.min(viewportH * 0.4, 220);
  const minTopY = Math.max(66, viewportH * 0.175);
  const maxTopY = Math.max(minTopY, viewportH * 0.72 - estimatedCardH);
  const centerTopY = (minTopY + maxTopY) * 0.5;
  const jitter = ((photo.laneY - 0.18) / 0.16) * Math.min(viewportH * 0.04, 16);
  const riseOffset = (1 - Math.abs(rel)) * -6 + Math.sin(rel * Math.PI) * 4;
  const y = Math.min(Math.max(centerTopY + jitter + riseOffset, minTopY), maxTopY);

  const rotateDeg = photo.tiltDeg - rel * 6;
  const scale = 0.88 + (1 - Math.min(Math.abs(rel), 1)) * 0.14;
  const fadeIn = smoothstep(-1.12, -0.55, rel);
  const fadeOut = 1 - smoothstep(0.55, 1.12, rel);
  const opacity = Math.max(0, Math.min(1, fadeIn * fadeOut));

  return {
    visible: opacity > 0.01,
    x,
    y,
    rotateDeg,
    scale,
    opacity,
  };
}

export function computeStage5DoorProgress(
  currentDoor: number,
  progress: number,
  velocity: number,
  dt: number
): number {
  const safeDt = Math.min(Math.max(Number.isFinite(dt) ? dt : 0.016, 0.001), 0.05);
  const atFinalStop = progress >= 0.945 && Math.abs(velocity) < 0.002;
  if (atFinalStop) {
    return Math.min(1, currentDoor + safeDt * 0.85);
  }
  if (progress < 0.9) {
    return Math.max(0, currentDoor - safeDt * 2.2);
  }
  return currentDoor;
}

type Listener = () => void;

class JourneyStore {
  progress = 0;
  targetProgress = 0;
  velocity = 0;
  hasStarted = false;
  isLocked = false;
  doorOpenProgress = 0;
  endingTriggered = false;
  endingDismissed = false;
  activeStageId: StageId = 'station-start';
  activeDialogueId: string | null = null;
  doorScreenPos = { x: 420, y: 240 };

  private listeners = new Set<Listener>();

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  notify(): void {
    for (const fn of this.listeners) {
      fn();
    }
  }

  reset(): void {
    this.progress = 0;
    this.targetProgress = 0;
    this.velocity = 0;
    this.hasStarted = false;
    this.isLocked = false;
    this.doorOpenProgress = 0;
    this.endingTriggered = false;
    this.endingDismissed = false;
    this.activeStageId = 'station-start';
    this.activeDialogueId = null;
    this.notify();
  }
}

export const journeyStore = new JourneyStore();
