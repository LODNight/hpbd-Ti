import { describe, it, expect } from 'vitest';
import { computeParallaxX } from '../DioramaWorld';
import { computeLightningFlash, wrapHorizontal } from '../WeatherEffects';

describe('2.5D diorama and weather math', () => {
  it('scrolls deeper parallax layers slower than foreground layers', () => {
    const farX = computeParallaxX(0.5, 0.25);
    const midX = computeParallaxX(0.5, 0.6);
    const nearX = computeParallaxX(0.5, 1.0);
    expect(Math.abs(farX)).toBeLessThan(Math.abs(midX));
    expect(Math.abs(midX)).toBeLessThan(Math.abs(nearX));
  });

  it('keeps storm lightning gentle (<= 0.45) and silent outside storm stage', () => {
    expect(computeLightningFlash(1.5, 0)).toBe(0);
    for (let t = 0; t < 20; t += 0.13) {
      const flash = computeLightningFlash(t, 1);
      expect(flash).toBeGreaterThanOrEqual(0);
      expect(flash).toBeLessThanOrEqual(0.45);
    }
  });

  it('wraps drifting petal X cleanly inside [-10, 10] even after 100+ seconds', () => {
    const xAfter100s = wrapHorizontal(-5 - 100 * 1.4, -10, 10);
    expect(xAfter100s).toBeGreaterThanOrEqual(-10);
    expect(xAfter100s).toBeLessThanOrEqual(10);
  });
});
