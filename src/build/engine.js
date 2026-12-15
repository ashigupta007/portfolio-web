import { addTick, removeTick } from "../core/motion.js";

/* ============================================================
   BUILD ENGINE
   The machinery behind the "agents build the page" intro:
   a virtual clock, cancellable tweens, the overlay layer the
   design-tool chrome is drawn on, and the agent cursors.

   Everything is driven from the site's one shared rAF loop and
   measured from live geometry (getBoundingClientRect) every
   frame, so overlays stay glued to real elements through scroll,
   sticky panels and the pinned timeline.
   ============================================================ */

/* ------------------------------------------------------------
   Math
   ------------------------------------------------------------ */
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** CSS-equivalent cubic-bezier: Newton steps, bisection fallback. */
export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sx(t) - x;
      if (Math.abs(err) < 1e-5) return sy(t);
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0, hi = 1;
    t = x;
    for (let i = 0; i < 24 && Math.abs(sx(t) - x) > 1e-5; i++) {
      if (sx(t) < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return sy(t);
  };
}

export const EASE = {
  linear: (t) => t,
  travel: cubicBezier(0.42, 0, 0.16, 1),   // confident start, precise landing
  drag: cubicBezier(0.32, 0.06, 0.14, 1),  // a hand pulling a handle
  out: cubicBezier(0.16, 1, 0.3, 1),       // the site's own --ease-out
  inout: cubicBezier(0.65, 0, 0.35, 1),    // the site's own --ease-inout
};

/** Damped spring, ζ≈0.7: lands with ~4% overshoot and settles by ~0.6s. */
const W = Math.sqrt(90), Z = 13.3 / (2 * W), WD = W * Math.sqrt(1 - Z * Z), K = -(Z * W) / WD;
export const spring = (sec) =>
  sec <= 0 ? 0 : 1 + Math.exp(-Z * W * sec) * (-Math.cos(WD * sec) + K * Math.sin(WD * sec));

/** mulberry32 — a deterministic stream per seed. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

/* ------------------------------------------------------------
   Colour helpers — refinements read real computed values and
   interpolate between them, so the end state is the token.
   ------------------------------------------------------------ */
export function parseColor(str) {
  const m = /rgba?\(([^)]+)\)/.exec(str || "");
  if (!m) return [0, 0, 0, 0];
  const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
}
export const mixColor = (a, b, t) =>
  `rgba(${a.slice(0, 3).map((v, i) => Math.round(lerp(v, b[i], t))).join(", ")}, ${lerp(a[3], b[3], t).toFixed(3)})`;
export function hex(c) {
  const h = c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  return c[3] < 1 ? `#${h} · ${Math.round(c[3] * 100)}%` : `#${h}`;
}
function luminance([r, g, b]) {
  const ch = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}
/** WCAG contrast of a (possibly translucent) colour over an opaque background. */
export function contrast(fg, bg) {
  const over = fg.slice(0, 3).map((v, i) => lerp(bg[i], v, fg[3]));
  const [l1, l2] = [luminance(over), luminance(bg)].sort((a, b) => b - a);
  return (l1 + 0.05) / (l2 + 0.05);
}

/* ------------------------------------------------------------
   Clock — virtual time on the shared rAF loop. Tweens advance by
   frame delta × their token's rate, so a scene can be sped up
   mid-flight without any animation jumping.
   ------------------------------------------------------------ */
export class Cancelled extends Error {}

export class Token {
  constructor(rate = () => 1) {
    this.rate = rate;
    this.cancelled = false;
    this.hooks = new Set();
  }
  cancel() {
    if (this.cancelled) return;
    this.cancelled = true;
    for (const h of this.hooks) h();
    this.hooks.clear();
  }
}

export class Clock {
  constructor() {
    this.updaters = new Set();
    this.post = new Set();
    this.last = null;
    this.now = 0;
    this.onError = null;
    this.frame = this.frame.bind(this);
  }

  start() { this.last = null; addTick(this.frame); }
  stop() { removeTick(this.frame); this.updaters.clear(); }

  frame(stamp) {
    // a hidden tab or a long task must never fast-forward the build
    const dt = this.last === null ? 16 : clamp(stamp - this.last, 0, 64);
    this.last = stamp;
    this.now += dt;
    try {
      for (const u of [...this.updaters]) u(dt);
      for (const p of this.post) p(dt);
    } catch (err) {
      this.onError?.(err);
    }
  }

  /** Resolve after `dur` ms of token-time, calling fn(eased, raw) every frame. */
  tween(token, dur, fn, ease = EASE.out) {
    return new Promise((resolve, reject) => {
      if (token.cancelled) return reject(new Cancelled());
      let elapsed = 0;
      const abort = () => { this.updaters.delete(step); reject(new Cancelled()); };
      const step = (dt) => {
        elapsed += dt * token.rate();
        const p = dur <= 0 ? 1 : Math.min(1, elapsed / dur);
        fn?.(ease(p), p);
        if (p >= 1) {
          this.updaters.delete(step);
          token.hooks.delete(abort);
          resolve();
        }
      };
      token.hooks.add(abort);
      this.updaters.add(step);
    });
  }
}

/* ------------------------------------------------------------
   Overlay — the design-tool chrome. Lives in one fixed,
   contained layer above the page; never touches page layout.
   ------------------------------------------------------------ */
export function h(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}

const px = (n) => `${Math.round(n * 10) / 10}px`;

export class Box {
  constructor(layer, color, cls = "") {
    this.layer = layer;
    this.el = h("div", `bx-box ${cls}`);
    this.el.style.setProperty("--c", color);
    for (const c of ["tl", "tr", "bl", "br"]) this.el.append(h("i", `bx-hd is-${c}`));
    this.nameEl = null;
    this.dimEl = null;
    this.target = null;
    layer.root.append(this.el);
  }
  set(x, y, w, hgt) {
    const s = this.el.style;
    s.transform = `translate3d(${px(x)}, ${px(y)}, 0)`;
    s.width = px(Math.max(0, w));
    s.height = px(Math.max(0, hgt));
    // children are placed with translate off these, never with layout offsets,
    // so the chrome can't register as layout shift
    s.setProperty("--w", px(Math.max(0, w)));
    s.setProperty("--h", px(Math.max(0, hgt)));
    const top = y < 34;
    if (top !== this.atTop) { this.atTop = top; this.el.classList.toggle("is-top", top); }
    if (this.dimEl && this.autoDims) this.dims(`${Math.round(w)} × ${Math.round(hgt)}`);
    return this;
  }
  setRect(r) { return this.set(r.left, r.top, r.width, r.height); }
  dims(text, auto = false) {
    if (!this.dimEl) { this.dimEl = h("span", "bx-dim"); this.el.append(this.dimEl); }
    this.autoDims = auto;
    if (this.dimEl.textContent !== text) this.dimEl.textContent = text;
    return this;
  }
  name(text) {
    if (!this.nameEl) { this.nameEl = h("span", "bx-name"); this.el.append(this.nameEl); }
    this.nameEl.textContent = text;
    return this;
  }
  handles(on = true) { this.el.classList.toggle("has-handles", on); return this; }
  mode(cls, on = true) { this.el.classList.toggle(cls, on); return this; }
  /** Follow an element's live rect every frame (ghost frames, inspections). */
  track(el, pad = 0) { this.target = el; this.pad = pad; this.layer.tracked.add(this); return this; }
  sync() {
    if (!this.target?.isConnected) return;
    const r = this.target.getBoundingClientRect();
    const p = this.pad;
    this.set(r.left - p, r.top - p, r.width + p * 2, r.height + p * 2);
  }
  remove(fade = 0) {
    this.layer.tracked.delete(this);
    if (!fade) return this.el.remove();
    this.el.classList.add("is-leaving");
    setTimeout(() => this.el.remove(), fade);
  }
}

export class Layer {
  constructor() {
    this.root = h("div", "bx-layer");
    this.root.setAttribute("aria-hidden", "true");
    this.tracked = new Set();
    document.body.append(this.root);
  }
  box(color, cls) { return new Box(this, color, cls); }
  node(cls, color, text) {
    const el = h("div", cls, text);
    if (color) el.style.setProperty("--c", color);
    this.root.append(el);
    return el;
  }
  sync() { for (const b of this.tracked) b.sync(); }
  destroy() { this.tracked.clear(); this.root.remove(); }
}

export const place = (el, x, y) => { el.style.transform = `translate3d(${px(x)}, ${px(y)}, 0)`; };

/* ------------------------------------------------------------
   Agents — a cursor, a name tag and a position. Movement is a
   function of progress along an eased path toward a *live*
   target, so a cursor never jumps even while the page scrolls.
   ------------------------------------------------------------ */
const POINTERS = `
<g data-m="arrow"><path d="M2 2 L2 19.6 L6.6 15.3 L9.9 22.6 L13 21.3 L9.8 14.2 L16.2 14.2 Z" class="bx-fill"/></g>
<g data-m="text"><path d="M5 3.5h2.2c.9 0 1.5.4 1.8 1 .3-.6.9-1 1.8-1H13M9 4.6v14.8M5 20.5h2.2c.9 0 1.5-.4 1.8-1 .3.6.9 1 1.8 1H13" class="bx-stroke"/></g>
<g data-m="cross"><path d="M10 2.5v15M2.5 10h15" class="bx-stroke"/><circle cx="10" cy="10" r="2.2" class="bx-fill"/></g>
<g data-m="resize"><path d="M4 4l12 12M4 4h5.4M4 4v5.4M16 16h-5.4M16 16v-5.4" class="bx-stroke"/></g>`;

export class Agent {
  constructor(def, layer, index) {
    Object.assign(this, def);
    this.index = index;
    this.x = -60;
    this.y = -60;
    this.state = "away";           // away | idle | busy
    this.visible = false;
    this.idleSince = 0;
    this.el = layer.node("bx-agent", def.color);
    this.el.dataset.m = "arrow";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "bx-ptr");
    svg.innerHTML = POINTERS; // static markup, no page data
    this.tag = h("span", "bx-tag");
    this.tag.append(h("b", null, def.name), (this.verbEl = h("i")));
    this.el.append(svg, this.tag);
  }

  mode(m) { if (this.el.dataset.m !== m) this.el.dataset.m = m; }
  say(text = "") { if (this.verbEl.textContent !== text) this.verbEl.textContent = text; }
  down() { this.el.classList.add("is-down"); }
  up() { this.el.classList.remove("is-down"); }
  show(on) { this.visible = on; this.el.classList.toggle("is-on", on); }
  render() {
    place(this.el, this.x, this.y);
    // near the right edge the name tag flips to the cursor's left, never clipped
    const flip = this.x > document.documentElement.clientWidth - 170;
    if (flip !== this.flipped) { this.flipped = flip; this.el.classList.toggle("is-flip", flip); }
  }

  /** Travel time grows with √distance — short hops are quick, long ones unhurried. */
  async moveTo(ctx, target, { speed = 1, bow } = {}) {
    const sx = this.x, sy = this.y;
    const t0 = target();
    const dist = Math.hypot(t0.x - sx, t0.y - sy);
    if (dist < 0.5) return;
    const dur = Math.min(900, 170 + 300 * Math.sqrt(dist / 420)) / speed;
    // a gentle sideways bow — straight lines read as robotic, big arcs as playful
    const b = bow ?? (ctx.rand() - 0.5) * 0.26;
    await ctx.tween(dur, (g) => {
      const t = target();
      const dx = t.x - sx, dy = t.y - sy, H = Math.sin(Math.PI * g) * b;
      this.x = sx + dx * g - dy * H;
      this.y = sy + dy * g + dx * H;
    }, EASE.travel);
  }
}
