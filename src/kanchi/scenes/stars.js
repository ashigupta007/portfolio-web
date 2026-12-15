/**
 * 28 · A thousand little stars. A quiet night sky; nine bright stars each
 * hold a wish for her. As she finds them, constellation lines draw between
 * neighbours until a heart hangs in the sky — then one last sentence.
 * The moon keeps a goodnight secret.
 */
import { esc, h, wait } from "../core/ui.js";
import css from "./stars.css?inline";

export { css };

// The classic parametric heart, traced densely from the bottom tip.
function heartCurve(steps = 360) {
  const out = [];
  for (let s = 0; s <= steps; s++) {
    const t = Math.PI + (s / steps) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    out.push({ x: x / 17, y: -y / 17 + 0.12 });
  }
  return out;
}

// n stars spaced evenly along the outline (by length, so none crowd the tip)
function heartPoints(curve, n) {
  const acc = [0];
  for (let i = 1; i < curve.length; i++) acc.push(acc[i - 1] + Math.hypot(curve[i].x - curve[i - 1].x, curve[i].y - curve[i - 1].y));
  const total = acc[acc.length - 1];
  return Array.from({ length: n }, (_, k) => {
    const want = (k / n) * total;
    let i = acc.findIndex((a) => a >= want);
    if (i < 0) i = curve.length - 1;
    return { ...curve[i] };
  });
}

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const wishes = c.wishes;
  const N = wishes.length;
  const canvas = h("canvas.st-sky", { "aria-hidden": "true" });
  const moon = h("button.st-moon", { type: "button", "aria-label": c.moonLabel, "data-noegg": "",
    html: `<svg viewBox="0 0 60 60"><defs><radialGradient id="mg" cx=".4" cy=".4" r=".7"><stop offset="0" stop-color="#fff8e4"/><stop offset="1" stop-color="#f1dfb4"/></radialGradient></defs><circle cx="30" cy="30" r="22" fill="url(#mg)"/><circle cx="40" cy="24" r="19" fill="#141634"/><circle cx="20" cy="36" r="2.2" fill="#e6d3a5" opacity=".6"/><circle cx="16" cy="25" r="1.4" fill="#e6d3a5" opacity=".5"/></svg>` });
  const head = h("div.st-head", { html: `<span class="k-eyebrow">${esc(c.eyebrow)}</span><p class="k-sub">${esc(c.intro)}</p>` });
  const msg = h("p.st-msg", { "aria-live": "polite" });
  const counter = h("span.st-count.k-eyebrow");
  const final = h("p.st-final");
  const hits = h("div.st-hits");
  el.append(canvas, moon, head, hits, msg, counter, final);

  const found = new Set(ctx.state.get("found", []));
  const curve = heartCurve();
  const pts = heartPoints(curve, N);
  let W = 0, H = 0, dpr = 1, unit = 1, cx = 0, cy = 0;
  let bg = [];
  const lines = []; // {a, b, t0}
  const g = canvas.getContext("2d");
  const buttons = [];
  let complete = false;
  let completeAt = 0;
  let shooting = null;

  function layout() {
    const r = el.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    // fit the heart between the heading and the words that appear beneath it
    const hb = head.getBoundingClientRect();
    const top = Math.max(hb.bottom - r.top, 120) + 18;
    const bottom = H - Math.max(250, H * 0.3);
    unit = Math.max(70, Math.min(W * 0.4, (bottom - top) / 1.8));
    cx = W / 2;
    cy = (top + bottom) / 2 - 0.275 * unit;
    if (!bg.length || bg.w !== Math.round(W)) {
      const count = Math.round(Math.min(220, (W * H) / 2600));
      bg = Array.from({ length: count }, () => ({ x: Math.random() * W, y: Math.random() * H * 0.96, r: Math.random() ** 2.4 * 1.5 + 0.3, p: Math.random() * 6.28, s: 0.6 + Math.random() * 1.6 }));
      bg.w = Math.round(W);
    }
    pts.forEach((p, i) => {
      const b = buttons[i];
      if (!b) return;
      b.style.left = `${cx + p.x * unit}px`;
      b.style.top = `${cy + p.y * unit}px`;
    });
  }

  pts.forEach((p, i) => {
    const b = h("button.st-star", { type: "button", "aria-label": `${c.eyebrow} ${i + 1}`, "data-noegg": "" });
    b.addEventListener("click", () => discover(i), { signal });
    hits.append(b);
    buttons.push(b);
  });

  function neighboursFound(i) {
    for (const j of [(i + 1) % N, (i - 1 + N) % N]) {
      if (found.has(j) && !lines.some((l) => (l.a === i && l.b === j) || (l.a === j && l.b === i))) {
        lines.push({ a: i, b: j, t0: performance.now() });
      }
    }
  }

  function discover(i, quiet = false) {
    if (found.has(i) && !quiet) {
      showMsg(wishes[i]);
      return;
    }
    found.add(i);
    buttons[i].classList.add("on");
    neighboursFound(i);
    if (!quiet) {
      ctx.state.set("found", [...found]);
      ctx.sfx("heart");
      ctx.haptic(10);
      showMsg(wishes[i]);
    }
    counter.textContent = c.found.replace("{n}", found.size).replace("{total}", N);
    if (found.size === N && !complete) finish(quiet);
  }

  let msgTimer = 0;
  function showMsg(text) {
    msg.classList.remove("in");
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => { msg.textContent = text; msg.classList.add("in"); }, 180);
  }

  async function finish(quiet) {
    complete = true;
    completeAt = performance.now();
    if (!quiet) {
      await wait(2600);
      if (!ctx.isActive()) return;
      ctx.sfx("success");
    }
    msg.classList.remove("in");
    head.classList.add("dim");
    el.classList.add("complete");
    final.textContent = c.final;
    ctx.later(() => final.classList.add("in"), quiet ? 100 : 900);
    ctx.later(() => ctx.done({ label: c.next }), quiet ? 300 : 3200);
  }

  moon.addEventListener("click", (e) => {
    ctx.sfx("chime");
    moon.classList.add("glow");
    ctx.egg("moon", { x: e.clientX, y: e.clientY });
  }, { signal });

  // a tap anywhere else makes the nearest little star wink
  canvas.addEventListener("pointerdown", (e) => {
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, bd = 1e9;
    for (const s of bg) { const d = (s.x - x) ** 2 + (s.y - y) ** 2; if (d < bd) { bd = d; best = s; } }
    if (best && bd < 2500) { best.boost = performance.now(); ctx.sfx("tap"); }
  }, { signal });

  function draw(t) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const calm = ctx.reduced ? 0 : 1;
    for (const s of bg) {
      const boost = s.boost ? Math.max(0, 1 - (t - s.boost) / 900) : 0;
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.p + (t / 1000) * s.s * calm));
      g.globalAlpha = Math.min(1, a * 0.8 + boost);
      g.fillStyle = "#fff6e0";
      g.beginPath();
      g.arc(s.x, s.y, s.r + boost * 2.2, 0, 6.283);
      g.fill();
    }
    // constellation lines
    g.lineCap = "round";
    for (const l of lines) {
      const k = Math.min(1, (t - l.t0) / 900);
      const A = pts[l.a], B = pts[l.b];
      const ax = cx + A.x * unit, ay = cy + A.y * unit, bx = cx + B.x * unit, by = cy + B.y * unit;
      g.globalAlpha = complete ? Math.max(0.12, 0.55 - (t - completeAt) / 3000) : 0.55;
      g.strokeStyle = "#e8dcff";
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(ax + (bx - ax) * k, ay + (by - ay) * k);
      g.stroke();
    }
    // the wish stars
    pts.forEach((p, i) => {
      const x = cx + p.x * unit, y = cy + p.y * unit;
      const on = found.has(i);
      const pulse = 0.5 + 0.5 * Math.sin(t / 700 + i);
      const r = on ? 4.2 : 2.6 + pulse * 1.1 * calm;
      const gr = r * (on ? 7 : 5) * Math.max(0.65, Math.min(1, unit / 150));
      const glow = g.createRadialGradient(x, y, 0, x, y, gr);
      glow.addColorStop(0, on ? "rgba(255,226,180,.9)" : "rgba(230,220,255,.55)");
      glow.addColorStop(1, "rgba(255,226,180,0)");
      g.globalAlpha = 1;
      g.fillStyle = glow;
      g.beginPath(); g.arc(x, y, gr, 0, 6.283); g.fill();
      g.fillStyle = on ? "#fff3d6" : "#f4efff";
      g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    });
    // completed heart: the outline draws itself through every star, then a soft bloom
    if (complete) {
      const k = Math.min(1, (t - completeAt) / 2400);
      const upto = Math.max(1, Math.round(curve.length * (ctx.reduced ? 1 : k)));
      g.globalAlpha = 0.85;
      g.strokeStyle = "#ffc9b0";
      g.lineWidth = 1.6;
      g.shadowColor = "rgba(255,190,170,.8)";
      g.shadowBlur = 10;
      g.beginPath();
      curve.slice(0, upto).forEach((q, j) => (j ? g.lineTo : g.moveTo).call(g, cx + q.x * unit, cy + q.y * unit));
      g.stroke();
      g.shadowBlur = 0;
      const grd = g.createRadialGradient(cx, cy, 0, cx, cy, unit * 1.4);
      grd.addColorStop(0, `rgba(255,160,170,${0.16 * k})`);
      grd.addColorStop(1, "rgba(255,160,170,0)");
      g.globalAlpha = 1;
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
    }
    // an occasional shooting star
    if (calm) {
      if (!shooting && Math.random() < 0.0025) shooting = { x: Math.random() * W * 0.7, y: Math.random() * H * 0.3, t0: t };
      if (shooting) {
        const k = (t - shooting.t0) / 900;
        if (k > 1) shooting = null;
        else {
          const x = shooting.x + k * 220, y = shooting.y + k * 90;
          const tail = g.createLinearGradient(x - 90, y - 37, x, y);
          tail.addColorStop(0, "rgba(255,246,224,0)");
          tail.addColorStop(1, `rgba(255,246,224,${0.9 * (1 - k)})`);
          g.strokeStyle = tail; g.lineWidth = 1.6; g.globalAlpha = 1;
          g.beginPath(); g.moveTo(x - 90, y - 37); g.lineTo(x, y); g.stroke();
        }
      }
    }
  }

  layout();
  ctx.onResize(layout);
  ctx.loop((t) => draw(t));
  // restore anything found on a previous visit
  [...found].forEach((i) => discover(i, true));
  counter.textContent = c.found.replace("{n}", found.size).replace("{total}", N);
  await wait(200);
  head.classList.add("in");
}
