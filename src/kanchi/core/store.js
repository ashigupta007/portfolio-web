/**
 * Progress lives in localStorage on her phone only: which scenes she has
 * seen, small per-scene state (opened letters, redeemed coupons, puzzle
 * solved…) and secrets found. It holds ids and flags, never personal text.
 */
const KEY = "kv.progress.v1";

const blank = () => ({ at: 0, seen: [], done: [], eggs: [], scene: {}, sound: null, updated: 0 });

let state = load();
const listeners = new Set();

function load() {
  try {
    return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return blank();
  }
}

function save() {
  state.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep in memory */ }
  listeners.forEach((fn) => fn(state));
}

export const store = {
  get: () => state,
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  setAt(i) { state.at = i; save(); },
  markSeen(id) { if (!state.seen.includes(id)) { state.seen.push(id); save(); } },
  markDone(id) { if (!state.done.includes(id)) { state.done.push(id); save(); } },
  addEgg(id) { if (state.eggs.includes(id)) return false; state.eggs.push(id); save(); return true; },
  setSound(on) { state.sound = on; save(); },
  scene(id) {
    return {
      get: (k, d = null) => state.scene[id]?.[k] ?? d,
      set(k, v) { state.scene[id] = { ...(state.scene[id] || {}), [k]: v }; save(); },
    };
  },
  reset() { state = blank(); save(); },
};
