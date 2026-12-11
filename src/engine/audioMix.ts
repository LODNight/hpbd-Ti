import { computeAtmospherePalette } from './journeyStore';

/**
 * Hỗn hợp âm thanh theo tiến độ hành trình. Mọi lớp đều là hàm liên tục của `progress`
 * nên khi kéo qua ranh giới các chặng, âm thanh tự hòa trộn mượt (không bật/tắt đột ngột).
 */
export interface AudioMix {
  /** Nhạc nền (hộp nhạc + pad, hoặc bgm.mp3 nếu có) */
  musicGain: number;
  /** Lọc thông thấp tổng: hạ dần để âm thanh ấm, xa hơn trong hầm và lúc về đêm */
  lowPassHz: number;
  /** Mưa (Chặng 3, tăng dần theo cơn bão) */
  rainGain: number;
  /** Gió: gió nhẹ đồng cỏ, gió hú hẻm núi, gió bão ngoài biển */
  windGain: number;
  /** Tần số trung tâm của gió: càng cao càng "rít" */
  windToneHz: number;
  /** Chim hót ở đồng cỏ và thảo nguyên hoa */
  birdGain: number;
  /** Sóng biển vỗ (Chặng 3) */
  oceanGain: number;
  /** Nhịp sóng dâng: chậm khi biển lặng, nhanh khi có bão (Hz) */
  oceanSwellHz: number;
  /** Tiếng vọng trầm trong đường hầm */
  tunnelGain: number;
  /** Dế kêu ở nhà ga đêm */
  cricketGain: number;
  /** Mật độ giai điệu hộp nhạc (0 = chỉ còn hợp âm nền) */
  melodyDensity: number;
  /** Sấm có thể nổ khi bão đủ lớn */
  thunderEnabled: boolean;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function computeAudioMix(progress: number): AudioMix {
  const p = clamp01(Number.isFinite(progress) ? progress : 0);
  const atmo = computeAtmospherePalette(p);

  // Đồng cỏ: rõ nhất từ khi rời ga tới trước hẻm núi (Chặng 1: 0.02 -> 0.14)
  const meadow = smoothstep(0.0, 0.025, p) * (1 - smoothstep(0.115, 0.16, p));

  const night = atmo.nightFactor;
  const tunnel = atmo.tunnelDarkness;
  const weather = atmo.weatherIntensity;
  const dust = atmo.dustFactor;
  const petals = atmo.petalFactor;
  const finalQuiet = smoothstep(0.955, 0.99, p);

  const baseMusicGain = Math.max(0.24, 0.56 - night * 0.24 - tunnel * 0.14 - weather * 0.06);
  const musicGain = baseMusicGain * (1 - finalQuiet) + 0.06 * finalQuiet;
  const baseLowPassHz = Math.max(1800, 14000 - night * 10800 - tunnel * 9000 - weather * 4500);
  const lowPassHz = baseLowPassHz * (1 - finalQuiet) + 1200 * finalQuiet;

  return {
    musicGain,
    lowPassHz,
    rainGain: weather * 0.14,
    windGain:
      (meadow * 0.08 + dust * 0.15 + weather * 0.12 + petals * 0.06) * (1 - finalQuiet) +
      0.045 * finalQuiet,
    windToneHz: 260 + dust * 220 + weather * 140,
    birdGain: (meadow * 0.55 + petals * 0.4) * (1 - night),
    oceanGain: atmo.oceanFactor * (0.14 + weather * 0.16),
    oceanSwellHz: 0.09 + weather * 0.22,
    tunnelGain: tunnel * 0.42,
    cricketGain: atmo.fireflyFactor * (0.26 - finalQuiet * 0.18),
    melodyDensity: clamp01(1 - tunnel * 0.75 - weather * 0.45 - night * 0.4 - finalQuiet * 0.45),
    thunderEnabled: weather > 0.45,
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
