import { useCallback, useEffect, useRef, useState } from 'react';
import { AUDIO_CONFIG } from '../data/journey';
import { computeAtmospherePalette, journeyStore } from './journeyStore';

export interface AudioMix {
  musicGain: number;
  lowPassHz: number;
  rainGain: number;
}

export function computeAudioMix(progress: number): AudioMix {
  const atmo = computeAtmospherePalette(progress);
  const rainGain = atmo.rainFactor * 0.34;
  // Soften volume and warm up the low-pass filter at Stage 5 night station
  const musicGain = 0.56 - atmo.nightFactor * 0.3;
  const lowPassHz = 14000 - atmo.nightFactor * 12400;
  return {
    musicGain: Math.max(0.18, musicGain),
    lowPassHz: Math.max(1400, lowPassHz),
    rainGain,
  };
}

export function useJourneyAudio(): {
  isMuted: boolean;
  toggleMute: () => void;
  unlockAudio: () => void;
} {
  const [isMuted, setIsMuted] = useState(false);
  const isMutedRef = useRef(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const musicGainRef = useRef<GainNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const rainGainRef = useRef<GainNode | null>(null);
  const synthTimerRef = useRef<number | null>(null);
  const startedRef = useRef(false);
  const unmountedRef = useRef(false);

  const startGentleSynthFallback = useCallback((ctx: AudioContext, dest: AudioNode) => {
    // Gentle Cmaj7 / Am7 / Fmaj7 / G6 music-box arpeggio (pentatonic-warm)
    const notes = [261.63, 329.63, 392.0, 493.88, 329.63, 392.0, 440.0, 523.25];
    let step = 0;

    const playNote = () => {
      if (ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[step % notes.length], now);
      step += 1;

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.08, now + 0.08);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

      osc.connect(env);
      env.connect(dest);
      osc.start(now);
      osc.stop(now + 1.9);
    };

    playNote();
    synthTimerRef.current = window.setInterval(playNote, 1150);
  }, []);

  const unlockAudio = useCallback(() => {
    if (startedRef.current) {
      if (ctxRef.current?.state === 'suspended') {
        void ctxRef.current.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx =
      typeof window !== 'undefined'
        ? window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        : undefined;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      ctxRef.current = ctx;
      startedRef.current = true;

      const master = ctx.createGain();
      master.gain.value = isMutedRef.current ? 0 : 1;
      master.connect(ctx.destination);
      masterGainRef.current = master;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 14000;
      filter.connect(master);
      filterRef.current = filter;

      const musicGain = ctx.createGain();
      musicGain.gain.value = 0.56;
      musicGain.connect(filter);
      musicGainRef.current = musicGain;

      // Synthesized soft rain noise for Stage 3
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
      }
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;

      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 950;
      rainFilter.Q.value = 0.6;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainGainRef.current = rainGain;

      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(master);
      rainSrc.start();

      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }

      // Try loading user's custom BGM MP3; fall back cleanly to gentle synth if absent
      fetch(AUDIO_CONFIG.bgmSrc)
        .then((res) => {
          const ct = res.headers.get('content-type') || '';
          if (!res.ok || !ct.startsWith('audio/')) throw new Error('No custom BGM');
          return res.arrayBuffer();
        })
        .then((buf) => ctx.decodeAudioData(buf))
        .then((decoded) => {
          if (unmountedRef.current || ctx.state === 'closed') return;
          const bgmSource = ctx.createBufferSource();
          bgmSource.buffer = decoded;
          bgmSource.loop = true;
          bgmSource.connect(musicGain);
          bgmSource.start();
        })
        .catch(() => {
          if (unmountedRef.current || ctx.state === 'closed') return;
          startGentleSynthFallback(ctx, musicGain);
        });
    } catch {
      // Never crash if browser blocks or lacks Web Audio support
    }
  }, [startGentleSynthFallback]);

  const toggleMute = useCallback(() => {
    if (ctxRef.current?.state === 'suspended') {
      void ctxRef.current.resume().catch(() => {});
    }
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      if (masterGainRef.current && ctxRef.current) {
        masterGainRef.current.gain.setTargetAtTime(next ? 0 : 1, ctxRef.current.currentTime, 0.08);
      }
      return next;
    });
  }, []);

  // Continuously adapt music warmth and Stage 3 rain gain to journey progress
  useEffect(() => {
    let rafId = 0;
    const syncAudio = () => {
      const ctx = ctxRef.current;
      if (ctx && ctx.state === 'running') {
        const mix = computeAudioMix(journeyStore.progress);
        const now = ctx.currentTime;
        musicGainRef.current?.gain.setTargetAtTime(mix.musicGain, now, 0.15);
        filterRef.current?.frequency.setTargetAtTime(mix.lowPassHz, now, 0.2);
        rainGainRef.current?.gain.setTargetAtTime(mix.rainGain, now, 0.15);
      }
      rafId = requestAnimationFrame(syncAudio);
    };
    rafId = requestAnimationFrame(syncAudio);
    return () => {
      unmountedRef.current = true;
      cancelAnimationFrame(rafId);
      if (synthTimerRef.current !== null) {
        clearInterval(synthTimerRef.current);
      }
      if (ctxRef.current) {
        void ctxRef.current.close().catch(() => {});
      }
    };
  }, []);

  return { isMuted, toggleMute, unlockAudio };
}
