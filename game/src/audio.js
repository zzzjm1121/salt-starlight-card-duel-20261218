// Tiny synthesized soundscape: no audio files, just oscillators shaped by hand.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, { at = 0, dur = 0.16, type = 'sine', gain = 0.12, slideTo = null } = {}) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise({ at = 0, dur = 0.18, gain = 0.08, freq = 900 } = {}) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + at;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  draw() { noise({ dur: 0.09, gain: 0.05, freq: 2400 }); },
  play() { tone(520, { dur: 0.1, type: 'triangle', gain: 0.1, slideTo: 760 }); noise({ dur: 0.07, gain: 0.04, freq: 1800 }); },
  hit(big = false) {
    tone(big ? 130 : 180, { dur: big ? 0.32 : 0.18, type: 'sawtooth', gain: big ? 0.16 : 0.1, slideTo: 60 });
    noise({ dur: 0.14, gain: 0.09, freq: 700 });
  },
  shield() { tone(340, { dur: 0.22, type: 'triangle', gain: 0.1 }); tone(510, { at: 0.05, dur: 0.22, type: 'triangle', gain: 0.08 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, { at: i * 0.09, dur: 0.24, gain: 0.09 })); },
  burn() { noise({ dur: 0.3, gain: 0.07, freq: 500 }); tone(220, { dur: 0.28, type: 'sawtooth', gain: 0.05, slideTo: 110 }); },
  combo() { [784, 988, 1175].forEach((f, i) => tone(f, { at: i * 0.07, dur: 0.2, type: 'triangle', gain: 0.11 })); },
  energy() { tone(880, { dur: 0.14, type: 'sine', gain: 0.08, slideTo: 1320 }); },
  turn() { tone(440, { dur: 0.12, type: 'triangle', gain: 0.07 }); },
  denied() { tone(160, { dur: 0.14, type: 'square', gain: 0.05 }); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { at: i * 0.13, dur: 0.42, type: 'triangle', gain: 0.12 })); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, { at: i * 0.17, dur: 0.45, type: 'triangle', gain: 0.11 })); },
};
