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
  if (p < 0.06) return null;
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
}

const PALETTE_STOPS: PaletteStop[] = [
  { at: 0.0, skyTop: '#b7d4df', skyBottom: '#f7efe1', fogColor: '#efeae0', lightIntensity: 1.15 },
  { at: 0.15, skyTop: '#a8cfdc', skyBottom: '#f4eedf', fogColor: '#eaf0e7', lightIntensity: 1.2 },
  { at: 0.33, skyTop: '#c49d7e', skyBottom: '#eddac3', fogColor: '#dfc6ab', lightIntensity: 1.05 },
  { at: 0.45, skyTop: '#7e99ab', skyBottom: '#c9d7df', fogColor: '#b5c6d1', lightIntensity: 0.92 },
  { at: 0.55, skyTop: '#4a5f73', skyBottom: '#8196a6', fogColor: '#697d8e', lightIntensity: 0.68 },
  { at: 0.64, skyTop: '#1c222b', skyBottom: '#29303b', fogColor: '#1f242d', lightIntensity: 0.35 },
  { at: 0.79, skyTop: '#c4dff0', skyBottom: '#fce8dc', fogColor: '#f6ebe2', lightIntensity: 1.28 },
  { at: 0.92, skyTop: '#4e5478', skyBottom: '#c98f79', fogColor: '#7a687c', lightIntensity: 0.72 },
  { at: 1.0, skyTop: '#1a2238', skyBottom: '#34415e', fogColor: '#252f47', lightIntensity: 0.45 },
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

  return {
    skyTop: lerpHex(prev.skyTop, next.skyTop, t),
    skyBottom: lerpHex(prev.skyBottom, next.skyBottom, t),
    fogColor: lerpHex(prev.fogColor, next.fogColor, t),
    lightIntensity: prev.lightIntensity + (next.lightIntensity - prev.lightIntensity) * t,
    dustFactor: bell(p, 0.23, 0.28, 0.39, 0.43),
    // Keep ocean alive smoothly until the train is sheltered inside the mountain cliff (0.615)
    oceanFactor: bell(p, 0.41, 0.44, 0.585, 0.62),
    // Calm ocean first (0.42-0.46), then waves + rain + wind + lightning intensify, tapering gently into the cave
    rainFactor: bell(p, 0.46, 0.525, 0.575, 0.615),
    // Silky-smooth S-curve darkness inside the cave (peak dark 0.62 - 0.67 where backdrop swaps invisibly)
    tunnelDarkness: bell(p, 0.58, 0.62, 0.67, 0.715),
    // Warm golden light bloom as the train emerges from the cave into the flower meadow
    tunnelExitBloom: bell(p, 0.675, 0.7, 0.71, 0.75),
    petalFactor: bell(p, 0.695, 0.73, 0.865, 0.9),
    nightFactor: smoothstep(0.88, 0.96, p),
    fireflyFactor: smoothstep(0.89, 0.96, p),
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
  const estimatedCardH = Math.min(viewportH * 0.44, 240);
  const minTopY = Math.max(46, viewportH * 0.14);
  const maxTopY = Math.max(minTopY, viewportH * 0.72 - estimatedCardH);
  const centerTopY = (minTopY + maxTopY) * 0.5;
  const jitter = ((photo.laneY - 0.18) / 0.16) * Math.min(viewportH * 0.06, 22);
  const riseOffset = (1 - Math.abs(rel)) * -8 + Math.sin(rel * Math.PI) * 5;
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
  const atFinalStop = progress >= 0.96 && Math.abs(velocity) < 0.002;
  if (atFinalStop) {
    return Math.min(1, currentDoor + safeDt * 0.85);
  }
  if (progress < 0.92) {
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
