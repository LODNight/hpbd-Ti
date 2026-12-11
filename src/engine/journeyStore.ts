import {
  DIALOGUE_BEATS,
  JOURNEY_STAGES,
  MEMORY_PHOTOS,
  type DialogueBeat,
  type MemoryPhoto,
  type StageId,
} from '../data/journey';

export type EndingPhase =
  | 'idle'
  | 'decelerating'
  | 'stopped'
  | 'door-opening'
  | 'card-flying'
  | 'reading';

export type QualityTier = 'high' | 'performance';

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
  transitionProgress: number;
  sunbeamColor: string;
  sunbeamOpacity: number;
  sunbeamSide: number;
  tunnelDarkness: number;
  /** Ánh sáng vàng dịu ùa ra khi tàu vừa thoát khỏi cửa hang sang thảo nguyên hoa */
  tunnelExitBloom: number;
  nightFactor: number;
  dustFactor: number;
  oceanFactor: number;
  /** Cường độ thời tiết thống nhất [0..1] cho sóng biển, mưa, gió, bầu trời, sấm & âm thanh Chặng 3 */
  weatherIntensity: number;
  /** Giữ tương thích ngược, luôn đồng nhất với weatherIntensity */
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

export interface EndingTimelineSnapshot {
  endingPhase: EndingPhase;
  endingElapsed: number;
  doorOpenProgress: number;
  endingTriggered: boolean;
  endingDismissed: boolean;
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

/**
 * Làm dịu nhẹ tốc độ kéo (~25%) khi đi qua trung tâm các tấm ảnh kỷ niệm để người xem dễ ngắm,
 * không bao giờ khóa cứng hoặc ép dừng thao tác kéo.
 */
export function applyMilestoneResistance(progress: number, deltaProgress: number): number {
  const p = clampProgress(progress);
  for (const photo of MEMORY_PHOTOS) {
    if (Math.abs(p - photo.appearAt) < 0.012) {
      return deltaProgress * 0.75;
    }
  }
  return deltaProgress;
}

/**
 * Tìm mốc tiến độ kế tiếp hoặc trước đó cho điều hướng nút tiến/lùi và bàn phím.
 */
export function getAdjacentMilestoneProgress(progress: number, dir: -1 | 1): number {
  const p = clampProgress(progress);
  const stops = [
    0,
    ...MEMORY_PHOTOS.map((m) => m.appearAt),
    0.96,
  ].sort((a, b) => a - b);

  if (dir > 0) {
    for (const s of stops) {
      if (s > p + 0.015) return s;
    }
    return 1;
  }

  for (let i = stops.length - 1; i >= 0; i--) {
    if (stops[i] < p - 0.015) return stops[i];
  }
  return 0;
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

  // Biến weatherIntensity [0..1] thống nhất điều khiển đồng bộ toàn bộ Chặng 3 (biển lặng -> giông bão)
  const weatherIntensity = bell(p, 0.44, 0.51, 0.565, 0.605);
  const oceanFactor = bell(p, 0.39, 0.42, 0.575, 0.61);

  const sunPosition: [number, number, number] = [
    prev.sunPosition[0] + (next.sunPosition[0] - prev.sunPosition[0]) * t,
    prev.sunPosition[1] + (next.sunPosition[1] - prev.sunPosition[1]) * t,
    prev.sunPosition[2] + (next.sunPosition[2] - prev.sunPosition[2]) * t,
  ];

  // Sương mờ nhẹ làm êm 3 ranh giới chuyển chặng ngoài trời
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

  // Tia nắng buổi sáng (trái -1) và thảo nguyên hoa hoàng hôn (phải +1)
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

  // Đồng bộ độ tối bầu trời & ánh sáng Chặng 3 trực tiếp theo weatherIntensity
  const baseSkyTop = lerpHex(prev.skyTop, next.skyTop, t);
  const baseSkyBottom = lerpHex(prev.skyBottom, next.skyBottom, t);
  const baseFog = lerpHex(prev.fogColor, next.fogColor, t);
  const stormSkyBlend = oceanFactor * weatherIntensity * 0.25;
  const skyTop = stormSkyBlend > 0 ? lerpHex(baseSkyTop, '#3b4e61', stormSkyBlend) : baseSkyTop;
  const skyBottom =
    stormSkyBlend > 0 ? lerpHex(baseSkyBottom, '#6f8496', stormSkyBlend) : baseSkyBottom;
  const fogColor = stormSkyBlend > 0 ? lerpHex(baseFog, '#5c7082', stormSkyBlend) : baseFog;
  const baseLight = prev.lightIntensity + (next.lightIntensity - prev.lightIntensity) * t;
  const lightIntensity = Math.max(0.3, baseLight * (1 - stormSkyBlend * 0.45));

  return {
    skyTop,
    skyBottom,
    fogColor,
    lightIntensity,
    sunPosition,
    sunColor: lerpHex(prev.sunColor, next.sunColor, t),
    hemiSkyColor: lerpHex(prev.hemiSkyColor, next.hemiSkyColor, t),
    hemiGroundColor: lerpHex(prev.hemiGroundColor, next.hemiGroundColor, t),
    transitionVeilColor,
    transitionVeilOpacity,
    transitionProgress: t,
    sunbeamColor,
    sunbeamOpacity,
    sunbeamSide,
    dustFactor: bell(p, 0.21, 0.26, 0.37, 0.41),
    oceanFactor,
    weatherIntensity,
    rainFactor: weatherIntensity,
    tunnelDarkness: bell(p, 0.57, 0.61, 0.66, 0.705),
    tunnelExitBloom: bell(p, 0.665, 0.69, 0.7, 0.74),
    petalFactor: bell(p, 0.685, 0.72, 0.855, 0.89),
    nightFactor: smoothstep(0.87, 0.94, p),
    fireflyFactor: smoothstep(0.88, 0.94, p),
  };
}

/**
 * Tính vị trí "tờ báo bay lên" trong dải giữa màn hình (giữa thanh thoại trên và tàu ở đáy).
 */
export function computeMemoryTransform(
  photo: MemoryPhoto,
  progress: number,
  viewportW: number,
  viewportH: number
): MemoryTransform {
  const windowHalf = 0.068;
  const rel = (progress - photo.appearAt) / windowHalf;
  if (rel < -1.15 || rel > 1.15) {
    return { visible: false, x: 0, y: 0, rotateDeg: photo.tiltDeg, scale: 0.9, opacity: 0 };
  }

  const normX = 0.5 - rel * 0.48;
  const x = normX * viewportW;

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
    return Math.min(1, currentDoor + safeDt * 0.72);
  }
  if (progress < 0.9) {
    return Math.max(0, currentDoor - safeDt * 2.2);
  }
  return currentDoor;
}

/**
 * Ending Timeline độc lập khỏi tiến độ kéo trực tiếp:
 * decelerating -> stopped (khoảng lặng 0.55s) -> door-opening (mở cửa chậm rãi ~1.4s) -> card-flying -> reading.
 */
export function advanceEndingTimeline(
  prev: EndingTimelineSnapshot,
  progress: number,
  velocity: number,
  dt: number
): EndingTimelineSnapshot {
  const safeDt = Math.min(Math.max(Number.isFinite(dt) ? dt : 0.016, 0.001), 0.05);

  if (progress < 0.9) {
    const closingDoor = Math.max(0, prev.doorOpenProgress - safeDt * 2.2);
    return {
      endingPhase: 'idle',
      endingElapsed: 0,
      doorOpenProgress: closingDoor,
      endingTriggered: false,
      endingDismissed: false,
    };
  }

  if (prev.endingDismissed) {
    return {
      ...prev,
      endingTriggered: false,
    };
  }

  if (progress < 0.945) {
    return {
      ...prev,
      endingPhase: prev.endingPhase === 'idle' ? 'idle' : 'decelerating',
      endingElapsed: 0,
    };
  }

  // progress >= 0.945
  let phase = prev.endingPhase;
  let elapsed = prev.endingElapsed;
  let door = prev.doorOpenProgress;
  let triggered = prev.endingTriggered;

  if (phase === 'idle') {
    phase = Math.abs(velocity) < 0.0012 ? 'stopped' : 'decelerating';
    elapsed = 0;
  } else if (phase === 'decelerating') {
    if (Math.abs(velocity) < 0.0012) {
      phase = 'stopped';
      elapsed = 0;
    }
  } else if (phase === 'stopped') {
    elapsed += safeDt;
    if (elapsed >= 0.55) {
      phase = 'door-opening';
      elapsed = 0;
    }
  } else if (phase === 'door-opening') {
    door = Math.min(1, door + safeDt * 0.72);
    if (door >= 0.85) {
      phase = 'card-flying';
      triggered = true;
      elapsed = 0;
    }
  } else if (phase === 'card-flying') {
    door = Math.min(1, door + safeDt * 0.72);
    elapsed += safeDt;
    if (elapsed >= 0.85) {
      phase = 'reading';
    }
  } else if (phase === 'reading') {
    door = 1;
  }

  return {
    endingPhase: phase,
    endingElapsed: elapsed,
    doorOpenProgress: door,
    endingTriggered: triggered,
    endingDismissed: prev.endingDismissed,
  };
}

type Listener = () => void;

class JourneyStore {
  // === Journey State ===
  progress = 0;
  targetProgress = 0;
  velocity = 0;
  direction: -1 | 0 | 1 = 0;
  isDragging = false;
  isPaused = false;
  hasStarted = false;
  activeStageId: StageId = 'station-start';
  activeDialogueId: string | null = null;

  // === Ending Timeline State ===
  endingPhase: EndingPhase = 'idle';
  endingElapsed = 0;
  doorOpenProgress = 0;
  endingTriggered = false;
  endingDismissed = false;

  // === Scene State ===
  atmosphere: AtmospherePalette = computeAtmospherePalette(0);
  qualityTier: QualityTier = 'high';

  // === Interaction State ===
  isLocked = false;
  isPhotoOpen = false;
  orientation: 'landscape' | 'portrait' = 'landscape';
  doorScreenPos = { x: 420, y: 240 };

  private listeners = new Set<Listener>();

  refreshAtmosphere(): AtmospherePalette {
    this.atmosphere = computeAtmospherePalette(this.progress);
    return this.atmosphere;
  }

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
    this.direction = 0;
    this.isDragging = false;
    this.isPaused = false;
    this.hasStarted = false;
    this.activeStageId = 'station-start';
    this.activeDialogueId = null;

    this.endingPhase = 'idle';
    this.endingElapsed = 0;
    this.doorOpenProgress = 0;
    this.endingTriggered = false;
    this.endingDismissed = false;

    this.atmosphere = computeAtmospherePalette(0);
    this.isLocked = false;
    this.isPhotoOpen = false;
    this.notify();
  }
}

export const journeyStore = new JourneyStore();
