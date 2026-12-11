import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AUDIO_CONFIG,
  CHAPTER_STATIONS,
  type ChapterMusicProfile,
  type StationCueStyle,
} from '../data/journey';
import { journeyStore } from './journeyStore';
import { computeAudioMix, computeChugRhythm, type AudioMix } from './audioMix';

export { computeAudioMix, computeChugRhythm, type AudioMix };

const PROFILE_CHORDS: Record<ChapterMusicProfile, number[][]> = {
  meadow: [
    [130.81, 196.0, 246.94, 329.63], // Cmaj7
    [110.0, 164.81, 220.0, 261.63], // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 329.63], // G6
  ],
  hardship: [
    [110.0, 164.81, 220.0, 246.94], // Am9
    [174.61, 207.65, 261.63, 329.63], // Fmaj7 low feel
    [146.83, 174.61, 220.0, 329.63], // Dm9
    [164.81, 220.0, 246.94, 329.63], // Em/Esus
  ],
  'crystal-cave': [
    [146.83, 220.0, 277.18, 329.63], // Dmaj9 shimmer
    [123.47, 185.0, 220.0, 293.66], // Bm9 gentle crystal
    [196.0, 246.94, 293.66, 369.99], // Gmaj7 airy
    [110.0, 164.81, 220.0, 246.94], // Asus2 warm suspend
  ],
  happiness: [
    [196.0, 246.94, 293.66, 369.99], // Gmaj7
    [164.81, 196.0, 246.94, 293.66], // Em7
    [130.81, 164.81, 196.0, 246.94], // Cmaj7
    [146.83, 220.0, 246.94, 293.66], // D6
  ],
  birthday: [
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [146.83, 174.61, 220.0, 261.63], // Dm7
    [116.54, 174.61, 220.0, 293.66], // Bbmaj7
    [130.81, 164.81, 196.0, 220.0], // C6
  ],
  special: [
    [155.56, 196.0, 233.08, 293.66], // Ebmaj7
    [130.81, 155.56, 196.0, 293.66], // Cm9
    [207.65, 261.63, 311.13, 392.0], // Abmaj7
    [233.08, 293.66, 349.23, 392.0], // Bb6
  ],
  'final-letter': [
    [155.56, 233.08, 293.66], // Sparse Ebmaj7
    [130.81, 196.0, 233.08], // Sparse Cm7
  ],
};

const PROFILE_MELODIES: Record<ChapterMusicProfile, number[]> = {
  meadow: [523.25, 659.25, 587.33, 493.88, 440.0, 523.25, 493.88, 392.0],
  hardship: [329.63, 392.0, 440.0, 392.0, 349.23, 329.63, 293.66, 329.63],
  'crystal-cave': [587.33, 659.25, 739.99, 880.0, 739.99, 659.25, 587.33, 493.88],
  happiness: [587.33, 739.99, 783.99, 659.25, 587.33, 659.25, 783.99, 880.0],
  birthday: [523.25, 587.33, 698.46, 659.25, 587.33, 523.25, 440.0, 587.33],
  special: [466.16, 587.33, 622.25, 523.25, 466.16, 392.0, 466.16, 587.33],
  'final-letter': [466.16, 392.0, 466.16, 349.23],
};

const CUE_FREQS: Record<StationCueStyle, [number, number]> = {
  soft: [523.25, 659.25],
  deep: [392.0, 493.88],
  bright: [587.33, 783.99],
  warm: [523.25, 783.99],
  intimate: [466.16, 587.33],
};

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
  volume: number;
  toggleMute: () => void;
  setVolume: (volume: number) => void;
  unlockAudio: () => void;
} {
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(journeyStore.masterVolume);
  const isMutedRef = useRef(false);
  const volumeRef = useRef(journeyStore.masterVolume);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const musicBusRef = useRef<GainNode | null>(null);
  const ambientBusRef = useRef<GainNode | null>(null);
  const musicGainRef = useRef<GainNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);

  // Layered ambient nodes (single persistent chain per layer)
  const rainGainRef = useRef<GainNode | null>(null);
  const windGainRef = useRef<GainNode | null>(null);
  const windFilterRef = useRef<BiquadFilterNode | null>(null);
  const oceanGainRef = useRef<GainNode | null>(null);
  const oceanLfoRef = useRef<OscillatorNode | null>(null);
  const tunnelGainRef = useRef<GainNode | null>(null);
  const crystalCaveGainRef = useRef<GainNode | null>(null);
  const cricketGainRef = useRef<GainNode | null>(null);
  const stationAmbienceGainRef = useRef<GainNode | null>(null);
  const brownBufRef = useRef<AudioBuffer | null>(null);

  const timersRef = useRef<number[]>([]);
  const startedRef = useRef(false);
  const unmountedRef = useRef(false);
  const cardChimePlayedRef = useRef(false);
  const lastPlayedCueSeqRef = useRef(0);
  const lastPlayedIntroTicketSeqRef = useRef(0);
  const lastPlayedIntroDepartSeqRef = useRef(0);
  const lastPlayedPhotoSeqRef = useRef(0);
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
   * Tiếng phanh hơi dịu êm phát đúng 1 lần khi tàu tiến vào bến ga.
   */
  const playTrainBrake = useCallback(
    (ctx: AudioContext, dest: AudioNode, noiseBuf: AudioBuffer) => {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(520, now);
      bp.frequency.exponentialRampToValueAtTime(210, now + 0.85);
      bp.Q.value = 1.4;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start(now);
      src.stop(now + 0.95);
    },
    []
  );

  /**
   * Tiếng chuông nhỏ dịu êm báo tàu tới bến ga.
   */
  const playStationArrivalBell = useCallback(
    (ctx: AudioContext, dest: AudioNode, cueStyle: StationCueStyle, delaySec = 0.28) => {
      const pair = CUE_FREQS[cueStyle];
      pair.forEach((freq, i) => {
        const t0 = ctx.currentTime + delaySec + i * 0.22;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.042, t0 + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.45);
        osc.connect(g);
        g.connect(dest);
        osc.start(t0);
        osc.stop(t0 + 1.5);
      });
    },
    []
  );

  /**
   * Tín hiệu cửa đóng & tiếng còi hơi ấm khi tàu chuẩn bị rời ga sang chặng tiếp theo.
   */
  const playDepartureCue = useCallback(
    (
      ctx: AudioContext,
      ambientDest: AudioNode,
      musicDest: AudioNode,
      cueStyle: StationCueStyle,
      isFinalTransition: boolean
    ) => {
      const now = ctx.currentTime;
      // Soft carriage door latch
      const latchOsc = ctx.createOscillator();
      const latchGain = ctx.createGain();
      latchOsc.type = 'triangle';
      latchOsc.frequency.setValueAtTime(92, now);
      latchOsc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      latchGain.gain.setValueAtTime(0.0001, now);
      latchGain.gain.exponentialRampToValueAtTime(0.055, now + 0.015);
      latchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      latchOsc.connect(latchGain);
      latchGain.connect(ambientDest);
      latchOsc.start(now);
      latchOsc.stop(now + 0.18);

      // Keep final transition into quiet handwritten letter corner silent of loud whistle
      if (isFinalTransition) return;

      const base = CUE_FREQS[cueStyle][0] * 0.75;
      const t0 = now + 0.18;
      [base, base * 1.498].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.032 : 0.016, t0 + 0.14);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.95);
        osc.connect(g);
        g.connect(musicDest);
        osc.start(t0);
        osc.stop(t0 + 1.0);
      });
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
      osc.frequency.exponentialRampToValueAtTime(
        base * (1.28 + Math.random() * 0.12),
        start + 0.06
      );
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
   * Tiếng sấm rền xa trầm ấm trong Chặng 2B (không giật mình).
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
   * Tiếng lấp lánh nhẹ như chiếc vé vừa hiện ra khi Ti chạm vào đoàn tàu.
   */
  const playTicketRevealNote = useCallback((ctx: AudioContext, dest: AudioNode) => {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25];
    notes.forEach((freq, i) => {
      const t0 = now + i * 0.12;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.036, t0 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.35);
      osc.connect(g);
      g.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 1.4);
    });
  }, []);

  /**
   * Tiếng chạm giấy cực nhẹ khi mở ảnh kỷ niệm.
   */
  const playPhotoOpenCue = useCallback(
    (ctx: AudioContext, dest: AudioNode, noiseBuf: AudioBuffer) => {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1250, now);
      bp.Q.value = 1.2;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.025, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start(now);
      src.stop(now + 0.16);
    },
    []
  );

  /**
   * Hợp âm pha lê rất nhỏ khi mở lá thư cuối cùng.
   */
  const playCardRevealChime = useCallback((ctx: AudioContext, dest: AudioNode) => {
    const now = ctx.currentTime;
    const chord = [466.16, 587.33, 698.46]; // Soft Ebmaj9 voicing
    chord.forEach((freq, i) => {
      const t0 = now + i * 0.14;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.032, t0 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.2);
      osc.connect(g);
      g.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 2.3);
    });
  }, []);

  /**
   * Nhạc nền thích ứng theo chặng (piano ấm, acoustic nhẹ, strings trầm hoặc hộp nhạc)
   * và đoạn nhạc tĩnh dịu khi tàu dừng ở bến ga.
   */
  const startWarmStorybookSynth = useCallback((ctx: AudioContext, dest: AudioNode) => {
    let step = 0;

    const playBeat = () => {
      if (unmountedRef.current || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const mix = computeAudioMix(
        journeyStore.progress,
        journeyStore.stationPhase,
        journeyStore.activeStationId,
        journeyStore.endingTriggered,
        journeyStore.introStage
      );
      const profile = mix.chapterMusicProfile;
      const chords = PROFILE_CHORDS[profile];
      const melody = PROFILE_MELODIES[profile];

      // Soft warm pad / strings chord every 4 steps (sustained calmly during station idle)
      if (step % 4 === 0) {
        const chord = chords[Math.floor(step / 4) % chords.length];
        const padPeak = profile === 'final-letter' ? 0.012 : mix.isStationIdle ? 0.018 : 0.022;
        for (const freq of chord) {
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.type = profile === 'hardship' || profile === 'special' ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          env.gain.setValueAtTime(0.0001, now);
          env.gain.linearRampToValueAtTime(padPeak, now + 0.9);
          env.gain.exponentialRampToValueAtTime(0.0001, now + 4.1);
          osc.connect(env);
          env.connect(dest);
          osc.start(now);
          osc.stop(now + 4.2);
        }
      }

      // Chapter-colored piano / music-box note (sparingly whispered at station idle & final letter)
      const playThisStep =
        profile === 'final-letter'
          ? step % 4 === 2
          : mix.isStationIdle
            ? step % 2 === 0 && mix.melodyDensity > 0.18
            : mix.melodyDensity > 0.2 && (step % 2 === 0 || mix.melodyDensity > 0.6);

      if (playThisStep) {
        const noteFreq = melody[step % melody.length];
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        overtone.type = 'sine';
        osc.frequency.setValueAtTime(noteFreq, now);
        overtone.frequency.setValueAtTime(noteFreq * 2, now);

        const overtoneGain = ctx.createGain();
        overtoneGain.gain.value = profile === 'birthday' ? 0.22 : profile === 'meadow' ? 0.14 : 0.09;

        const baseNoteAmp = profile === 'final-letter' ? 0.024 : mix.isStationIdle ? 0.042 : 0.062;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(
          baseNoteAmp * (0.4 + mix.melodyDensity * 0.6),
          now + 0.035
        );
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
      master.gain.value = isMutedRef.current ? 0 : volumeRef.current;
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
      brownBufRef.current = brownBuf;
      const whiteBuf = createNoiseBuffer(ctx, 2.0, false);

      // === Layer: Rain (Part 2B Storm) ===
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

      // === Layer: Ocean Swell Waves ===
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

      // === Layer: Tunnel Resonant Hum ===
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

      // === Layer: Luminous Crystal Cave Shimmer Resonance ===
      const crystalOscA = ctx.createOscillator();
      crystalOscA.type = 'sine';
      crystalOscA.frequency.value = 587.33; // D5 subtle shimmer
      const crystalOscB = ctx.createOscillator();
      crystalOscB.type = 'sine';
      crystalOscB.frequency.value = 880.0; // A5 soft harmonic
      const crystalLfo = ctx.createOscillator();
      crystalLfo.frequency.value = 0.18;
      const crystalLfoDepth = ctx.createGain();
      crystalLfoDepth.gain.value = 0.012;
      const crystalAmp = ctx.createGain();
      crystalAmp.gain.value = 0.024;
      crystalLfo.connect(crystalLfoDepth);
      crystalLfoDepth.connect(crystalAmp.gain);

      const crystalCaveGain = ctx.createGain();
      crystalCaveGain.gain.value = 0;
      crystalCaveGainRef.current = crystalCaveGain;
      crystalOscA.connect(crystalAmp);
      crystalOscB.connect(crystalAmp);
      crystalAmp.connect(crystalCaveGain);
      crystalCaveGain.connect(ambientBus);
      crystalOscA.start();
      crystalOscB.start();
      crystalLfo.start();

      // === Layer: Station Platform Calm Ambience ===
      const stationSrc = ctx.createBufferSource();
      stationSrc.buffer = brownBuf;
      stationSrc.loop = true;
      const stationFilter = ctx.createBiquadFilter();
      stationFilter.type = 'bandpass';
      stationFilter.frequency.value = 210;
      stationFilter.Q.value = 0.8;
      const stationAmbienceGain = ctx.createGain();
      stationAmbienceGain.gain.value = 0;
      stationAmbienceGainRef.current = stationAmbienceGain;
      stationSrc.connect(stationFilter);
      stationFilter.connect(stationAmbienceGain);
      stationAmbienceGain.connect(ambientBus);
      stationSrc.start();

      // === Layer: Night Station Crickets / Insects ===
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

      // === Periodic Organic Accents: Birds + Distant Thunder ===
      const birdTimer = window.setInterval(() => {
        if (unmountedRef.current || ctx.state !== 'running') return;
        const mix = computeAudioMix(
          journeyStore.progress,
          journeyStore.stationPhase,
          journeyStore.activeStationId,
          journeyStore.endingTriggered,
          journeyStore.introStage
        );
        if (mix.birdGain > 0.08 && Math.random() < 0.65) {
          playSoftBirdChirp(ctx, ambientBus, mix.birdGain);
        }
      }, 2800);
      timersRef.current.push(birdTimer);

      const thunderTimer = window.setInterval(() => {
        if (unmountedRef.current || ctx.state !== 'running') return;
        const mix = computeAudioMix(
          journeyStore.progress,
          journeyStore.stationPhase,
          journeyStore.activeStationId,
          journeyStore.endingTriggered,
          journeyStore.introStage
        );
        if (mix.thunderEnabled && Math.random() < 0.55) {
          playDistantThunder(ctx, ambientBus, brownBuf);
        }
      }, 4600);
      timersRef.current.push(thunderTimer);

      // Try loading user's custom BGM MP3; fall back cleanly to chapter-adaptive warm synth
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
        masterGainRef.current.gain.setTargetAtTime(
          next ? 0 : volumeRef.current,
          ctxRef.current.currentTime,
          0.08
        );
      }
      return next;
    });
  }, []);

  const setVolume = useCallback((nextVolume: number) => {
    const clamped = Number.isFinite(nextVolume) ? Math.min(1, Math.max(0, nextVolume)) : 1;
    volumeRef.current = clamped;
    setVolumeState(clamped);
    journeyStore.setMasterVolume(clamped);
    if (clamped > 0 && isMutedRef.current) {
      isMutedRef.current = false;
      setIsMuted(false);
    } else if (clamped === 0 && !isMutedRef.current) {
      isMutedRef.current = true;
      setIsMuted(true);
    }
    if (masterGainRef.current && ctxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        isMutedRef.current ? 0 : clamped,
        ctxRef.current.currentTime,
        0.08
      );
    }
  }, []);

  // Adapt continuous layers + wheel chug + strictly one-shot station arrival/departure cues
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let chugBeatIdx = 0;

    const syncAudio = (nowMs: number) => {
      const dt = Math.min((nowMs - lastTime) / 1000, 0.05);
      lastTime = nowMs;

      if (journeyStore.cueSeq === 0 && journeyStore.progress < 0.02) {
        lastPlayedCueSeqRef.current = 0;
      }
      if (journeyStore.introStage === 'waiting') {
        lastPlayedIntroTicketSeqRef.current = 0;
        lastPlayedIntroDepartSeqRef.current = 0;
        lastPlayedPhotoSeqRef.current = 0;
      }

      const ctx = ctxRef.current;
      if (ctx && ctx.state === 'running') {
        const p = journeyStore.progress;
        const mix = computeAudioMix(
          p,
          journeyStore.stationPhase,
          journeyStore.activeStationId,
          journeyStore.endingTriggered,
          journeyStore.introStage
        );
        const now = ctx.currentTime;

        musicGainRef.current?.gain.setTargetAtTime(mix.musicGain, now, 0.18);
        filterRef.current?.frequency.setTargetAtTime(mix.lowPassHz, now, 0.22);
        rainGainRef.current?.gain.setTargetAtTime(mix.rainGain, now, 0.18);
        windGainRef.current?.gain.setTargetAtTime(mix.windGain, now, 0.22);
        windFilterRef.current?.frequency.setTargetAtTime(mix.windToneHz, now, 0.25);
        oceanGainRef.current?.gain.setTargetAtTime(mix.oceanGain, now, 0.22);
        oceanLfoRef.current?.frequency.setTargetAtTime(mix.oceanSwellHz, now, 0.3);
        tunnelGainRef.current?.gain.setTargetAtTime(mix.tunnelGain, now, 0.2);
        crystalCaveGainRef.current?.gain.setTargetAtTime(mix.crystalCaveGain, now, 0.24);
        cricketGainRef.current?.gain.setTargetAtTime(mix.cricketGain * 0.028, now, 0.35);
        stationAmbienceGainRef.current?.gain.setTargetAtTime(
          mix.stationAmbienceGain,
          now,
          0.25
        );

        if (
          journeyStore.photoInteractSeq > 0 &&
          journeyStore.photoInteractSeq !== lastPlayedPhotoSeqRef.current &&
          ambientBusRef.current &&
          brownBufRef.current
        ) {
          lastPlayedPhotoSeqRef.current = journeyStore.photoInteractSeq;
          playPhotoOpenCue(ctx, ambientBusRef.current, brownBufRef.current);
        }

        // One-shot intro cues (ticket reveal chime + first departure into Chặng 1)
        if (
          journeyStore.introTicketSeq > 0 &&
          journeyStore.introTicketSeq !== lastPlayedIntroTicketSeqRef.current &&
          musicBusRef.current
        ) {
          lastPlayedIntroTicketSeqRef.current = journeyStore.introTicketSeq;
          playTicketRevealNote(ctx, musicBusRef.current);
        }
        if (
          journeyStore.introDepartSeq > 0 &&
          journeyStore.introDepartSeq !== lastPlayedIntroDepartSeqRef.current &&
          ambientBusRef.current &&
          musicBusRef.current
        ) {
          lastPlayedIntroDepartSeqRef.current = journeyStore.introDepartSeq;
          playDepartureCue(ctx, ambientBusRef.current, musicBusRef.current, 'soft', false);
        }

        // One-shot station arrival / departure sound cues (never replayed unless cueSeq advances)
        const cue = journeyStore.lastStationCue;
        if (cue && cue.seq !== lastPlayedCueSeqRef.current) {
          lastPlayedCueSeqRef.current = cue.seq;
          const station = CHAPTER_STATIONS.find((s) => s.id === cue.stationId);
          if (station && ambientBusRef.current && musicBusRef.current) {
            if (cue.kind === 'arrive' && brownBufRef.current) {
              playTrainBrake(ctx, ambientBusRef.current, brownBufRef.current);
              playStationArrivalBell(ctx, musicBusRef.current, station.cueStyle, 0.28);
            } else if (cue.kind === 'depart') {
              playDepartureCue(
                ctx,
                ambientBusRef.current,
                musicBusRef.current,
                station.cueStyle,
                Boolean(station.leadsToFinalLetter)
              );
            }
          }
        }

        // Velocity-driven railway chug (silenced when idle at any station or at final stop)
        const trainSettled =
          journeyStore.stationPhase === 'idle' ||
          (journeyStore.endingPhase !== 'idle' && journeyStore.endingPhase !== 'decelerating');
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

        if (ambientBusRef.current) {
          const softFactor = journeyStore.endingPhase !== 'idle' ? 0.45 : mix.isStationIdle ? 0.72 : 1;
          ambientBusRef.current.gain.setTargetAtTime(softFactor, now, 0.35);
        }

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
        journeyStore.isPaused = journeyStore.isPhotoOpen || journeyStore.endingTriggered;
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
  }, [
    playCardRevealChime,
    playChugTick,
    playDepartureCue,
    playPhotoOpenCue,
    playStationArrivalBell,
    playTicketRevealNote,
    playTrainBrake,
  ]);

  return { isMuted, volume, toggleMute, setVolume, unlockAudio };
}
