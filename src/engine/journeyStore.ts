import {
  CHAPTER_STATIONS,
  DIALOGUE_BEATS,
  JOURNEY_STAGES,
  MEMORY_PHOTOS,
  type ChapterStationId,
  type DialogueBeat,
  type MemoryPhoto,
  type StageId,
} from '../data/journey';

export type StationTravelPhase = 'traveling' | 'arriving' | 'idle' | 'departing';

export type IntroStage = 'waiting' | 'ticket' | 'departed';

export interface StationCueEvent {
  seq: number;
  stationId: ChapterStationId;
  kind: 'arrive' | 'depart';
}

export interface StationStateSnapshot {
  activeStationId: ChapterStationId | null;
  stationPhase: StationTravelPhase;
  stationIdleElapsed: number;
  dismissedStationId: ChapterStationId | null;
  cueSeq: number;
  lastStationCue: StationCueEvent | null;
}

export type EndingPhase =
  | 'idle'
  | 'decelerating'
  | 'stopped'
  | 'door-opening'
  | 'letter-ready'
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
  /** Ánh sáng dịu nhẹ khi ra khỏi đường hầm Chặng 2 tiến vào sân ga vách đá */
  tunnelExitBloom: number;
  /** Không gian Hang Pha Lê Phát Sáng ở Chặng 3 (0.454 -> 0.568) */
  crystalCaveFactor: number;
  /** Ánh sáng tự nhiên ùa vào khi thoát khỏi Hang Pha Lê ra đường ray ngoài trời Chặng 3 */
  crystalExitLight: number;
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
 * Làm dịu nhẹ tốc độ kéo khi tiến vào bến ga (~38%) và qua mốc lời thoại (~25%),
 * không bao giờ khóa cứng hoặc ép dừng thao tác kéo.
 */
export function applyMilestoneResistance(progress: number, deltaProgress: number): number {
  const p = clampProgress(progress);
  for (const s of CHAPTER_STATIONS) {
    if (Math.abs(p - s.anchorProgress) < 0.012) {
      return deltaProgress * 0.62;
    }
  }
  for (const beat of DIALOGUE_BEATS) {
    if (Math.abs(p - beat.at) < 0.006) {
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
  const stops = Array.from(
    new Set([
      0,
      ...DIALOGUE_BEATS.map((b) => b.at),
      ...CHAPTER_STATIONS.map((s) => s.anchorProgress),
      0.985,
    ])
  ).sort((a, b) => a - b);

  if (dir > 0) {
    for (const s of stops) {
      if (s > p + 0.008) return s;
    }
    return 1;
  }

  for (let i = stops.length - 1; i >= 0; i--) {
    if (stops[i] < p - 0.008) return stops[i];
  }
  return 0;
}

const STATION_REARM_RADIUS = 0.025;

/**
 * Hệ số hiển thị ảnh kỷ niệm theo vị trí trên hành trình [0..1] (hỗ trợ cả kéo xuôi & ngược):
 * - Zone A (trong chặng): 1.0
 * - Zone B (tiếp cận bến ga): giảm mượt 1 -> 0
 * - Zone C (bên trong sân ga [entryBoundary, exitBoundary]): 0.0 tuyệt đối
 * - Zone D (rời bến ga): tăng mượt 0 -> 1
 */
export function computeStationPhotoMask(progress: number): number {
  const p = clampProgress(progress);
  if (p < 0.02 || p >= 0.96) return 0;
  if (p < 0.026) return smoothstep(0.02, 0.026, p);

  for (const s of CHAPTER_STATIONS) {
    if (p >= s.entryBoundary && p <= s.exitBoundary) return 0;
    if (p > s.approachStart && p < s.entryBoundary) {
      return 1 - smoothstep(s.approachStart, s.entryBoundary, p);
    }
    if (p > s.exitBoundary && p < s.revealEnd) {
      return smoothstep(s.exitBoundary, s.revealEnd, p);
    }
  }
  return 1;
}

/**
 * Máy trạng thái chuyển tiếp giữa hành trình và 5 bến ga chặng với vùng trễ (hysteresis),
 * đảm bảo mỗi lần vào ga / rời ga chỉ phát đúng 1 tín hiệu âm thanh dù kéo nhanh hoặc quay đầu.
 */
export function advanceStationState(
  prev: StationStateSnapshot,
  progress: number,
  velocity: number,
  dt: number
): StationStateSnapshot {
  const p = clampProgress(progress);
  const safeDt = Math.min(Math.max(Number.isFinite(dt) ? dt : 0.016, 0.001), 0.05);
  const speed = Math.abs(Number.isFinite(velocity) ? velocity : 0);

  let dismissedId = prev.dismissedStationId;
  if (dismissedId) {
    const dismissedStation = CHAPTER_STATIONS.find((s) => s.id === dismissedId);
    if (!dismissedStation || Math.abs(p - dismissedStation.anchorProgress) > STATION_REARM_RADIUS) {
      dismissedId = null;
    }
  }

  let activeId = prev.activeStationId;
  let phase = prev.stationPhase;
  let idleElapsed = prev.stationIdleElapsed;
  let cueSeq = prev.cueSeq;
  let lastCue = prev.lastStationCue;

  const activeStation = activeId
    ? CHAPTER_STATIONS.find((s) => s.id === activeId) ?? null
    : null;

  let nearestStation = null as (typeof CHAPTER_STATIONS)[number] | null;
  let bestDist = Infinity;
  for (const s of CHAPTER_STATIONS) {
    if (s.id === dismissedId) continue;
    if (p >= s.approachStart && p <= s.exitBoundary) {
      const dist = Math.abs(p - s.anchorProgress);
      if (dist < bestDist) {
        bestDist = dist;
        nearestStation = s;
      }
    }
  }

  if (phase === 'traveling') {
    if (nearestStation) {
      activeId = nearestStation.id;
      phase = 'arriving';
      idleElapsed = 0;
      cueSeq += 1;
      lastCue = { seq: cueSeq, stationId: nearestStation.id, kind: 'arrive' };
    }
  } else if (phase === 'arriving') {
    if (!activeStation || p < activeStation.approachStart - 0.006 || p > activeStation.revealEnd + 0.006) {
      activeId = null;
      phase = 'traveling';
      idleElapsed = 0;
    } else if (
      p >= activeStation.entryBoundary &&
      p <= activeStation.exitBoundary &&
      speed < 0.0022
    ) {
      phase = 'idle';
      idleElapsed = 0;
    }
  } else if (phase === 'idle') {
    if (!activeStation) {
      phase = 'traveling';
      idleElapsed = 0;
    } else if (
      p < activeStation.entryBoundary - 0.004 ||
      p > activeStation.exitBoundary + 0.004
    ) {
      phase = 'departing';
      dismissedId = activeStation.id;
      idleElapsed = 0;
      cueSeq += 1;
      lastCue = { seq: cueSeq, stationId: activeStation.id, kind: 'depart' };
    } else {
      idleElapsed += safeDt;
    }
  } else if (phase === 'departing') {
    if (!activeStation || p < activeStation.approachStart - 0.006 || p > activeStation.revealEnd + 0.006) {
      activeId = null;
      phase = 'traveling';
      idleElapsed = 0;
    }
  }

  return {
    activeStationId: activeId,
    stationPhase: phase,
    stationIdleElapsed: idleElapsed,
    dismissedStationId: dismissedId,
    cueSeq,
    lastStationCue: lastCue,
  };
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
  if (p < 0.02) return null;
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
    at: 0.1,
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
    at: 0.19,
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
    at: 0.27,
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
    at: 0.34,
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
    at: 0.395,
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
    at: 0.441,
    skyTop: '#7a838c',
    skyBottom: '#b8bdc2',
    fogColor: '#9da4ab',
    lightIntensity: 0.82,
    sunPosition: [-2, 8, 6],
    sunColor: '#d9dfe6',
    hemiSkyColor: '#9ca5b0',
    hemiGroundColor: '#66635e',
  },
  {
    at: 0.505,
    skyTop: '#2e3f5c',
    skyBottom: '#6f678f',
    fogColor: '#485278',
    lightIntensity: 0.78,
    sunPosition: [1, 7, 5],
    sunColor: '#e8d8ff',
    hemiSkyColor: '#8eb8e5',
    hemiGroundColor: '#5c5475',
  },
  {
    at: 0.615,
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
    at: 0.74,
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
    at: 0.88,
    skyTop: '#1e2742',
    skyBottom: '#384566',
    fogColor: '#28334e',
    lightIntensity: 0.52,
    sunPosition: [-5, 8, 5],
    sunColor: '#b7cbed',
    hemiSkyColor: '#2c395c',
    hemiGroundColor: '#2b364d',
  },
  {
    at: 1.0,
    skyTop: '#121829',
    skyBottom: '#222b42',
    fogColor: '#182034',
    lightIntensity: 0.32,
    sunPosition: [-7, 8.5, 5],
    sunColor: '#9eb8e0',
    hemiSkyColor: '#1f2944',
    hemiGroundColor: '#20283b',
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

  // Biến weatherIntensity [0..1] thống nhất điều khiển đồng bộ Chặng 2B (biển lặng -> giông bão)
  const weatherIntensity = bell(p, 0.278, 0.322, 0.358, 0.384);
  const oceanFactor = bell(p, 0.238, 0.262, 0.362, 0.388);

  const sunPosition: [number, number, number] = [
    prev.sunPosition[0] + (next.sunPosition[0] - prev.sunPosition[0]) * t,
    prev.sunPosition[1] + (next.sunPosition[1] - prev.sunPosition[1]) * t,
    prev.sunPosition[2] + (next.sunPosition[2] - prev.sunPosition[2]) * t,
  ];

  // Sương mờ nhẹ làm êm 3 ranh giới chuyển cảnh ngoài trời
  const veil12 = bell(p, 0.115, 0.128, 0.133, 0.152);
  const veil23 = bell(p, 0.228, 0.242, 0.248, 0.265);
  const veil45 = bell(p, 0.66, 0.674, 0.68, 0.7);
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

  // Tia nắng buổi sáng (trái -1) và thảo nguyên hoa Chặng 3 ngoài trời (phải +1)
  const beamMorning = bell(p, 0.015, 0.045, 0.095, 0.125);
  const beamGolden = bell(p, 0.565, 0.59, 0.65, 0.68);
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

  // Đồng bộ độ tối bầu trời & ánh sáng biển bão trực tiếp theo weatherIntensity
  const baseSkyTop = lerpHex(prev.skyTop, next.skyTop, t);
  const baseSkyBottom = lerpHex(prev.skyBottom, next.skyBottom, t);
  const baseFog = lerpHex(prev.fogColor, next.fogColor, t);
  const stormSkyBlend = oceanFactor * weatherIntensity * 0.25;
  const skyTop = stormSkyBlend > 0 ? lerpHex(baseSkyTop, '#3b4e61', stormSkyBlend) : baseSkyTop;
  const skyBottom =
    stormSkyBlend > 0 ? lerpHex(baseSkyBottom, '#6f8496', stormSkyBlend) : baseSkyBottom;
  const fogColor = stormSkyBlend > 0 ? lerpHex(baseFog, '#5c7082', stormSkyBlend) : baseFog;
  const baseLight = prev.lightIntensity + (next.lightIntensity - prev.lightIntensity) * t;
  const lightIntensity = Math.max(0.28, baseLight * (1 - stormSkyBlend * 0.45));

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
    dustFactor: bell(p, 0.128, 0.155, 0.225, 0.252),
    oceanFactor,
    weatherIntensity,
    rainFactor: weatherIntensity,
    tunnelDarkness: bell(p, 0.362, 0.378, 0.402, 0.418),
    tunnelExitBloom: bell(p, 0.415, 0.426, 0.432, 0.444),
    crystalCaveFactor: bell(p, 0.472, 0.492, 0.544, 0.568),
    crystalExitLight: bell(p, 0.544, 0.562, 0.574, 0.605),
    petalFactor: bell(p, 0.562, 0.585, 0.665, 0.692),
    nightFactor: smoothstep(0.675, 0.73, p),
    fireflyFactor: smoothstep(0.685, 0.735, p) * (1 - smoothstep(0.955, 0.99, p) * 0.6),
  };
}

/**
 * Tính vị trí "tờ báo bay lên" trong dải giữa màn hình, nhân thêm computeStationPhotoMask
 * để ảnh mờ dần khi tiến vào bến ga (Zone B) và biến mất 100% trong sân ga (Zone C).
 */
export function computeMemoryTransform(
  photo: MemoryPhoto,
  progress: number,
  viewportW: number,
  viewportH: number
): MemoryTransform {
  const stationMask = computeStationPhotoMask(progress);
  if (stationMask <= 0.01) {
    return { visible: false, x: 0, y: 0, rotateDeg: photo.tiltDeg, scale: 0.9, opacity: 0 };
  }

  const windowHalf = 0.0165;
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
  const opacity = Math.max(0, Math.min(1, fadeIn * fadeOut)) * stationMask;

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
  const atFinalStop = progress >= 0.97 && Math.abs(velocity) < 0.002;
  if (atFinalStop) {
    return Math.min(1, currentDoor + safeDt * 0.72);
  }
  if (progress < 0.95) {
    return Math.max(0, currentDoor - safeDt * 2.2);
  }
  return currentDoor;
}

/**
 * Ending Timeline độc lập khỏi tiến độ kéo trực tiếp ở Góc nhỏ cuối sân ga:
 * decelerating -> stopped (khoảng lặng 0.55s) -> door-opening -> letter-ready (chờ Ti chạm tờ giấy viết tay).
 */
export function advanceEndingTimeline(
  prev: EndingTimelineSnapshot,
  progress: number,
  velocity: number,
  dt: number
): EndingTimelineSnapshot {
  const safeDt = Math.min(Math.max(Number.isFinite(dt) ? dt : 0.016, 0.001), 0.05);

  if (progress < 0.95) {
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

  if (progress < 0.97) {
    return {
      ...prev,
      endingPhase: prev.endingPhase === 'idle' ? 'idle' : 'decelerating',
      endingElapsed: 0,
    };
  }

  // progress >= 0.97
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
    if (door >= 0.95) {
      door = 1;
      phase = triggered ? 'reading' : 'letter-ready';
      elapsed = 0;
    }
  } else if (phase === 'letter-ready') {
    door = 1;
  } else if (phase === 'card-flying') {
    door = 1;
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
  introStage: IntroStage = 'waiting';
  introTicketSeq = 0;
  introDepartSeq = 0;
  progress = 0;
  targetProgress = 0;
  velocity = 0;
  direction: -1 | 0 | 1 = 0;
  isDragging = false;
  isPaused = false;
  hasStarted = false;
  activeStageId: StageId = 'station-start';
  activeDialogueId: string | null = null;

  // === Station Transition State (5 Chapter Stations) ===
  activeStationId: ChapterStationId | null = null;
  stationPhase: StationTravelPhase = 'traveling';
  stationIdleElapsed = 0;
  dismissedStationId: ChapterStationId | null = null;
  stationOverlayDismissed = false;
  cueSeq = 0;
  lastStationCue: StationCueEvent | null = null;
  photoInteractSeq = 0;
  masterVolume = 1;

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

  openIntroTicket(): void {
    if (this.introStage !== 'waiting' || this.hasStarted) return;
    this.introStage = 'ticket';
    this.introTicketSeq += 1;
    this.notify();
  }

  markJourneyDeparted(): void {
    if (this.introStage === 'departed' && this.hasStarted) return;
    const shouldEmitDepart = this.introStage !== 'departed';
    this.introStage = 'departed';
    this.hasStarted = true;
    if (shouldEmitDepart) {
      this.introDepartSeq += 1;
    }
    this.notify();
  }

  departActiveStation(): void {
    const station = CHAPTER_STATIONS.find((s) => s.id === this.activeStationId);
    if (!station) return;
    if (this.stationPhase !== 'departing') {
      this.cueSeq += 1;
      this.lastStationCue = { seq: this.cueSeq, stationId: station.id, kind: 'depart' };
    }
    this.stationPhase = 'departing';
    this.dismissedStationId = station.id;
    this.stationOverlayDismissed = false;
    this.isLocked = this.isPhotoOpen || this.endingTriggered;
    this.isPaused = this.isPhotoOpen || this.endingTriggered;
    this.targetProgress = clampProgress(station.departureTargetProgress);
    this.direction = 1;
    this.notify();
  }

  dismissStationOverlay(): void {
    this.stationOverlayDismissed = true;
    this.notify();
  }

  reopenStationOverlay(): void {
    this.stationOverlayDismissed = false;
    this.notify();
  }

  emitPhotoOpenCue(): void {
    this.photoInteractSeq += 1;
    this.notify();
  }

  setMasterVolume(vol: number): void {
    this.masterVolume = Number.isFinite(vol) ? Math.min(1, Math.max(0, vol)) : 1;
    this.notify();
  }

  openFinalLetter(): void {
    this.endingPhase = 'reading';
    this.endingTriggered = true;
    this.endingDismissed = false;
    this.isLocked = true;
    this.isPaused = true;
    this.notify();
  }

  closeFinalLetter(): void {
    this.endingTriggered = false;
    this.endingDismissed = true;
    this.isLocked = this.isPhotoOpen;
    this.isPaused = this.isPhotoOpen;
    this.notify();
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
    this.introStage = 'waiting';
    this.introTicketSeq = 0;
    this.introDepartSeq = 0;
    this.progress = 0;
    this.targetProgress = 0;
    this.velocity = 0;
    this.direction = 0;
    this.isDragging = false;
    this.isPaused = false;
    this.hasStarted = false;
    this.activeStageId = 'station-start';
    this.activeDialogueId = null;

    this.activeStationId = null;
    this.stationPhase = 'traveling';
    this.stationIdleElapsed = 0;
    this.dismissedStationId = null;
    this.stationOverlayDismissed = false;
    this.cueSeq = 0;
    this.lastStationCue = null;
    this.photoInteractSeq = 0;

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
