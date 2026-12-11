import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { computeAudioMix, computeChugRhythm, useJourneyAudio } from '../useJourneyAudio';

describe('useJourneyAudio and multi-layer adaptive mix', () => {
  it('computes distinct smooth soundscapes across meadow, canyon, calm-to-storm sea, tunnel, flower meadow, and night station', () => {
    const meadow = computeAudioMix(0.12);
    expect(meadow.birdGain).toBeGreaterThan(0.4);
    expect(meadow.rainGain).toBe(0);
    expect(meadow.musicGain).toBeGreaterThanOrEqual(0.5);
    expect(meadow.lowPassHz).toBeGreaterThanOrEqual(12000);

    const canyon = computeAudioMix(0.31);
    expect(canyon.windGain).toBeGreaterThan(0.3);
    expect(canyon.windToneHz).toBeGreaterThan(700);

    const calmSea = computeAudioMix(0.425);
    expect(calmSea.oceanGain).toBeGreaterThan(0.2);
    expect(calmSea.rainGain).toBe(0);
    expect(calmSea.thunderEnabled).toBe(false);

    const storm = computeAudioMix(0.54);
    expect(storm.oceanGain).toBeGreaterThan(calmSea.oceanGain);
    expect(storm.rainGain).toBeGreaterThan(0.25);
    expect(storm.thunderEnabled).toBe(true);

    const tunnel = computeAudioMix(0.635);
    expect(tunnel.tunnelGain).toBeGreaterThan(0.3);
    expect(tunnel.lowPassHz).toBeLessThan(7000);

    const flowers = computeAudioMix(0.78);
    expect(flowers.birdGain).toBeGreaterThan(0.3);
    expect(flowers.tunnelGain).toBe(0);

    const finale = computeAudioMix(0.96);
    expect(finale.musicGain).toBeLessThan(0.35);
    expect(finale.lowPassHz).toBeLessThanOrEqual(2400);
    expect(finale.cricketGain).toBeGreaterThan(0.15);
  });

  it('computes velocity-driven railway chug rhythm and stays silent when stopped', () => {
    expect(computeChugRhythm(0)).toEqual({ beatsPerSecond: 0, gain: 0 });
    const slow = computeChugRhythm(0.005);
    const fast = computeChugRhythm(0.02);
    expect(slow.beatsPerSecond).toBeGreaterThan(0);
    expect(fast.beatsPerSecond).toBeGreaterThan(slow.beatsPerSecond);
    expect(fast.gain).toBeGreaterThan(slow.gain);
  });

  it('unlocks gracefully without throwing when AudioContext is missing (Review Focus #4)', () => {
    const { result } = renderHook(() => useJourneyAudio());
    expect(() => {
      act(() => {
        result.current.unlockAudio();
        result.current.toggleMute();
      });
    }).not.toThrow();
    expect(result.current.isMuted).toBe(true);
  });
});
