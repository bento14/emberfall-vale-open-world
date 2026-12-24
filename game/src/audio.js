// audio.js — tiny WebAudio chimes, synthesized live; no sound files needed.

let ctx = null;

function ensureContext() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function playTone(freq, seconds = 0.16, type = 'sine', gain = 0.08, delay = 0) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

export const sfxPickup = () => { playTone(660, 0.14); playTone(990, 0.2, 'sine', 0.08, 0.09); };
export const sfxDeliver = () => [523, 659, 784, 1047].forEach((f, i) => playTone(f, 0.24, 'triangle', 0.09, i * 0.1));
export const sfxShard = () => playTone(1568, 0.18, 'sine', 0.06);
export const sfxHorn = () => playTone(196, 0.35, 'sawtooth', 0.045);
export const sfxSplash = () => playTone(220, 0.3, 'sine', 0.05);
