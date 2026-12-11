import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { computeAudioMix, computeChugRhythm, useJourneyAudio } from '../useJourneyAudio';

describe('useJourneyAudio and multi-layer adaptive mix', () => {
  it('computes calm intro mix before departure and distinct soundscapes across all 6 chapters', () => {
    const ticketIntro = computeAudioMix(0, 'traveling', null, false, 'ticket');
    expect(ticketIntro.musicGain).toBeGreaterThan(0.25);
    expect(ticketIntro.musicGain).toBeLessThan(0.45);
    expect(ticketIntro.isStationIdle).toBe(true);
    expect(ticketIntro.stationAmbienceGain).toBeGreaterThan(0.1);
    expect(ticketIntro.birdGain).toBeGreaterThan(0.2);

    const meadow = computeAudioMix(0.065);
    expect(meadow.birdGain).toBeGreaterThan(0.4);
    expect(meadow.rainGain).toBe(0);
    expect(meadow.musicGain).toBeGreaterThanOrEqual(0.5);
    expect(meadow.lowPassHz).toBeGreaterThanOrEqual(12000);

    const canyon = computeAudioMix(0.19);
    expect(canyon.windGain).toBeGreaterThan(0.1);
    expect(canyon.windGain).toBeLessThanOrEqual(0.2);
    expect(canyon.windToneHz).toBeGreaterThanOrEqual(400);
    expect(canyon.windToneHz).toBeLessThanOrEqual(550);

    const calmSea = computeAudioMix(0.265);
    expect(calmSea.oceanGain).toBeGreaterThan(0.1);
    expect(calmSea.oceanGain).toBeLessThanOrEqual(0.2);
    expect(calmSea.rainGain).toBe(0);
    expect(calmSea.thunderEnabled).toBe(false);

    const storm = computeAudioMix(0.34);
    expect(storm.oceanGain).toBeGreaterThan(calmSea.oceanGain);
    expect(storm.oceanGain).toBeLessThanOrEqual(0.35);
    expect(storm.rainGain).toBeGreaterThan(0.1);
    expect(storm.rainGain).toBeLessThanOrEqual(0.18);
    expect(storm.thunderEnabled).toBe(true);

    const tunnel = computeAudioMix(0.395);
    expect(tunnel.tunnelGain).toBeGreaterThan(0.3);
    expect(tunnel.lowPassHz).toBeLessThan(7000);
    expect(tunnel.chapterMusicProfile).toBe('hardship');

    // Chapter 03 sequence: Luminous Crystal Cave -> Short Outdoor Meadow -> GA NIỀM VUI CỦA EM
    const crystalCave = computeAudioMix(0.51);
    expect(crystalCave.crystalCaveGain).toBeGreaterThan(0.2);
    expect(crystalCave.chapterMusicProfile).toBe('crystal-cave');
    expect(crystalCave.birdGain).toBeLessThan(0.1);
    expect(crystalCave.stationAmbienceGain).toBe(0);

    const outdoorFlowers = computeAudioMix(0.615);
    expect(outdoorFlowers.crystalCaveGain).toBe(0);
    expect(outdoorFlowers.birdGain).toBeGreaterThan(0.3);
    expect(outdoorFlowers.tunnelGain).toBe(0);
    expect(outdoorFlowers.chapterMusicProfile).toBe('happiness');
    expect(outdoorFlowers.stationAmbienceGain).toBe(0);

    const stationIdle = computeAudioMix(0.665, 'idle', 'station-happiness', false);
    expect(stationIdle.isStationIdle).toBe(true);
    expect(stationIdle.stationAmbienceGain).toBeGreaterThan(0.2);
    expect(stationIdle.musicGain).toBeLessThan(outdoorFlowers.musicGain);

    const birthdayNight = computeAudioMix(0.75);
    expect(birthdayNight.musicGain).toBeLessThan(0.4);
    expect(birthdayNight.cricketGain).toBeGreaterThan(0.15);
    expect(birthdayNight.chapterMusicProfile).toBe('birthday');

    const finalQuiet = computeAudioMix(0.99, 'traveling', null, true);
    expect(finalQuiet.musicGain).toBeLessThan(0.12);
    expect(finalQuiet.lowPassHz).toBeLessThanOrEqual(1500);
    expect(finalQuiet.chapterMusicProfile).toBe('final-letter');
  });

  it('computes velocity-driven railway chug rhythm and stays silent when stopped', () => {
    expect(computeChugRhythm(0)).toEqual({ beatsPerSecond: 0, gain: 0 });
    const slow = computeChugRhythm(0.005);
    const fast = computeChugRhythm(0.02);
    expect(slow.beatsPerSecond).toBeGreaterThan(0);
    expect(fast.beatsPerSecond).toBeGreaterThan(slow.beatsPerSecond);
    expect(fast.gain).toBeGreaterThan(slow.gain);
  });

  it('unlocks gracefully without throwing when AudioContext is missing and updates volume cleanly', () => {
    const { result } = renderHook(() => useJourneyAudio());
    expect(() => {
      act(() => {
        result.current.unlockAudio();
        result.current.setVolume(0.5);
        result.current.toggleMute();
      });
    }).not.toThrow();
    expect(result.current.volume).toBe(0.5);
    expect(result.current.isMuted).toBe(true);
  });

  it('suspends AudioContext on document visibility hidden and resumes on return (T12)', () => {
    const suspendSpy = vi.fn().mockResolvedValue(undefined);
    const resumeSpy = vi.fn().mockResolvedValue(undefined);
    let mockState: AudioContextState = 'running';
    const noopNode = () => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
      gain: { value: 1, setValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      frequency: { value: 440, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      Q: { value: 1 },
      type: 'lowpass',
      start: vi.fn(),
      stop: vi.fn(),
    });
    class MockAudioContext {
      sampleRate = 44100;
      currentTime = 0;
      destination = {};
      get state() { return mockState; }
      createGain = noopNode;
      createBiquadFilter = noopNode;
      createOscillator = noopNode;
      createBuffer = () => ({ getChannelData: () => new Float32Array(1000) });
      createBufferSource = () => ({ ...noopNode(), buffer: null, loop: false });
      decodeAudioData = vi.fn().mockRejectedValue(new Error('skip'));
      suspend = () => { mockState = 'suspended'; return suspendSpy(); };
      resume = () => { mockState = 'running'; return resumeSpy(); };
      close = vi.fn().mockResolvedValue(undefined);
    }

    const orig = window.AudioContext;
    window.AudioContext = MockAudioContext as unknown as typeof AudioContext;
    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('offline'));

    try {
      const { result } = renderHook(() => useJourneyAudio());
      act(() => {
        result.current.unlockAudio();
      });

      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(suspendSpy).toHaveBeenCalledTimes(1);

      Object.defineProperty(document, 'hidden', { configurable: true, value: false });
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(resumeSpy).toHaveBeenCalledTimes(1);
    } finally {
      window.AudioContext = orig;
      globalThis.fetch = origFetch;
      Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    }
  });
});
