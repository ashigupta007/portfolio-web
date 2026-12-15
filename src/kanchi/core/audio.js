/**
 * Sound for the experience — no audio files required.
 *
 *  • A music box synthesised with Web Audio plays original pieces written for
 *    this gift, plus the (public-domain) Happy Birthday melody.
 *  • Sound effects are synthesised too (paper, seals, shutters, chimes…).
 *  • Optional real recordings (songs she loves, a voice note) are supplied as
 *    files and play through <audio>, with the music box ducked underneath.
 *  • The microphone helper analyses levels locally to detect a candle blow.
 *    Nothing is recorded, stored or sent anywhere.
 *
 * Nothing makes a sound until she has interacted with the page.
 */
import { store } from "./store.js";

let ctx = null;
let master, musicBus, sfxBus, reverb, reverbSend;
let unlocked = false;
const listeners = new Set();

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

function impulse(seconds = 2.6) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2;
  }
  return buf;
}

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC({ latencyHint: "interactive" });
  master = ctx.createGain();
  master.gain.value = soundOn() ? 1 : 0;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 3;
  master.connect(comp).connect(ctx.destination);
  reverb = ctx.createConvolver();
  reverb.buffer = impulse();
  reverbSend = ctx.createGain();
  reverbSend.gain.value = 0.34;
  reverbSend.connect(reverb).connect(master);
  musicBus = ctx.createGain();
  musicBus.gain.value = 0.55;
  musicBus.connect(master);
  musicBus.connect(reverbSend);
  sfxBus = ctx.createGain();
  sfxBus.gain.value = 0.7;
  sfxBus.connect(master);
  return ctx;
}

export function soundOn() {
  const s = store.get().sound;
  return s !== false;
}

/** Call from any user gesture: creates/resumes the context. */
export function unlock() {
  if (!ensure()) return;
  if (ctx.state === "suspended") ctx.resume();
  if (!unlocked) {
    unlocked = true;
    listeners.forEach((fn) => fn());
  }
}
export const onUnlock = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const isUnlocked = () => unlocked;

export function setSound(on) {
  store.setSound(on);
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(on ? 1 : 0, t, 0.25);
  media.forEach((m) => { m.muted = !on; });
}

/* ------------------------------------------------------------ music box */

function tine(dest, midi, t, vel = 0.4, decay = 2.2) {
  const f = mtof(midi);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vel, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0006, t + decay);
  g.connect(dest);
  for (const [ratio, amp] of [[1, 1], [2.0, 0.26], [3.01, 0.09], [4.18, 0.045], [5.43, 0.02]]) {
    if (f * ratio > 12000) continue;
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = f * ratio;
    const pg = ctx.createGain();
    pg.gain.value = amp;
    o.connect(pg).connect(g);
    o.start(t);
    o.stop(t + decay + 0.05);
  }
}

function pad(dest, midis, t, dur, vel = 0.05) {
  const g = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1100;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vel, t + Math.min(2.2, dur * 0.4));
  g.gain.setValueAtTime(vel, t + dur * 0.7);
  g.gain.linearRampToValueAtTime(0, t + dur + 1.5);
  g.connect(lp).connect(dest);
  for (const m of midis) {
    for (const det of [-6, 5]) {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = mtof(m);
      o.detune.value = det;
      o.connect(g);
      o.start(t);
      o.stop(t + dur + 1.6);
    }
  }
}

// Melody + chord arpeggios. Beats are quarter notes; bars of 3 (a waltz).
const CH = {
  F: [65, 69, 72], CE: [64, 67, 72], Dm: [62, 65, 69], Bb: [58, 62, 65], Gm: [55, 58, 62],
  C: [60, 64, 67], C7: [60, 64, 70], Am: [57, 60, 64], FC: [60, 65, 69],
};
const LULLABY = {
  bpm: 74,
  bars: ["F", "CE", "Dm", "Bb", "F", "Gm", "C", "C7", "F", "Am", "Bb", "Gm", "FC", "C", "F", "F"],
  melody: [
    [0, 81, 2], [2, 84, 1], [3, 79, 1], [4, 81, 0.5], [4.5, 79, 0.5], [5, 76, 1], [6, 77, 2], [8, 81, 1],
    [9, 86, 1.5], [10.5, 84, 0.5], [11, 82, 1], [12, 81, 2], [14, 77, 1], [15, 82, 1], [16, 81, 1], [17, 79, 1],
    [18, 79, 2], [20, 84, 1], [21, 82, 1.5], [22.5, 81, 0.5], [23, 79, 1], [24, 81, 2], [26, 84, 1],
    [27, 88, 1], [28, 86, 1], [29, 84, 1], [30, 86, 2], [32, 82, 1], [33, 81, 1], [34, 79, 1], [35, 82, 1],
    [36, 81, 1.5], [37.5, 79, 0.5], [38, 77, 1], [39, 76, 1], [40, 79, 1], [41, 84, 1], [42, 77, 3],
  ],
};

function arpEvents(bars) {
  const ev = [];
  bars.forEach((name, i) => {
    const [r, th, fi] = CH[name];
    const b = i * 3;
    ev.push([b, r - 12, 0.2], [b + 1, th, 0.13], [b + 1.5, fi, 0.11], [b + 2, r, 0.12], [b + 2.5, th, 0.1]);
  });
  return ev;
}

const TRACKS = {
  lullaby: { ...LULLABY, loopBeats: 48, transpose: 0 },
  dream: { ...LULLABY, bpm: 62, loopBeats: 48, transpose: -5 },
  birthday: {
    bpm: 104,
    loopBeats: 30,
    transpose: 0,
    once: true,
    melody: [
      [0, 72, 0.75], [0.75, 72, 0.25], [1, 74, 1], [2, 72, 1], [3, 77, 1], [4, 76, 2],
      [6, 72, 0.75], [6.75, 72, 0.25], [7, 74, 1], [8, 72, 1], [9, 79, 1], [10, 77, 2],
      [12, 72, 0.75], [12.75, 72, 0.25], [13, 84, 1], [14, 81, 1], [15, 77, 1], [16, 76, 1], [17, 74, 2],
      [19, 82, 0.75], [19.75, 82, 0.25], [20, 81, 1], [21, 77, 1], [22, 79, 1], [23, 77, 3],
    ],
    chords: [[1, CH.F], [4, CH.C], [7, CH.C], [10, CH.F], [13, CH.F], [16, CH.Bb], [20, CH.F], [22, CH.C7], [23, CH.F]],
  },
  night: { bpm: 56, loopBeats: 64, generative: true },
};

let current = null; // { name, bus, timer, stop }
let duckLevel = 1;

function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function startTrack(name) {
  const tr = TRACKS[name];
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.connect(musicBus);
  bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 2.5);
  const spb = 60 / tr.bpm;
  let loopStart = ctx.currentTime + 0.15;
  let cursor = 0; // beats scheduled up to, within the loop
  let loops = 0;
  const rnd = seeded(29);
  const events = [];
  if (!tr.generative) {
    for (const [b, m, d] of tr.melody) events.push({ b, fn: (t) => tine(bus, m + tr.transpose, t, 0.36, Math.max(1.6, d * spb * 2.2)) });
    if (tr.bars) for (const [b, m, v] of arpEvents(tr.bars)) events.push({ b, fn: (t) => tine(bus, m + tr.transpose, t, v, 1.8) });
    if (tr.chords) for (const [b, c] of tr.chords) events.push({ b, fn: (t) => c.forEach((m, i) => tine(bus, m - 12, t + i * 0.03, 0.12, 2)) });
  } else {
    const chords = [[53, 57, 60, 64], [50, 53, 57, 60, 64], [46, 50, 53, 57], [48, 52, 55, 57]];
    chords.forEach((c, i) => events.push({ b: i * 16, fn: (t) => pad(bus, c, t, 16 * spb, 0.035) }));
    const scale = [77, 79, 81, 84, 86, 89, 91, 93];
    for (let b = 0; b < 64; b += 1) {
      if (rnd() < 0.38) {
        const m = scale[(rnd() * scale.length) | 0];
        const off = rnd() < 0.5 ? 0 : 0.5;
        events.push({ b: b + off, fn: (t) => tine(bus, m, t, 0.12 + rnd() * 0.1, 3.2) });
      }
    }
  }
  events.sort((a, b) => a.b - b.b);
  const timer = setInterval(() => {
    const horizon = ctx.currentTime + 0.35;
    while (true) {
      const beatTime = loopStart + cursor * spb;
      if (beatTime > horizon) break;
      for (const e of events) if (e.b >= cursor && e.b < cursor + 0.25) e.fn(loopStart + e.b * spb);
      cursor += 0.25;
      if (cursor >= tr.loopBeats) {
        loops++;
        if (tr.once) { clearInterval(timer); setTimeout(() => { if (current?.bus === bus) resume(); }, 2500); return; }
        loopStart += tr.loopBeats * spb;
        cursor = 0;
      }
    }
  }, 60);
  return {
    name,
    bus,
    timer,
    stop(fade = 1.6) {
      clearInterval(timer);
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(0, t + fade);
      setTimeout(() => bus.disconnect(), fade * 1000 + 2500);
    },
  };
}

let wanted = null; // the ambient track for the current chapter
function resume() {
  if (wanted && current?.name !== wanted) play(wanted);
}

/** Crossfade to a track; a no-op if it's already playing. */
export function play(name, { ambient = true } = {}) {
  if (ambient) wanted = name;
  if (!ensure() || !unlocked) return;
  if (current?.name === name) return;
  current?.stop();
  current = startTrack(name);
}

export function stopMusic(fade = 1.2) {
  wanted = null;
  current?.stop(fade);
  current = null;
}

/** Lower the music box (e.g. under a voice note). */
export function duck(on) {
  duckLevel = on ? 0.12 : 1;
  if (!ctx) return;
  musicBus.gain.setTargetAtTime(0.55 * duckLevel, ctx.currentTime, 0.4);
}

onUnlock(() => { if (wanted) { const w = wanted; wanted = null; play(w); } });

/* ---------------------------------------------------------------- sfx */

function noise(seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  return src;
}

function env(node, t, peak, attack, release) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0005, t + attack + release);
  node.connect(g);
  return g;
}

function blip(t, f0, f1, dur, vel = 0.3, type = "sine") {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(o, t, vel, 0.005, dur).connect(sfxBus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function hiss(t, dur, { type = "bandpass", f = 2000, f1 = f, q = 0.8, vel = 0.3, attack = 0.01 } = {}) {
  const n = noise(dur + 0.1);
  const flt = ctx.createBiquadFilter();
  flt.type = type;
  flt.Q.value = q;
  flt.frequency.setValueAtTime(f, t);
  flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  n.connect(flt);
  env(flt, t, vel, attack, dur).connect(sfxBus);
  n.start(t);
  n.stop(t + dur + 0.1);
}

const SFX = {
  tap: (t) => blip(t, 1400, 700, 0.05, 0.12),
  pop: (t) => blip(t, 720, 180, 0.14, 0.35),
  paper: (t) => { hiss(t, 0.22, { f: 2600, f1: 900, q: 0.6, vel: 0.28 }); hiss(t + 0.08, 0.16, { f: 4200, f1: 1800, vel: 0.12 }); },
  pageturn: (t) => hiss(t, 0.42, { f: 3200, f1: 500, q: 0.5, vel: 0.22, attack: 0.08 }),
  whoosh: (t) => hiss(t, 0.5, { type: "lowpass", f: 300, f1: 2400, vel: 0.24, attack: 0.18 }),
  crack: (t) => { hiss(t, 0.07, { type: "highpass", f: 1800, vel: 0.5, attack: 0.002 }); blip(t, 140, 60, 0.16, 0.45); },
  tick: (t) => blip(t, 2400, 1800, 0.02, 0.1, "square"),
  shutter: (t) => { hiss(t, 0.03, { type: "highpass", f: 3000, vel: 0.5, attack: 0.001 }); blip(t, 900, 300, 0.05, 0.2, "square"); hiss(t + 0.09, 0.04, { type: "highpass", f: 2500, vel: 0.35, attack: 0.001 }); hiss(t + 0.15, 0.5, { f: 1200, f1: 2600, vel: 0.06, attack: 0.05 }); },
  chime: (t) => [84, 88, 91].forEach((m, i) => tine(sfxBus, m, t + i * 0.09, 0.22, 1.6)),
  sparkle: (t) => [89, 93, 96, 91, 98].forEach((m, i) => tine(sfxBus, m, t + i * 0.06, 0.1, 1.1)),
  success: (t) => [77, 81, 84, 89].forEach((m, i) => tine(sfxBus, m, t + i * 0.11, 0.24, 2)),
  heart: (t) => tine(sfxBus, 84 + ((Math.random() * 3) | 0) * 2, t, 0.2, 1.2),
  kiss: (t) => { blip(t, 380, 1100, 0.13, 0.25); hiss(t + 0.1, 0.06, { type: "highpass", f: 2500, vel: 0.2, attack: 0.002 }); },
  blow: (t) => hiss(t, 0.7, { type: "lowpass", f: 900, f1: 300, vel: 0.35, attack: 0.12 }),
  match: (t) => { hiss(t, 0.18, { f: 3500, f1: 1500, vel: 0.35, attack: 0.003 }); hiss(t + 0.12, 0.6, { type: "lowpass", f: 600, f1: 400, vel: 0.12, attack: 0.1 }); },
  water: (t) => { for (let i = 0; i < 5; i++) blip(t + i * 0.07 + Math.random() * 0.03, 1200 + Math.random() * 900, 500, 0.08, 0.12); },
  thud: (t) => blip(t, 120, 50, 0.22, 0.4),
  slide: (t) => hiss(t, 0.35, { f: 1500, f1: 2600, q: 1.2, vel: 0.12, attack: 0.05 }),
};

export function sfx(name, delay = 0) {
  if (!soundOn() || !unlocked || !ensure()) return;
  const fn = SFX[name];
  if (fn) fn(ctx.currentTime + 0.01 + delay);
}

/* --------------------------------------------------------- real recordings */

const media = new Set();

/**
 * Play a supplied recording. Ducks the music box for voice notes and pauses
 * it for songs, restoring it afterwards. Returns the <audio> element.
 */
export function playMedia(src, { voice = false, onEnd } = {}) {
  unlock();
  media.forEach((m) => m.pause());
  const el = new Audio(src);
  el.preload = "auto";
  el.muted = !soundOn();
  media.add(el);
  if (voice) duck(true);
  else current?.stop(0.8), (current = null);
  const restore = () => {
    media.delete(el);
    if (voice) duck(false);
    else resume();
    onEnd?.();
  };
  el.addEventListener("ended", restore, { once: true });
  el.addEventListener("pause", () => { if (el.ended) return; if (voice) duck(false); }, { once: false });
  el.play().catch(restore);
  return el;
}

export function stopAllMedia() {
  media.forEach((m) => { m.pause(); m.dispatchEvent(new Event("ended")); });
}

/* ---------------------------------------------------------- microphone */

/**
 * Listen for a blow into the mic. Resolves the returned promise with a stop
 * function once listening; calls onBlow() when sustained loud, low-frequency
 * energy is heard. Throws if permission is denied or unavailable.
 */
export async function listenForBlow({ onLevel = () => {}, onBlow = () => {}, signal } = {}) {
  ensure();
  unlock();
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const src = ctx.createMediaStreamSource(stream);
  const an = ctx.createAnalyser();
  an.fftSize = 1024;
  an.smoothingTimeConstant = 0.2;
  src.connect(an); // analyser only — never routed to the speakers
  const freq = new Uint8Array(an.frequencyBinCount);
  const time = new Uint8Array(an.fftSize);
  let raf = 0;
  let loud = 0;
  let last = performance.now();
  let fired = false;
  const lowBins = Math.ceil((900 / (ctx.sampleRate / 2)) * an.frequencyBinCount);
  const loop = (t) => {
    const dt = t - last;
    last = t;
    an.getByteTimeDomainData(time);
    an.getByteFrequencyData(freq);
    let sum = 0;
    for (let i = 0; i < time.length; i++) { const v = (time[i] - 128) / 128; sum += v * v; }
    const rms = Math.sqrt(sum / time.length);
    let low = 0;
    for (let i = 1; i < lowBins; i++) low += freq[i];
    low /= Math.max(1, lowBins - 1) * 255;
    const level = Math.min(1, rms * 4 + low * 0.6);
    onLevel(level);
    loud = level > 0.42 && low > 0.32 ? loud + dt : Math.max(0, loud - dt * 2);
    if (loud > 260 && !fired) { fired = true; onBlow(); }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  const stop = () => {
    cancelAnimationFrame(raf);
    src.disconnect();
    stream.getTracks().forEach((tr) => tr.stop());
  };
  signal?.addEventListener("abort", stop, { once: true });
  return stop;
}

/** Suspend audio when the tab is hidden; resume when back. */
document.addEventListener("visibilitychange", () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend();
  else if (unlocked) ctx.resume();
});
