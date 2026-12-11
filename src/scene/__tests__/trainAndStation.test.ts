import { describe, it, expect } from 'vitest';
import { computeWheelAngleDelta } from '../Train3D';
import { computeStationOffsetX } from '../StationScene';

describe('train and station scene math', () => {
  it('rotates train wheels clockwise (negative Z) proportionally to positive velocity', () => {
    expect(computeWheelAngleDelta(0, 0.016)).toBe(0);
    const delta = computeWheelAngleDelta(0.02, 0.016);
    expect(delta).toBeLessThan(0);
    expect(computeWheelAngleDelta(-0.02, 0.016)).toBeGreaterThan(0);
  });

  it('positions departure station centered at start and arrival station centered at end', () => {
    expect(computeStationOffsetX(0, 0)).toBeCloseTo(0, 5);
    expect(computeStationOffsetX(0.2, 0)).toBeLessThan(-15);
    expect(computeStationOffsetX(1, 1)).toBeCloseTo(0, 5);
    expect(computeStationOffsetX(0.8, 1)).toBeGreaterThan(15);
  });
});
