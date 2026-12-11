import { describe, it, expect, beforeEach } from 'vitest';
import { DIALOGUE_BEATS, MEMORY_PHOTOS } from '../../data/journey';
import {
  advanceEndingTimeline,
  applyMilestoneResistance,
  clampProgress,
  computeAtmospherePalette,
  computeMemoryTransform,
  computeStage5DoorProgress,
  getAdjacentMilestoneProgress,
  getDialogueAtProgress,
  getStageAtProgress,
  journeyStore,
  stepInertia,
  type EndingTimelineSnapshot,
} from '../journeyStore';

describe('journeyStore state & physics', () => {
  beforeEach(() => {
    journeyStore.reset();
  });

  it('clamps progress strictly to [0, 1]', () => {
    expect(clampProgress(-0.4)).toBe(0);
    expect(clampProgress(1.7)).toBe(1);
    expect(clampProgress(Number.NaN)).toBe(0);
    expect(clampProgress(0.42)).toBe(0.42);
  });

  it('smoothly interpolates inertia forward and backward without NaN even for huge dt', () => {
    const forward = stepInertia(0.1, 0.5, 0.016);
    expect(forward.next).toBeGreaterThan(0.1);
    expect(forward.next).toBeLessThan(0.5);
    expect(forward.velocity).toBeGreaterThan(0);

    const reverse = stepInertia(0.6, 0.2, 0.016);
    expect(reverse.next).toBeLessThan(0.6);
    expect(reverse.velocity).toBeLessThan(0);

    const hugeDt = stepInertia(0.1, 0.9, 5.0);
    expect(Number.isFinite(hugeDt.next)).toBe(true);
    expect(hugeDt.next).toBeLessThanOrEqual(1);
  });

  it('resolves stage id across all 9 segments', () => {
    expect(getStageAtProgress(0.01)).toBe('station-start');
    expect(getStageAtProgress(0.08)).toBe('meadow');
    expect(getStageAtProgress(0.2)).toBe('mountains');
    expect(getStageAtProgress(0.33)).toBe('storm');
    expect(getStageAtProgress(0.44)).toBe('tunnel');
    expect(getStageAtProgress(0.58)).toBe('flowers');
    expect(getStageAtProgress(0.73)).toBe('birthday');
    expect(getStageAtProgress(0.88)).toBe('special');
    expect(getStageAtProgress(0.98)).toBe('station-end');
  });

  it('returns null dialogue at opening station and active beat inside Part 1 meadow', () => {
    expect(getDialogueAtProgress(0.01)).toBeNull();
    const beat = getDialogueAtProgress(0.05);
    expect(beat).not.toBeNull();
    expect(beat?.stageId).toBe('meadow');
  });

  it('computes atmosphere factors for canyon dust, calm-to-storm ocean, tunnel, flower meadow, and nightfall', () => {
    const canyon = computeAtmospherePalette(0.205);
    expect(canyon.dustFactor).toBeGreaterThan(0.8);

    const calmSea = computeAtmospherePalette(0.285);
    expect(calmSea.oceanFactor).toBeGreaterThan(0.8);
    expect(calmSea.rainFactor).toBe(0);

    const storm = computeAtmospherePalette(0.365);
    expect(storm.oceanFactor).toBeGreaterThan(0.8);
    expect(storm.rainFactor).toBeGreaterThan(0.8);

    const tunnel = computeAtmospherePalette(0.44);
    expect(tunnel.tunnelDarkness).toBeGreaterThan(0.8);
    expect(tunnel.tunnelExitBloom).toBe(0);

    const exitBloom = computeAtmospherePalette(0.49);
    expect(exitBloom.tunnelExitBloom).toBeGreaterThan(0.8);

    const flowers = computeAtmospherePalette(0.58);
    expect(flowers.tunnelDarkness).toBeLessThan(0.1);
    expect(flowers.petalFactor).toBeGreaterThan(0.7);

    const night = computeAtmospherePalette(0.76);
    expect(night.nightFactor).toBeGreaterThan(0.8);
    expect(night.fireflyFactor).toBeGreaterThan(0.6);

    // Sun direction tracks morning (left) -> golden hour (right)
    const morning = computeAtmospherePalette(0.08);
    expect(morning.sunPosition[0]).toBeLessThan(0);
    expect(flowers.sunPosition[0]).toBeGreaterThan(0);

    // Transition mist veil cushions stage boundaries without obscuring midpoints
    for (const boundary of [0.14, 0.27, 0.67]) {
      const veil = computeAtmospherePalette(boundary);
      expect(veil.transitionVeilOpacity).toBeGreaterThan(0.1);
      expect(veil.transitionVeilOpacity).toBeLessThanOrEqual(0.25);
    }
    for (const midpoint of [0.08, 0.35, 0.58]) {
      expect(computeAtmospherePalette(midpoint).transitionVeilOpacity).toBe(0);
    }

    // Golden-hour sunbeam active in Part 3 flower meadow
    expect(computeAtmospherePalette(0.58).sunbeamOpacity).toBeGreaterThan(0.15);
  });

  it('keeps drifting memory cards cleanly above the lowered train on 844x390', () => {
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

  it('opens final station train door only when stopped at final station and closes when dragging back', () => {
    expect(computeStage5DoorProgress(0, 0.8, 0, 0.016)).toBe(0);
    expect(computeStage5DoorProgress(0, 0.985, 0.05, 0.016)).toBe(0);

    const opening = computeStage5DoorProgress(0, 0.985, 0.0002, 0.05);
    expect(opening).toBeGreaterThan(0);

    const closing = computeStage5DoorProgress(0.8, 0.88, -0.02, 0.05);
    expect(closing).toBeLessThan(0.8);
  });

  it('advances EndingTimeline cleanly: decelerating -> stopped pause -> door-opening -> letter-ready', () => {
    let snap: EndingTimelineSnapshot = {
      endingPhase: 'idle',
      endingElapsed: 0,
      doorOpenProgress: 0,
      endingTriggered: false,
      endingDismissed: false,
    };

    // Moving near end enters decelerating
    snap = advanceEndingTimeline(snap, 0.985, 0.01, 0.016);
    expect(snap.endingPhase).toBe('decelerating');
    expect(snap.endingTriggered).toBe(false);

    // Once stopped, waits ~0.55s quiet pause before opening door
    snap = advanceEndingTimeline(snap, 0.985, 0.0002, 0.02);
    expect(snap.endingPhase).toBe('stopped');
    expect(snap.doorOpenProgress).toBe(0);

    for (let i = 0; i < 15; i++) {
      snap = advanceEndingTimeline(snap, 0.985, 0, 0.05);
    }
    expect(snap.endingPhase).toBe('door-opening');

    for (let i = 0; i < 30; i++) {
      snap = advanceEndingTimeline(snap, 0.985, 0, 0.05);
    }
    expect(snap.endingPhase).toBe('letter-ready');
    expect(snap.endingTriggered).toBe(false);
    expect(snap.doorOpenProgress).toBe(1);

    // Dragging back unwinds timeline cleanly
    snap = advanceEndingTimeline(snap, 0.88, -0.02, 0.05);
    expect(snap.endingPhase).toBe('idle');
    expect(snap.endingTriggered).toBe(false);
  });

  it('applies soft resistance near dialogue peaks and steps cleanly to adjacent milestones', () => {
    const firstBeat = DIALOGUE_BEATS[0].at;
    expect(applyMilestoneResistance(firstBeat, 0.01)).toBeCloseTo(0.0075, 5);
    expect(applyMilestoneResistance(0.005, 0.01)).toBeCloseTo(0.01, 5);

    const nextStop = getAdjacentMilestoneProgress(0, 1);
    expect(nextStop).toBeCloseTo(firstBeat, 4);
    expect(getAdjacentMilestoneProgress(nextStop, -1)).toBe(0);
  });
});
