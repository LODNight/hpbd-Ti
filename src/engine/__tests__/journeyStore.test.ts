import { describe, it, expect } from 'vitest';
import {
  clampProgress,
  stepInertia,
  getStageAtProgress,
  getDialogueAtProgress,
  computeMemoryTransform,
  computeAtmospherePalette,
  computeStage5DoorProgress,
  advanceEndingTimeline,
  applyMilestoneResistance,
  getAdjacentMilestoneProgress,
  type EndingTimelineSnapshot,
} from '../journeyStore';
import { MEMORY_PHOTOS } from '../../data/journey';

describe('journeyStore pure math', () => {
  it('clamps out-of-bounds and NaN progress cleanly inside [0, 1]', () => {
    expect(clampProgress(-0.5)).toBe(0);
    expect(clampProgress(1.8)).toBe(1);
    expect(clampProgress(Number.NaN)).toBe(0);
    expect(clampProgress(0.42)).toBeCloseTo(0.42, 5);
  });

  it('converges inertia monotonically and reverses cleanly without NaN on large dt', () => {
    const forward = stepInertia(0.1, 0.4, 0.016);
    expect(forward.next).toBeGreaterThan(0.1);
    expect(forward.next).toBeLessThan(0.4);
    expect(forward.velocity).toBeGreaterThan(0);

    const reverse = stepInertia(0.6, 0.2, 0.016);
    expect(reverse.next).toBeLessThan(0.6);
    expect(reverse.velocity).toBeLessThan(0);

    const hugeDt = stepInertia(0.1, 0.9, 5.0);
    expect(Number.isFinite(hugeDt.next)).toBe(true);
    expect(hugeDt.next).toBeLessThanOrEqual(1);
  });

  it('resolves stage id across all 6 segments', () => {
    expect(getStageAtProgress(0.02)).toBe('station-start');
    expect(getStageAtProgress(0.15)).toBe('meadow');
    expect(getStageAtProgress(0.35)).toBe('mountains');
    expect(getStageAtProgress(0.55)).toBe('storm');
    expect(getStageAtProgress(0.66)).toBe('tunnel-flowers');
    expect(getStageAtProgress(0.78)).toBe('tunnel-flowers');
    expect(getStageAtProgress(0.95)).toBe('station-end');
  });

  it('returns null dialogue at opening station and active beat inside meadow', () => {
    expect(getDialogueAtProgress(0.01)).toBeNull();
    const beat = getDialogueAtProgress(0.17);
    expect(beat).not.toBeNull();
    expect(beat?.stageId).toBe('meadow');
  });

  it('computes atmosphere factors for canyon dust, calm-to-storm ocean, tunnel, flower meadow, and nightfall', () => {
    const canyon = computeAtmospherePalette(0.33);
    expect(canyon.dustFactor).toBeGreaterThan(0.8);

    const calmSea = computeAtmospherePalette(0.425);
    expect(calmSea.oceanFactor).toBeGreaterThan(0.8);
    expect(calmSea.rainFactor).toBe(0);

    const storm = computeAtmospherePalette(0.54);
    expect(storm.oceanFactor).toBeGreaterThan(0.8);
    expect(storm.rainFactor).toBeGreaterThan(0.8);

    const tunnel = computeAtmospherePalette(0.635);
    expect(tunnel.tunnelDarkness).toBeGreaterThan(0.8);
    expect(tunnel.tunnelExitBloom).toBe(0);

    const exitBloom = computeAtmospherePalette(0.695);
    expect(exitBloom.tunnelExitBloom).toBeGreaterThan(0.8);

    const flowers = computeAtmospherePalette(0.8);
    expect(flowers.tunnelDarkness).toBeLessThan(0.1);
    expect(flowers.petalFactor).toBeGreaterThan(0.7);

    const night = computeAtmospherePalette(0.96);
    expect(night.nightFactor).toBeGreaterThan(0.8);
    expect(night.fireflyFactor).toBeGreaterThan(0.6);

    // Sun direction tracks morning (left) -> golden hour (right)
    const morning = computeAtmospherePalette(0.12);
    expect(morning.sunPosition[0]).toBeLessThan(0);
    expect(flowers.sunPosition[0]).toBeGreaterThan(0);

    // Transition mist veil cushions stage boundaries without obscuring midpoints
    for (const boundary of [0.22, 0.4, 0.88]) {
      const veil = computeAtmospherePalette(boundary);
      expect(veil.transitionVeilOpacity).toBeGreaterThan(0.1);
      expect(veil.transitionVeilOpacity).toBeLessThanOrEqual(0.25);
    }
    for (const midpoint of [0.12, 0.5, 0.78]) {
      expect(computeAtmospherePalette(midpoint).transitionVeilOpacity).toBe(0);
    }

    // Golden-hour sunbeam active in Stage 4b
    expect(computeAtmospherePalette(0.78).sunbeamOpacity).toBeGreaterThan(0.15);
  });

  it('keeps larger centered memory cards cleanly above the lowered train on 844x390', () => {
    const photo = MEMORY_PHOTOS[0];
    const far = computeMemoryTransform(photo, 0.8, 844, 390);
    expect(far.visible).toBe(false);

    for (const p of MEMORY_PHOTOS) {
      const near = computeMemoryTransform(p, p.appearAt, 844, 390);
      expect(near.visible).toBe(true);
      expect(near.opacity).toBeGreaterThan(0.8);
      expect(near.y).toBeGreaterThanOrEqual(46);
      expect(near.y + 170).toBeLessThanOrEqual(390 * 0.74);
    }
  });

  it('opens Stage 5 train door only when stopped at final station and closes when dragging back', () => {
    expect(computeStage5DoorProgress(0, 0.8, 0, 0.016)).toBe(0);
    expect(computeStage5DoorProgress(0, 0.98, 0.05, 0.016)).toBe(0);

    const opening = computeStage5DoorProgress(0, 0.98, 0.0002, 0.05);
    expect(opening).toBeGreaterThan(0);

    const closing = computeStage5DoorProgress(0.8, 0.85, -0.02, 0.05);
    expect(closing).toBeLessThan(0.8);
  });

  it('advances EndingTimeline cleanly: decelerating -> stopped pause -> door-opening -> card-flying', () => {
    let snap: EndingTimelineSnapshot = {
      endingPhase: 'idle',
      endingElapsed: 0,
      doorOpenProgress: 0,
      endingTriggered: false,
      endingDismissed: false,
    };

    // Moving near end enters decelerating
    snap = advanceEndingTimeline(snap, 0.96, 0.01, 0.016);
    expect(snap.endingPhase).toBe('decelerating');
    expect(snap.endingTriggered).toBe(false);

    // Once stopped, waits ~0.55s quiet pause before opening door
    snap = advanceEndingTimeline(snap, 0.96, 0.0002, 0.02);
    expect(snap.endingPhase).toBe('stopped');
    expect(snap.doorOpenProgress).toBe(0);

    for (let i = 0; i < 15; i++) {
      snap = advanceEndingTimeline(snap, 0.96, 0, 0.05);
    }
    expect(snap.endingPhase).toBe('door-opening');

    for (let i = 0; i < 30; i++) {
      snap = advanceEndingTimeline(snap, 0.96, 0, 0.05);
    }
    expect(['card-flying', 'reading']).toContain(snap.endingPhase);
    expect(snap.endingTriggered).toBe(true);
    expect(snap.doorOpenProgress).toBeGreaterThanOrEqual(0.85);

    // Dragging back unwinds timeline cleanly
    snap = advanceEndingTimeline(snap, 0.85, -0.02, 0.05);
    expect(snap.endingPhase).toBe('idle');
    expect(snap.endingTriggered).toBe(false);
  });

  it('applies soft resistance near memory peaks and steps cleanly to adjacent milestones', () => {
    const firstPeak = MEMORY_PHOTOS[0].appearAt;
    expect(applyMilestoneResistance(firstPeak, 0.01)).toBeCloseTo(0.0075, 5);
    expect(applyMilestoneResistance(0.01, 0.01)).toBeCloseTo(0.01, 5);

    const nextStop = getAdjacentMilestoneProgress(0, 1);
    expect(nextStop).toBeCloseTo(firstPeak, 4);
    expect(getAdjacentMilestoneProgress(nextStop, -1)).toBe(0);
  });
});
