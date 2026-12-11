import {
  CHAPTER_STATIONS,
  type ChapterMusicProfile,
  type ChapterStationId,
} from '../data/journey';
import { computeAtmospherePalette, type IntroStage, type StationTravelPhase } from './journeyStore';

/**
 * Hỗn hợp âm thanh theo tiến độ hành trình và trạng thái bến ga.
 * Mọi lớp đều là hàm liên tục của `progress` + `stationPhase` giúp chuyển cảnh, qua Hang Pha Lê & vào/rời ga êm ái.
 */
export interface AudioMix {
  /** Nhạc nền (hộp nhạc / piano + strings, hoặc bgm.mp3 nếu có) */
  musicGain: number;
  /** Lọc thông thấp tổng: hạ dần để âm thanh ấm, xa hơn trong hầm và lúc về đêm */
  lowPassHz: number;
  /** Mưa (Chặng 2B biển bão) */
  rainGain: number;
  /** Gió: gió nhẹ đồng cỏ, gió hẻm núi, gió bão ngoài biển, gió khi ra khỏi Hang Pha Lê */
  windGain: number;
  /** Tần số trung tâm của gió */
  windToneHz: number;
  /** Chim hót ở đồng cỏ và thảo nguyên hoa ngoài trời (lặng dần bên trong Hang Pha Lê) */
  birdGain: number;
  /** Sóng biển vỗ */
  oceanGain: number;
  /** Nhịp sóng dâng (Hz) */
  oceanSwellHz: number;
  /** Tiếng vọng trầm trong đường hầm Chặng 2 */
  tunnelGain: number;
  /** Cộng hưởng lung linh dịu nhẹ bên trong Hang Pha Lê Chặng 3 */
  crystalCaveGain: number;
  /** Tiếng côn trùng / dế kêu đêm */
  cricketGain: number;
  /** Không khí yên tĩnh sân ga khi tàu vào/dừng tại bến ga */
  stationAmbienceGain: number;
  /** Mật độ giai điệu nhạc nền (0 = chỉ còn hợp âm nền) */
  melodyDensity: number;
  /** Sấm xa có thể vang khi bão đủ lớn */
  thunderEnabled: boolean;
  /** Cấu hình hòa âm & âm sắc theo từng chặng / phân đoạn hiện tại */
  chapterMusicProfile: ChapterMusicProfile;
  /** Đang dừng nghỉ cảm xúc tại sân ga */
  isStationIdle: boolean;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function resolveChapterMusicProfile(
  progress: number,
  activeStationId: ChapterStationId | null = null,
  isFinalLetterOpen = false
): ChapterMusicProfile {
  const p = clamp01(Number.isFinite(progress) ? progress : 0);
  if (isFinalLetterOpen || p >= 0.962) {
    return 'final-letter';
  }
  if (activeStationId) {
    const matched = CHAPTER_STATIONS.find((s) => s.id === activeStationId);
    if (matched) return matched.musicProfile;
  }
  if (p < 0.13) return 'meadow';
  if (p < 0.45) return 'hardship';
  if (p < 0.562) return 'crystal-cave';
  if (p < 0.675) return 'happiness';
  if (p < 0.795) return 'birthday';
  return 'special';
}

export function computeAudioMix(
  progress: number,
  stationPhase: StationTravelPhase = 'traveling',
  activeStationId: ChapterStationId | null = null,
  isFinalLetterOpen = false,
  introStage: IntroStage = 'departed'
): AudioMix {
  const p = clamp01(Number.isFinite(progress) ? progress : 0);
  if (introStage !== 'departed' && p < 0.02) {
    return {
      musicGain: 0.34,
      lowPassHz: 6800,
      rainGain: 0,
      windGain: 0.05,
      windToneHz: 260,
      birdGain: 0.28,
      oceanGain: 0,
      oceanSwellHz: 0.09,
      tunnelGain: 0,
      crystalCaveGain: 0,
      cricketGain: 0,
      stationAmbienceGain: 0.14,
      melodyDensity: 0.52,
      thunderEnabled: false,
      chapterMusicProfile: 'meadow',
      isStationIdle: true,
    };
  }
  const atmo = computeAtmospherePalette(p);

  const meadow = smoothstep(0.0, 0.025, p) * (1 - smoothstep(0.105, 0.14, p));
  const night = atmo.nightFactor;
  const tunnel = atmo.tunnelDarkness;
  const crystal = atmo.crystalCaveFactor;
  const weather = atmo.weatherIntensity;
  const dust = atmo.dustFactor;
  const petals = atmo.petalFactor;
  const finalQuiet = smoothstep(0.955, 0.99, p);

  const chapterMusicProfile = resolveChapterMusicProfile(p, activeStationId, isFinalLetterOpen);
  const isStationIdle = stationPhase === 'idle';
  const isArriving = stationPhase === 'arriving';
  const isDeparting = stationPhase === 'departing';

  const stationDamp = isStationIdle ? 0.65 : isArriving ? 0.76 : isDeparting ? 0.92 : 1;
  const baseMusicGain = Math.max(0.24, 0.56 - night * 0.24 - tunnel * 0.14 - weather * 0.06);
  const finalLetterMult = isFinalLetterOpen ? 0.045 : 0.06;
  const musicGain =
    (baseMusicGain * stationDamp) * (1 - finalQuiet) + finalLetterMult * finalQuiet;

  const baseLowPassHz = Math.max(
    1800,
    14000 - night * 10800 - tunnel * 9000 - weather * 4500 - crystal * 2800
  );
  const stationFilterMult = isStationIdle ? 0.78 : isArriving ? 0.88 : 1;
  const lowPassHz = Math.max(
    1150,
    (baseLowPassHz * stationFilterMult) * (1 - finalQuiet) + 1200 * finalQuiet
  );

  const stationAmbienceGain = isFinalLetterOpen
    ? 0.06
    : isStationIdle
      ? 0.28 * (1 - finalQuiet * 0.5)
      : isArriving
        ? 0.18
        : isDeparting
          ? 0.06
          : 0;

  return {
    musicGain,
    lowPassHz,
    rainGain: weather * 0.14 * (isStationIdle ? 0.6 : 1),
    windGain:
      (meadow * 0.08 + dust * 0.15 + weather * 0.12 + petals * 0.06 + crystal * 0.025) *
        (1 - finalQuiet) *
        (isStationIdle ? 0.68 : 1) +
      0.04 * finalQuiet,
    windToneHz: 260 + dust * 220 + weather * 140,
    birdGain: (meadow * 0.55 + petals * 0.4) * (1 - night) * (1 - crystal * 0.9),
    oceanGain: atmo.oceanFactor * (0.14 + weather * 0.16) * (isStationIdle ? 0.65 : 1),
    oceanSwellHz: 0.09 + weather * 0.22,
    tunnelGain: tunnel * 0.42,
    crystalCaveGain: crystal * 0.32 * (isStationIdle ? 0.5 : 1),
    cricketGain: atmo.fireflyFactor * (0.26 - finalQuiet * 0.19),
    stationAmbienceGain,
    melodyDensity: clamp01(
      (1 - tunnel * 0.75 - weather * 0.45 - night * 0.4 - finalQuiet * 0.45) *
        (isStationIdle ? 0.55 : 1)
    ),
    thunderEnabled: weather > 0.45 && !isStationIdle,
    chapterMusicProfile,
    isStationIdle,
  };
}

/**
 * Nhịp "xình xịch" của bánh tàu theo tốc độ kéo (progress/giây).
 * Trả về số nhịp mỗi giây và độ lớn; đứng yên thì im lặng.
 */
export function computeChugRhythm(velocity: number): { beatsPerSecond: number; gain: number } {
  const speed = Math.abs(Number.isFinite(velocity) ? velocity : 0);
  if (speed < 0.0008) return { beatsPerSecond: 0, gain: 0 };
  return {
    beatsPerSecond: Math.min(7, 0.9 + speed * 260),
    gain: Math.min(0.2, speed * 9),
  };
}
