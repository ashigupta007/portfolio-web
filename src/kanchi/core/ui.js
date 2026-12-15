/** Small DOM + motion helpers shared by every scene. No dependencies. */

// The photo list (ids, sizes, placeholders, alt text) is private: main.js
// hands it over once /kanchi/app/data.json has loaded.
let photos = { photos: {} };
export function setPhotos(list) {
  photos = list && list.photos ? list : { photos: {} };
}

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** h("div.card#id", { attrs, on: {click}, style }, ...children) */
export function h(tag, props = {}, ...children) {
  const [, name = "div", rest = ""] = tag.match(/^([a-z0-9-]*)(.*)$/i) || [];
  const el = document.createElement(name || "div");
  for (const m of rest.matchAll(/([.#])([\w-]+)/g)) {
    if (m[1] === ".") el.classList.add(m[2]);
    else el.id = m[2];
  }
  if (props && (typeof props !== "object" || props instanceof Node || Array.isArray(props))) {
    children.unshift(props);
    props = {};
  }
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "on") for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === "style" && typeof v === "object") {
      for (const [prop, val] of Object.entries(v)) prop.startsWith("--") ? el.style.setProperty(prop, val) : (el.style[prop] = val);
    }
    else if (k === "html") el.innerHTML = v;
    else if (k === "text") el.textContent = v;
    else if (k === "cls") el.className += ` ${v}`;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(c));
  return el;
}

export function html(strings, ...values) {
  const t = document.createElement("template");
  t.innerHTML = String.raw({ raw: strings }, ...values).trim();
  return t.content.childElementCount === 1 ? t.content.firstElementChild : t.content;
}

export const wait = (ms) => new Promise((r) => setTimeout(r, reducedMotion() ? Math.min(ms, 60) : ms));
export const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/** Escape text for innerHTML interpolation. */
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/* -------------------------------------------------------------- photos */

export function photoInfo(id) {
  const p = photos.photos[id];
  if (!p) throw new Error(`unknown photo ${id}`);
  return p;
}

export function photoUrl(id, width = 960) {
  const p = photoInfo(id);
  const widths = Object.keys(p.files).map(Number).sort((a, b) => a - b);
  const w = widths.find((x) => x >= width) || widths[widths.length - 1];
  return `/kanchi/app/photos/${p.files[w]}`;
}

/**
 * <div.photo> with a blurred inline placeholder, responsive srcset and lazy
 * loading. `sizes` follows the <img sizes> syntax.
 */
export function photo(id, { sizes = "100vw", cls = "", alt, eager = false, position } = {}) {
  const p = photoInfo(id);
  const srcset = Object.entries(p.files).map(([w, f]) => `/kanchi/app/photos/${f} ${w}w`).join(", ");
  const lq = h("img.ph-lq", { src: p.lqip, alt: "", "aria-hidden": "true" });
  const hq = h("img.ph-hq", {
    srcset, sizes, alt: alt ?? p.alt, width: p.w, height: p.h,
    loading: eager ? "eager" : "lazy", decoding: "async", draggable: "false",
  });
  if (position) hq.style.objectPosition = lq.style.objectPosition = position;
  const box = h(`div.photo${cls ? "." + cls.split(" ").join(".") : ""}`, {}, lq, hq);
  const done = () => { hq.classList.add("ok"); setTimeout(() => lq.remove(), 900); };
  if (hq.complete && hq.naturalWidth) done();
  else hq.addEventListener("load", done, { once: true });
  return box;
}

export function preloadPhoto(id, width = 960) {
  const img = new Image();
  img.decoding = "async";
  img.src = photoUrl(id, width);
  return img.decode?.().catch(() => {}) ?? Promise.resolve();
}

/* ------------------------------------------------------------- effects */

export function haptic(pattern = 12) {
  try { navigator.vibrate?.(pattern); } catch { /* unsupported */ }
}

/**
 * Lightweight confetti on a canvas overlay inside `host`. Returns a stop fn.
 * Kept deliberately small (≤ 90 pieces) so it stays smooth on older phones.
 */
export function confetti(host, { count = 70, colors = ["#b3263e", "#f4d6d6", "#c9a35b", "#bca6da", "#fffaf3"], shapes = ["rect", "heart"], duration = 3800, origin = null } = {}) {
  if (reducedMotion()) return () => {};
  const c = h("canvas", { "aria-hidden": "true", style: { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: 45 } });
  host.append(c);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = (c.width = host.clientWidth * dpr);
  const H = (c.height = host.clientHeight * dpr);
  const ctx = c.getContext("2d");
  const ox = origin ? origin.x * dpr : W / 2;
  const oy = origin ? origin.y * dpr : H * 0.35;
  const parts = Array.from({ length: count }, () => ({
    x: origin ? ox : Math.random() * W,
    y: origin ? oy : -20 * dpr - Math.random() * H * 0.3,
    vx: origin ? (Math.random() - 0.5) * 9 * dpr : (Math.random() - 0.5) * 1.4 * dpr,
    vy: origin ? (-4 - Math.random() * 7) * dpr : (1.2 + Math.random() * 2) * dpr,
    r: (4 + Math.random() * 5) * dpr,
    a: Math.random() * Math.PI,
    va: (Math.random() - 0.5) * 0.2,
    color: colors[(Math.random() * colors.length) | 0],
    shape: shapes[(Math.random() * shapes.length) | 0],
  }));
  const start = performance.now();
  let raf = 0;
  const heart = (r) => {
    ctx.beginPath();
    ctx.moveTo(0, r * 0.35);
    ctx.bezierCurveTo(-r, -r * 0.35, -r * 0.45, -r, 0, -r * 0.45);
    ctx.bezierCurveTo(r * 0.45, -r, r, -r * 0.35, 0, r * 0.35);
    ctx.fill();
  };
  const tick = (t) => {
    const k = (t - start) / duration;
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = k > 0.75 ? Math.max(0, 1 - (k - 0.75) / 0.25) : 1;
    for (const p of parts) {
      p.vy += 0.09 * dpr;
      p.vx *= 0.99;
      p.x += p.vx + Math.sin(t / 400 + p.r) * 0.4;
      p.y += Math.min(p.vy, 4.5 * dpr);
      p.a += p.va;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      ctx.fillStyle = p.color;
      if (p.shape === "heart") heart(p.r);
      else ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
      ctx.restore();
    }
    if (k < 1) raf = requestAnimationFrame(tick);
    else c.remove();
  };
  raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); c.remove(); };
}

/** Floating hearts from a point (used by hugs, kisses, easter eggs). */
export function heartBurst(host, x, y, n = 8, color = "#d6455d") {
  if (reducedMotion()) n = Math.min(n, 2);
  for (let i = 0; i < n; i++) {
    const s = 10 + Math.random() * 14;
    const el = h("span", {
      "aria-hidden": "true",
      html: `<svg viewBox="-12 -12 24 24" width="${s}" height="${s}"><path d="M0 4.2 C-12 -4.2 -5.4 -12 0 -5.4 C5.4 -12 12 -4.2 0 4.2Z" fill="${color}"/></svg>`,
      style: { position: "absolute", left: `${x}px`, top: `${y}px`, zIndex: 44, pointerEvents: "none" },
    });
    host.append(el);
    const dx = (Math.random() - 0.5) * 140;
    const dy = -80 - Math.random() * 120;
    el.animate(
      [{ transform: "translate(-50%,-50%) scale(.3)", opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(${dx / 6}deg)`, opacity: 0 }],
      { duration: 1300 + Math.random() * 700, easing: "cubic-bezier(.16,1,.3,1)", delay: i * 45 },
    ).finished.then(() => el.remove(), () => el.remove());
  }
}

/** Reveal `.rise` / `.ink-line` children one after another. */
export async function stagger(els, gap = 140, cls = "in") {
  for (const el of els) {
    el.classList.add(cls);
    await wait(gap);
  }
}

export function fmtDate(ms, opts = { day: "numeric", month: "long", year: "numeric" }) {
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...opts }).format(new Date(ms));
}
