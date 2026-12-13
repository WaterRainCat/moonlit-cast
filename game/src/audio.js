// audio.js — all sound is synthesized with WebAudio: water, crickets, the
// cast, the bite plip, reel clicks and the catch chime. No audio files.
// Starts on the first user gesture; M mutes.

let ctx = null, master = null, muted = false, ambientOn = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startAmbient();
}
export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = muted ? 0 : 0.5;
}
export const isMuted = () => muted;

function tone(freq, dur, { type = 'sine', gain = 0.2, slide = 0, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.2, freq = 800, q = 0.8, delay = 0, sweep = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.setValueAtTime(freq, t0); filter.Q.value = q;
  if (sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq + sweep), t0 + dur);
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// Gentle night ambience: slow water wash + sparse crickets.
function startAmbient() {
  if (!ctx || ambientOn) return;
  ambientOn = true;
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start(); lfo.start();
  const cricket = () => {
    if (!ctx) return;
    const base = 4200 + Math.random() * 600;
    for (let i = 0; i < 3; i++) tone(base, 0.05, { gain: 0.012, delay: i * 0.09 });
    setTimeout(cricket, 1800 + Math.random() * 4200);
  };
  setTimeout(cricket, 900);
}

export const sfx = {
  cast: () => noiseBurst(0.35, { gain: 0.12, freq: 1400, sweep: -900 }),
  splash: (big = false) => { noiseBurst(big ? 0.5 : 0.28, { gain: big ? 0.3 : 0.16, freq: 700, sweep: -350 }); tone(300, 0.18, { gain: 0.05, slide: -160 }); },
  nibble: () => tone(880, 0.07, { gain: 0.05, slide: 220 }),
  bite: () => { tone(1180, 0.12, { type: 'triangle', gain: 0.22, slide: 500 }); noiseBurst(0.3, { gain: 0.22, freq: 900, sweep: -400 }); },
  hook: () => tone(520, 0.16, { type: 'triangle', gain: 0.2, slide: 380 }),
  reelClick: () => noiseBurst(0.03, { gain: 0.05, freq: 2600, q: 4 }),
  strain: () => tone(140, 0.2, { type: 'sawtooth', gain: 0.045, slide: 60 }),
  snap: () => { noiseBurst(0.12, { gain: 0.3, freq: 3200, q: 2 }); tone(900, 0.3, { gain: 0.12, slide: -700 }); },
  escape: () => { tone(660, 0.35, { gain: 0.12, slide: -420 }); noiseBurst(0.4, { gain: 0.14, freq: 600, sweep: -300 }); },
  caught: (rare = false) => {
    const notes = rare ? [659, 880, 1108, 1318, 1760] : [659, 880, 1108];
    notes.forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.16, delay: i * 0.09 }));
  },
  coin: () => { tone(1568, 0.1, { gain: 0.12 }); tone(2093, 0.22, { gain: 0.12, delay: 0.07 }); },
  buy: () => { tone(784, 0.1, { type: 'triangle', gain: 0.14 }); tone(1046, 0.18, { type: 'triangle', gain: 0.14, delay: 0.08 }); },
  denied: () => tone(196, 0.22, { type: 'square', gain: 0.06 }),
  ui: () => tone(740, 0.05, { gain: 0.05 }),
  dawn: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.6, { type: 'triangle', gain: 0.12, delay: i * 0.16 })),
};
