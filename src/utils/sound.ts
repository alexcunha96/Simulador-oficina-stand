// Synthesized subtle Web Audio API feedback for tactile workshop interactions

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.06,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const soundFx = {
  cash(enabled: boolean) {
    if (!enabled) return;
    playTone(880, 0.11, 'triangle', 0.055, 0);
    playTone(1318.5, 0.18, 'triangle', 0.055, 0.07);
  },
  accept(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.1, 'sine', 0.05, 0);
    playTone(659.25, 0.14, 'sine', 0.05, 0.08);
  },
  reject(enabled: boolean) {
    if (!enabled) return;
    playTone(280, 0.12, 'sawtooth', 0.035, 0);
    playTone(210, 0.16, 'sawtooth', 0.03, 0.09);
  },
  wrench(enabled: boolean) {
    if (!enabled) return;
    playTone(420, 0.06, 'square', 0.025, 0);
    playTone(620, 0.07, 'triangle', 0.03, 0.05);
  },
  complete(enabled: boolean) {
    if (!enabled) return;
    playTone(587.33, 0.1, 'triangle', 0.05, 0);
    playTone(739.99, 0.1, 'triangle', 0.05, 0.08);
    playTone(880, 0.18, 'triangle', 0.05, 0.16);
  },
  alert(enabled: boolean) {
    if (!enabled) return;
    playTone(440, 0.12, 'square', 0.03, 0);
    playTone(392, 0.18, 'square', 0.03, 0.13);
  },
};
