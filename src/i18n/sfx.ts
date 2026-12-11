/** Tiny synthesized sound effects (no audio files to download, works offline). */
let ctx: AudioContext | null = null;
let enabled = true;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', peak = 0.14) {
  const c = audio();
  if (!c || !enabled) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = c.currentTime + start;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  setEnabled(on: boolean) {
    enabled = on;
  },
  click() {
    tone(660, 0, 0.07, 'triangle', 0.08);
  },
  correct() {
    [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.22, 'triangle'));
  },
  /** Soft and low, never a harsh buzzer. */
  wrong() {
    tone(330, 0, 0.18, 'sine', 0.1);
    tone(262, 0.14, 0.24, 'sine', 0.1);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle'));
  },
  step() {
    tone(440, 0, 0.09, 'square', 0.05);
  },
  bump() {
    tone(180, 0, 0.14, 'sawtooth', 0.07);
  },
};
