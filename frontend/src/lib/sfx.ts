export type ClickSoundKind = 'surface' | 'control' | 'primary';

let audioCtx: AudioContext | null = null;
let masterBus: GainNode | null = null;
let pinkNoiseBuffer: AudioBuffer | null = null;

let lastTickAt = 0;
let lastClickAt = 0;
let lastLockAt = 0;
let lastHoverAt = 0;
let lastControlHandledAt = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) {
      audioCtx = new Ctor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getMasterBus(ctx: AudioContext): AudioNode {
  if (masterBus) return masterBus;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 12;
  comp.ratio.value = 4;
  comp.attack.value = 0.002;
  comp.release.value = 0.09;

  const gain = ctx.createGain();
  gain.gain.value = 0.9;
  gain.connect(comp);
  comp.connect(ctx.destination);
  masterBus = gain;
  return masterBus;
}

function getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (pinkNoiseBuffer && pinkNoiseBuffer.sampleRate === ctx.sampleRate) {
    return pinkNoiseBuffer;
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.35));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  let seed = 71;

  for (let i = 0; i < length; i += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const white = (seed / 4294967295) * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
  }

  pinkNoiseBuffer = buffer;
  return buffer;
}

export function unlockAudioContext(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

export function markControlAudioHandled(): void {
  lastControlHandledAt = performance.now();
}

function triggerTone(
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  peakGain = 0.035,
  type: OscillatorType = 'triangle',
  delaySec = 0,
  filterFreq?: number,
): void {
  try {
    const ctx = getAudioContext();
    if (!ctx || ctx.state !== 'running') return;
    const bus = getMasterBus(ctx);
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(70, freqEnd), now + durationSec);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.0025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    if (filterFreq) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, now);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(bus);
    osc.start(now);
    osc.stop(now + durationSec + 0.015);
  } catch {
    // Ignore audio restrictions cleanly
  }
}

function triggerFilteredNoise(
  delaySec: number,
  bandpassHz: number,
  q: number,
  lowpassHz: number,
  peakGain: number,
  decaySec: number,
): void {
  try {
    const ctx = getAudioContext();
    if (!ctx || ctx.state !== 'running') return;
    const bus = getMasterBus(ctx);
    const now = ctx.currentTime + delaySec;
    const src = ctx.createBufferSource();
    src.buffer = getPinkNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(bandpassHz, now);
    bp.Q.setValueAtTime(q, now);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(lowpassHz, now);
    lp.Q.setValueAtTime(0.5, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.0012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);

    src.connect(bp);
    bp.connect(lp);
    lp.connect(gain);
    gain.connect(bus);

    src.start(now);
    src.stop(now + decaySec + 0.015);
  } catch {
    // Ignore audio restrictions cleanly
  }
}

function triggerPartialBell(
  delaySec: number,
  baseFreq: number,
  partials: [number, number, number][],
  peakGain: number,
  decaySec: number,
): void {
  for (const [ratio, amp, durMult] of partials) {
    triggerTone(
      baseFreq * ratio,
      baseFreq * ratio * 0.99,
      Math.max(0.018, decaySec * durMult),
      peakGain * amp,
      'sine',
      delaySec,
      8500,
    );
  }
}

export function playMouseClick(enabled: boolean, kind: ClickSoundKind = 'surface'): void {
  if (!enabled) return;
  const now = performance.now();
  if (now - lastClickAt < 40) return;
  if (kind === 'surface' && now - lastControlHandledAt < 65) return;
  lastClickAt = now;

  if (kind === 'primary') {
    // Modeled after react-bits snap.ts: upward chime + filtered burst + brass harmonic tail
    triggerTone(500, 1400, 0.025, 0.018, 'sine', 0, 5200);
    triggerFilteredNoise(0.016, 1900, 1.2, 4940, 0.038, 0.012);
    triggerPartialBell(
      0.016,
      659.26,
      [
        [1, 1.0, 1.0],
        [3.93, 0.16, 0.25],
      ],
      0.016,
      0.045,
    );
    return;
  }

  if (kind === 'control') {
    // Modeled after react-bits clasp.ts: taut mechanical switch press
    triggerTone(520, 420, 0.022, 0.024, 'triangle', 0, 3200);
    triggerFilteredNoise(0, 1350, 0.9, 3600, 0.026, 0.009);
    return;
  }

  // Subtle warm carbon surface tap
  triggerTone(340, 210, 0.018, 0.012, 'triangle', 0, 1800);
  triggerFilteredNoise(0, 1050, 0.85, 2400, 0.011, 0.007);
}

export function playTargetLock(enabled: boolean): void {
  if (!enabled) return;
  const now = performance.now();
  if (now - lastLockAt < 95) return;
  lastLockAt = now;
  // Modeled after react-bits tink.ts whisper crystal lock
  triggerPartialBell(
    0,
    1760,
    [
      [1, 1.0, 1.0],
      [2.32, 0.14, 0.45],
    ],
    0.0055,
    0.036,
  );
  triggerFilteredNoise(0, 3000, 1.2, 7400, 0.004, 0.004);
}

export function playTick(enabled: boolean): void {
  if (!enabled) return;
  const now = performance.now();
  if (now - lastTickAt < 34) return;
  lastTickAt = now;
  markControlAudioHandled();
  triggerTone(900, 620, 0.026, 0.02, 'triangle', 0, 2600);
  triggerFilteredNoise(0, 1650, 1.1, 3800, 0.012, 0.005);
}

export function playPopDetent(enabled: boolean): void {
  if (!enabled) return;
  markControlAudioHandled();
  triggerTone(390, 720, 0.034, 0.026, 'sine', 0, 2400);
  triggerFilteredNoise(0, 1450, 0.9, 3600, 0.016, 0.007);
}

export function playMetallicHover(enabled: boolean): void {
  if (!enabled) return;
  const now = performance.now();
  if (now - lastHoverAt < 85) return;
  lastHoverAt = now;
  triggerTone(1480, 1760, 0.02, 0.007, 'sine', 0, 3200);
}

export function playSparkTap(enabled: boolean): void {
  playMouseClick(enabled, 'control');
}

export function playSwitch(enabled: boolean): void {
  if (!enabled) return;
  markControlAudioHandled();
  triggerTone(480, 740, 0.042, 0.026, 'triangle', 0, 2800);
  triggerTone(960, 1080, 0.032, 0.012, 'sine', 0.016);
  triggerFilteredNoise(0, 1500, 1.0, 4200, 0.014, 0.006);
}

export function playGlassChime(enabled: boolean): void {
  if (!enabled) return;
  markControlAudioHandled();
  triggerTone(880, 880, 0.065, 0.022, 'sine', 0);
  triggerTone(1318.5, 1318.5, 0.09, 0.016, 'sine', 0.035);
}

export function playFlipWhoosh(enabled: boolean): void {
  if (!enabled) return;
  markControlAudioHandled();
  triggerTone(320, 660, 0.09, 0.026, 'sine', 0, 1800);
  triggerTone(660, 480, 0.07, 0.014, 'triangle', 0.045, 1600);
  triggerFilteredNoise(0, 900, 0.6, 2200, 0.012, 0.045);
}

export function playScanPing(enabled: boolean, isHighRisk: boolean): void {
  if (!enabled) return;
  if (isHighRisk) {
    triggerTone(380, 290, 0.075, 0.03, 'triangle', 0, 1800);
    triggerTone(320, 240, 0.085, 0.022, 'triangle', 0.065, 1400);
  } else {
    triggerTone(523.25, 587.33, 0.065, 0.026, 'sine', 0);
    triggerTone(783.99, 880, 0.085, 0.022, 'sine', 0.055);
  }
}

export function playCohortDone(enabled: boolean): void {
  if (!enabled) return;
  triggerTone(440, 440, 0.06, 0.024, 'sine', 0);
  triggerTone(554.37, 554.37, 0.06, 0.024, 'sine', 0.055);
  triggerTone(659.25, 659.25, 0.1, 0.026, 'sine', 0.11);
}

export function playModalOpen(enabled: boolean): void {
  if (!enabled) return;
  markControlAudioHandled();
  triggerTone(620, 930, 0.075, 0.024, 'sine', 0);
  triggerTone(1240, 1396, 0.08, 0.014, 'sine', 0.03);
}
