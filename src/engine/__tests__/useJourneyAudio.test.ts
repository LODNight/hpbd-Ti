import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { computeAudioMix, useJourneyAudio } from '../useJourneyAudio';

describe('useJourneyAudio and adaptive mix', () => {
  it('computes clean meadow mix, Stage 3 rain crossfade, and softer warmer Stage 5 conclusion', () => {
    const meadow = computeAudioMix(0.2);
    expect(meadow.rainGain).toBe(0);
    expect(meadow.musicGain).toBeGreaterThanOrEqual(0.5);
    expect(meadow.lowPassHz).toBeGreaterThanOrEqual(12000);

    const storm = computeAudioMix(0.55);
    expect(storm.rainGain).toBeGreaterThan(0.25);

    const finale = computeAudioMix(0.96);
    expect(finale.musicGain).toBeLessThan(0.35);
    expect(finale.lowPassHz).toBeLessThanOrEqual(2400);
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
