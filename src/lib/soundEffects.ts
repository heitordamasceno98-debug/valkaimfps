// Web Audio API Sound Effects Engine for ValkAim
// Generates minimalist, pleasant procedural UI audio feedback without external audio files.

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Minimalist crisp water droplet sound for +250ml.
 * Synthesizes a resonant fluid pitch sweep with smooth exponential decay.
 */
export function playWaterDropSound(volume: number = 0.22) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Primary droplet oscillator (sine wave with upward/downward fluid chirp)
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(460, now);
  osc.frequency.exponentialRampToValueAtTime(1150, now + 0.04);
  osc.frequency.exponentialRampToValueAtTime(680, now + 0.12);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

  // Secondary soft overtone for glass/surface resonance
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(1500, now);
  osc2.frequency.exponentialRampToValueAtTime(2200, now + 0.03);
  osc2.frequency.exponentialRampToValueAtTime(1300, now + 0.09);

  gain2.gain.setValueAtTime(0.001, now);
  gain2.gain.linearRampToValueAtTime(volume * 0.3, now + 0.01);
  gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc2.connect(gain2);
  gain2.connect(ctx.destination);

  osc.start(now);
  osc2.start(now);
  osc.stop(now + 0.15);
  osc2.stop(now + 0.10);
}

/**
 * Dual cascading water droplet sound for +500ml.
 */
export function playWaterPourSound(volume: number = 0.22) {
  playWaterDropSound(volume * 0.8);
  setTimeout(() => {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(1380, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.14);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume * 1.05, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.17);
  }, 70);
}

/**
 * Minimalist tactile pop/click for habit checkboxes and routine buttons.
 */
export function playTactilePop(volume: number = 0.16) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(650, now);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.05);

  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.07);
}

/**
 * Gentle reset sound.
 */
export function playResetSound(volume: number = 0.14) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(160, now + 0.09);

  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.12);
}

/**
 * Soft triumph chime when reaching 100% of the hydration or training goal.
 */
export function playGoalAchievedSound(volume: number = 0.20) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
  freqs.forEach((freq, idx) => {
    const delay = idx * 0.065;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume * (1 - idx * 0.15), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.45);
  });
}

/**
 * Solo Leveling "The System" Holographic Window chime.
 * Crisp crystalline high-tech chime.
 */
export function playSystemNotificationSound(volume: number = 0.25) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = [1046.50, 1318.51, 1567.98, 2093.00]; // C6, E6, G6, C7
  notes.forEach((freq, idx) => {
    const delay = idx * 0.04;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume * 0.8, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.38);
  });
}

/**
 * Epic Level Up Fanfare.
 * Resonant ascending chord with rich harmonics.
 */
export function playLevelUpSound(volume: number = 0.30) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const chords = [
    { freqs: [440.00, 554.37, 659.25], delay: 0.0 },     // A major
    { freqs: [493.88, 622.25, 739.99], delay: 0.12 },    // B major
    { freqs: [554.37, 659.25, 830.61], delay: 0.25 },    // C#m
    { freqs: [659.25, 830.61, 987.77, 1318.51], delay: 0.42 } // E major octave finale
  ];

  chords.forEach((chord) => {
    chord.freqs.forEach((freq) => {
      const now = ctx.currentTime + chord.delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume * 0.7, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.65);
    });
  });
}

/**
 * Quest Complete sound effect.
 */
export function playQuestCompleteSound(volume: number = 0.22) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = [783.99, 1046.50, 1318.51]; // G5, C6, E6
  notes.forEach((freq, idx) => {
    const delay = idx * 0.05;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.28);
  });
}
