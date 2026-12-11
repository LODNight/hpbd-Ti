import { useCallback, useEffect, useRef, useState } from 'react';
import { AUDIO_CONFIG } from '../data/journey';
import { journeyStore } from './journeyStore';
import { computeAudioMix, computeChugRhythm, type AudioMix } from './audioMix';

export { computeAudioMix, computeChugRhythm, type AudioMix };

function createNoiseBuffer(ctx: AudioContext, seconds = 2, brown = true): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      data[i] = (last + 0.035 * white) / 1.035;
      last = data[i];
    } else {
      data[i] = white * 0.5;
    }
  }
  return buffer;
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
  const musicBusRef = useRef<GainNode | null>(null);
  const ambientBusRef = useRef<GainNode | null>(null);
  const musicGainRef = useRef<GainNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);

  // Layered ambient nodes
  const rainGainRef = useRef<GainNode | null>(null);
  const windGainRef = useRef<GainNode | null>(null);
  const windFilterRef = useRef<BiquadFilterNode | null>(null);
  const oceanGainRef = useRef<GainNode | null>(null);
  const oceanLfoRef = useRef<OscillatorNode | null>(null);
  const tunnelGainRef = useRef<GainNode | null>(null);
  const cricketGainRef = useRef<GainNode | null>(null);

  const timersRef = useRef<number[]>([]);
  const startedRef = useRef(false);
  const unmountedRef = useRef(false);
  const cardChimePlayedRef = useRef(false);
  const chugAccumulatorRef = useRef(0);

  /**
   * Tiếng "xình xịch" bánh tàu dịu nhẹ khi người dùng kéo tay.
   */
  const playChugTick = useCallback(
    (ctx: AudioContext, dest: AudioNode, gainVal: number, isAccent: boolean) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isAccent ? 98 : 76, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(
        Math.max(0.0002, gainVal * (isAccent ? 0.55 : 0.35)),
        now + 0.012
      );
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.12);
    },
    []
  );

  /**
   * Tiếng chim hót rất nhẹ ở đồng cỏ & thảo nguyên hoa.
   */
  const playSoftBirdChirp = useCallback((ctx: AudioContext, dest: AudioNode, gainVal: number) => {
    if (gainVal < 0.05) return;
    const now = ctx.currentTime;
    const base = 1850 + Math.random() * 650;
    for (let k = 0; k < 2; k++) {
      const start = now + k * 0.14;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, start);
      osc.frequency.exponentialRampToValueAtTime(base * (1.28 + Math.random() * 0.12), start + 0.06);
      osc.frequency.exponentialRampToValueAtTime(base * 0.94, start + 0.11);

      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(gainVal * 0.045, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);

      osc.connect(g);
      g.connect(dest);
      osc.start(start);
      osc.stop(start + 0.13);
    }
  }, []);

  /**
   * Tiếng sấm rền xa trầm ấm trong Chặng 3 (không giật mình).
   */
  const playDistantThunder = useCallback(
    (ctx: AudioContext, dest: AudioNode, noiseBuf: AudioBuffer) => {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(110, now);
      lp.frequency.exponentialRampToValueAtTime(48, now + 2.4);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.11, now + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

      src.connect(lp);
      lp.connect(g);
      g.connect(dest);
      src.start(now);
      src.stop(now + 2.7);
    },
    []
  );

  /**
   * Hợp âm chuông pha lê dịu nhẹ khi cửa toa tàu mở & tờ thiệp bay ra ở Chặng 5.
   */
  const playCardRevealChime = useCallback((ctx: AudioContext, dest: AudioNode) => {
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 987.77]; // Cmaj7
    chord.forEach((freq, i) => {
      const t0 = now + i * 0.11;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.075, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4);
      osc.connect(g);
      g.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 2.5);
    });
  }, []);

  /**
   * Giai điệu hộp nhạc + đệm pad ấm áp (tự phát khi chưa có `public/audio/bgm.mp3`).
   */
  const startWarmStorybookSynth = useCallback((ctx: AudioContext, dest: AudioNode) => {
    // Progression: Cmaj7 -> Am7 -> Fmaj7 -> G6 (nhẹ nhàng, ấm áp kiểu Ghibli)
    const chords: number[][] = [
      [130.81, 196.0, 246.94, 329.63],
      [110.0, 164.81, 220.0, 261.63],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ];
    const melody = [
      523.25, 659.25, 587.33, 493.88,
      440.0, 523.25, 493.88, 392.0,
      349.23, 440.0, 523.25, 587.33,
      493.88, 392.0, 440.0, 523.25,
    ];
    let step = 0;

    const playBeat = () => {
      if (unmountedRef.current || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const mix = computeAudioMix(journeyStore.progress);

      // Soft warm pad chord every 4 steps
      if (step % 4 === 0) {
        const chord = chords[Math.floor(step / 4) % chords.length];
        for (const freq of chord) {
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          env.gain.setValueAtTime(0.0001, now);
          env.gain.linearRampToValueAtTime(0.022, now + 0.9);
          env.gain.exponentialRampToValueAtTime(0.0001, now + 4.1);
          osc.connect(env);
          env.connect(dest);
          osc.start(now);
          osc.stop(now + 4.2);
        }
      }

      // Delicate music-box melody note (density thins gracefully inside tunnel/storm/night)
      if (mix.melodyDensity > 0.25 && (step % 2 === 0 || mix.melodyDensity > 0.6)) {
        const noteFreq = melody[step % melody.length];
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        overtone.type = 'sine';
        osc.frequency.setValueAtTime(noteFreq, now);
        overtone.frequency.setValueAtTime(noteFreq * 2, now);

        const overtoneGain = ctx.createGain();
        overtoneGain.gain.value = 0.14;

        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.065 * (0.4 + mix.melodyDensity * 0.6), now + 0.035);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);

        osc.connect(env);
        overtone.connect(overtoneGain);
        overtoneGain.connect(env);
        env.connect(dest);

        osc.start(now);
        overtone.start(now);
        osc.stop(now + 1.9);
        overtone.stop(now + 1.9);
      }

      step += 1;
    };

    playBeat();
    const id = window.setInterval(playBeat, 980);
    timersRef.current.push(id);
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
        ? window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        : undefined;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      ctxRef.current = ctx;
      startedRef.current = true;

      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }

      const master = ctx.createGain();
      master.gain.value = isMutedRef.current ? 0 : 1;
      master.connect(ctx.destination);
      masterGainRef.current = master;

      const musicBus = ctx.createGain();
      musicBus.gain.value = 1;
      musicBus.connect(master);
      musicBusRef.current = musicBus;

      const ambientBus = ctx.createGain();
      ambientBus.gain.value = 1;
      ambientBus.connect(master);
      ambientBusRef.current = ambientBus;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 14000;
      filter.connect(musicBus);
      filterRef.current = filter;

      const musicGain = ctx.createGain();
      musicGain.gain.value = 0.56;
      musicGain.connect(filter);
      musicGainRef.current = musicGain;

      const brownBuf = createNoiseBuffer(ctx, 2.5, true);
      const whiteBuf = createNoiseBuffer(ctx, 2.0, false);

      // === Layer: Rain (Stage 3) ===
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = whiteBuf;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 720;
      rainFilter.Q.value = 0.45;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainGainRef.current = rainGain;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(ambientBus);
      rainSrc.start();

      // === Layer: Wind (Meadow breeze / Canyon gust / Ocean gale) ===
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = brownBuf;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 260;
      windFilter.Q.value = 0.9;
      windFilterRef.current = windFilter;
      const windGain = ctx.createGain();
      windGain.gain.value = 0;
      windGainRef.current = windGain;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ambientBus);
      windSrc.start();

      // === Layer: Ocean Swell Waves (Stage 3, modulated by slow LFO) ===
      const oceanSrc = ctx.createBufferSource();
      oceanSrc.buffer = brownBuf;
      oceanSrc.loop = true;
      const oceanFilter = ctx.createBiquadFilter();
      oceanFilter.type = 'lowpass';
      oceanFilter.frequency.value = 320;
      const oceanModGain = ctx.createGain();
      oceanModGain.gain.value = 0.55;
      const oceanLfo = ctx.createOscillator();
      oceanLfo.frequency.value = 0.12;
      const oceanLfoDepth = ctx.createGain();
      oceanLfoDepth.gain.value = 0.4;
      oceanLfo.connect(oceanLfoDepth);
      oceanLfoDepth.connect(oceanModGain.gain);
      oceanLfo.start();
      oceanLfoRef.current = oceanLfo;

      const oceanGain = ctx.createGain();
      oceanGain.gain.value = 0;
      oceanGainRef.current = oceanGain;
      oceanSrc.connect(oceanFilter);
      oceanFilter.connect(oceanModGain);
      oceanModGain.connect(oceanGain);
      oceanGain.connect(ambientBus);
      oceanSrc.start();

      // === Layer: Tunnel Resonant Hum (Stage 4a) ===
      const tunnelSrc = ctx.createBufferSource();
      tunnelSrc.buffer = brownBuf;
      tunnelSrc.loop = true;
      const tunnelFilter = ctx.createBiquadFilter();
      tunnelFilter.type = 'bandpass';
      tunnelFilter.frequency.value = 115;
      tunnelFilter.Q.value = 3.2;
      const tunnelGain = ctx.createGain();
      tunnelGain.gain.value = 0;
      tunnelGainRef.current = tunnelGain;
      tunnelSrc.connect(tunnelFilter);
      tunnelFilter.connect(tunnelGain);
      tunnelGain.connect(ambientBus);
      tunnelSrc.start();

      // === Layer: Night Station Crickets (Stage 5) ===
      const cricketOsc = ctx.createOscillator();
      cricketOsc.type = 'sine';
      cricketOsc.frequency.value = 4150;
      const cricketPulse = ctx.createOscillator();
      cricketPulse.frequency.value = 7.5;
      const cricketPulseDepth = ctx.createGain();
      cricketPulseDepth.gain.value = 0.5;
      const cricketAmp = ctx.createGain();
      cricketAmp.gain.value = 0.5;
      cricketPulse.connect(cricketPulseDepth);
      cricketPulseDepth.connect(cricketAmp.gain);

      const cricketGain = ctx.createGain();
      cricketGain.gain.value = 0;
      cricketGainRef.current = cricketGain;
      cricketOsc.connect(cricketAmp);
      cricketAmp.connect(cricketGain);
      cricketGain.connect(ambientBus);
      cricketOsc.start();
      cricketPulse.start();

      // === Periodic Organic Accents: Birds (Stages 1 & 4b) + Distant Thunder (Stage 3) ===
      const birdTimer = window.setInterval(() => {
        if (unmountedRef.current || ctx.state !== 'running') return;
        const mix = computeAudioMix(journeyStore.progress);
        if (mix.birdGain > 0.08 && Math.random() < 0.65) {
          playSoftBirdChirp(ctx, ambientBus, mix.birdGain);
        }
      }, 2800);
      timersRef.current.push(birdTimer);

      const thunderTimer = window.setInterval(() => {
        if (unmountedRef.current || ctx.state !== 'running') return;
        const mix = computeAudioMix(journeyStore.progress);
        if (mix.thunderEnabled && Math.random() < 0.55) {
          playDistantThunder(ctx, ambientBus, brownBuf);
        }
      }, 4600);
      timersRef.current.push(thunderTimer);

      // Try loading user's custom BGM MP3; fall back cleanly to warm storybook synth if absent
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
          startWarmStorybookSynth(ctx, musicGain);
        });
    } catch {
      // Never crash if browser blocks or lacks Web Audio support
    }
  }, [playDistantThunder, playSoftBirdChirp, startWarmStorybookSynth]);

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

  // Continuously adapt all 7 audio layers + train wheel rhythm + Stage 5 card chime to journey state
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let chugBeatIdx = 0;

    const syncAudio = (nowMs: number) => {
      const dt = Math.min((nowMs - lastTime) / 1000, 0.05);
      lastTime = nowMs;

      const ctx = ctxRef.current;
      if (ctx && ctx.state === 'running') {
        const p = journeyStore.progress;
        const mix = computeAudioMix(p);
        const now = ctx.currentTime;

        musicGainRef.current?.gain.setTargetAtTime(mix.musicGain, now, 0.18);
        filterRef.current?.frequency.setTargetAtTime(mix.lowPassHz, now, 0.22);
        rainGainRef.current?.gain.setTargetAtTime(mix.rainGain, now, 0.18);
        windGainRef.current?.gain.setTargetAtTime(mix.windGain, now, 0.22);
        windFilterRef.current?.frequency.setTargetAtTime(mix.windToneHz, now, 0.25);
        oceanGainRef.current?.gain.setTargetAtTime(mix.oceanGain, now, 0.22);
        oceanLfoRef.current?.frequency.setTargetAtTime(mix.oceanSwellHz, now, 0.3);
        tunnelGainRef.current?.gain.setTargetAtTime(mix.tunnelGain, now, 0.2);
        cricketGainRef.current?.gain.setTargetAtTime(mix.cricketGain * 0.028, now, 0.35);

        // Velocity-driven gentle railway "chug-chug" rhythm (silenced once train settles at Stage 5)
        const trainSettled =
          journeyStore.endingPhase !== 'idle' && journeyStore.endingPhase !== 'decelerating';
        const chug = trainSettled
          ? { beatsPerSecond: 0, gain: 0 }
          : computeChugRhythm(journeyStore.velocity);
        if (chug.beatsPerSecond > 0 && ambientBusRef.current) {
          chugAccumulatorRef.current += dt * chug.beatsPerSecond;
          if (chugAccumulatorRef.current >= 1) {
            chugAccumulatorRef.current -= 1;
            chugBeatIdx = (chugBeatIdx + 1) % 4;
            playChugTick(ctx, ambientBusRef.current, chug.gain, chugBeatIdx === 0);
          }
        }

        // Soften ambient bus slightly during Ending Timeline so the wish moment feels calm
        if (ambientBusRef.current) {
          ambientBusRef.current.gain.setTargetAtTime(trainSettled ? 0.45 : 1, now, 0.35);
        }

        // Play warm crystal chime once when the Stage 5 birthday card flies out
        if (journeyStore.endingTriggered && !cardChimePlayedRef.current && musicBusRef.current) {
          cardChimePlayedRef.current = true;
          playCardRevealChime(ctx, musicBusRef.current);
        } else if (
          (!journeyStore.endingTriggered && p < 0.85) ||
          journeyStore.endingPhase === 'idle'
        ) {
          cardChimePlayedRef.current = false;
        }
      }

      rafId = requestAnimationFrame(syncAudio);
    };

    const handleVisibilityChange = () => {
      const ctx = ctxRef.current;
      if (document.hidden) {
        journeyStore.isPaused = true;
        if (ctx && ctx.state === 'running' && typeof ctx.suspend === 'function') {
          void ctx.suspend().catch(() => {});
        }
      } else {
        journeyStore.isPaused =
          journeyStore.isPhotoOpen || journeyStore.endingTriggered || journeyStore.birthdayCardOpen;
        if (ctx && ctx.state === 'suspended' && !isMutedRef.current) {
          void ctx.resume().catch(() => {});
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    rafId = requestAnimationFrame(syncAudio);
    return () => {
      unmountedRef.current = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      cancelAnimationFrame(rafId);
      for (const id of timersRef.current) {
        clearInterval(id);
      }
      timersRef.current = [];
      if (ctxRef.current) {
        void ctxRef.current.close().catch(() => {});
      }
    };
  }, [playCardRevealChime, playChugTick]);

  return { isMuted, toggleMute, unlockAudio };
}
