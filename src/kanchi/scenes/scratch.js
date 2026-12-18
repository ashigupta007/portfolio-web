/**
 * 09 · Kanchi's birthday scratch card. A printed ticket with gold-foil
 * panels; scratch each with a finger (canvas, destination-out) or reveal
 * them all with one tap. Only rewards Ashish has approved are shown to her;
 * in preview, pending ones are outlined. Revealed panels stay revealed.
 */
import { h, heartBurst } from "../core/ui.js";
import css from "./scratch.css?inline";

export { css };

const BRUSH = 19;
const CLEAR_AT = 0.55;

function drawFoil(g, w, h, seed) {
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#c99a42");
  grad.addColorStop(0.35, "#f1d896");
  grad.addColorStop(0.55, "#d7ae5c");
  grad.addColorStop(0.8, "#f4e1a8");
  grad.addColorStop(1, "#bf8f3a");
  g.globalCompositeOperation = "source-over";
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  // diagonal sheen
  g.save();
  g.globalAlpha = 0.18;
  g.strokeStyle = "#fff8e2";
  g.lineWidth = 10;
  for (let x = -h; x < w + h; x += 34) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke(); }
  g.restore();
  // glitter
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < (w * h) / 140; i++) {
    g.fillStyle = rnd() > 0.5 ? "rgba(255,250,230,.55)" : "rgba(150,105,35,.25)";
    g.fillRect(rnd() * w, rnd() * h, 1.2, 1.2);
  }
  // engraved heart + label
  g.save();
  g.translate(w / 2, h / 2 - 8);
  g.fillStyle = "rgba(120, 80, 25, .35)";
  g.beginPath();
  const s = 11;
  g.moveTo(0, s * 0.62);
  g.bezierCurveTo(-s * 1.25, -s * 0.12, -s * 0.55, -s * 1.05, 0, -s * 0.42);
  g.bezierCurveTo(s * 0.55, -s * 1.05, s * 1.25, -s * 0.12, 0, s * 0.62);
  g.fill();
  g.restore();
  g.fillStyle = "rgba(110, 72, 20, .55)";
  g.font = '600 10px "Fraunces", Georgia, serif';
  g.textAlign = "center";
  g.fillText("S C R A T C H", w / 2, h / 2 + 20);
}

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const rewards = ctx.approved(c.rewards || []);
  const saved = new Set(ctx.state.get("revealed", []));
  const panels = [];

  const grid = h(`div.sc-grid.n${Math.min(rewards.length, 4)}`);
  if (rewards.some((r) => r.pending)) grid.classList.add("has-pending");
  const footer = h("p.sc-footer", { text: c.footer, hidden: true });
  const copyNote = c.copyNote ? h("p.sc-copynote.k-hand", { text: c.copyNote, hidden: true }) : null;
  const revealAll = h("button.k-link.sc-all", { type: "button", text: c.revealAll });
  const hint = h("p.sc-hint", { text: c.hint });
  const ticket = h("div.sc-ticket", {},
    h("div.sc-top", {}, h("span.k-eyebrow", { text: c.eyebrow }), h("h2.sc-title", { text: c.title })),
    grid, footer, copyNote);
  el.append(h("div.scene-inner.sc", {}, ticket, h("div.sc-actions", {}, hint, revealAll)));

  let done = false;
  let lastSfx = 0;

  // what she scratches goes to Ashish as one note ("reveal all" = one note, not four)
  const won = [];
  let wonTimer = 0;
  const sendWon = () => {
    clearTimeout(wonTimer);
    if (won.length) ctx.reply("reward", { items: won.splice(0) });
  };
  signal.addEventListener("abort", sendWon);

  rewards.forEach((rw, i) => {
    const text = h("p.sc-prize", { text: rw.text, "aria-hidden": "true" });
    const canvas = h("canvas.sc-foil", { "aria-hidden": "true" });
    const panel = h(`div.sc-panel${rw.pending ? ".needs-approval" : ""}`, {
      role: "button",
      tabindex: "0",
      "aria-label": `${c.hint} — ${i + 1}/${rewards.length}`,
    }, h("span.sc-heart", { "aria-hidden": "true", html: '<svg viewBox="-12 -12 24 24"><path d="M0 7 C-14 -3 -7 -13 0 -5.5 C7 -13 14 -3 0 7Z" fill="currentColor"/></svg>' }), text, canvas);
    grid.append(panel);
    const p = { i, panel, canvas, text, g: canvas.getContext("2d", { willReadFrequently: true }), revealed: false, last: null, dpr: 1, checkAt: 0 };
    panels.push(p);
    if (saved.has(i)) reveal(p, { quiet: true });
  });

  function paint(p) {
    if (p.revealed) return;
    const r = p.panel.getBoundingClientRect();
    if (!r.width) return;
    p.dpr = Math.min(devicePixelRatio || 1, 2);
    p.canvas.width = Math.round(r.width * p.dpr);
    p.canvas.height = Math.round(r.height * p.dpr);
    p.g.setTransform(p.dpr, 0, 0, p.dpr, 0, 0);
    drawFoil(p.g, r.width, r.height, p.i + 1);
  }
  requestAnimationFrame(() => panels.forEach(paint));
  let lastW = 0;
  ctx.onResize((r) => {
    if (Math.abs(r.width - lastW) < 2) return;
    lastW = r.width;
    panels.forEach(paint);
  });

  function cleared(p) {
    const { width, height } = p.canvas;
    if (!width) return 0;
    const data = p.g.getImageData(0, 0, width, height).data;
    let clear = 0;
    let n = 0;
    const step = 6;
    for (let y = step / 2; y < height; y += step) {
      for (let x = step / 2; x < width; x += step) {
        n += 1;
        if (data[(((y | 0) * width + (x | 0)) << 2) + 3] < 40) clear += 1;
      }
    }
    return n ? clear / n : 0;
  }

  function scratchTo(p, x, y) {
    const g = p.g;
    g.globalCompositeOperation = "destination-out";
    g.lineCap = "round";
    g.lineJoin = "round";
    g.lineWidth = BRUSH * 2;
    g.beginPath();
    if (p.last) g.moveTo(p.last.x, p.last.y);
    else g.moveTo(x - 0.1, y);
    g.lineTo(x, y);
    g.stroke();
    p.last = { x, y };
    const now = performance.now();
    if (now - lastSfx > 140) { ctx.sfx("paper"); lastSfx = now; }
    if (now > p.checkAt) {
      p.checkAt = now + 180;
      if (cleared(p) > CLEAR_AT) reveal(p);
    }
  }

  function reveal(p, { quiet = false } = {}) {
    if (p.revealed) return;
    p.revealed = true;
    p.panel.classList.add("revealed");
    p.text.removeAttribute("aria-hidden");
    p.panel.setAttribute("aria-label", p.text.textContent);
    p.panel.removeAttribute("tabindex");
    p.panel.setAttribute("role", "note");
    saved.add(p.i);
    ctx.state.set("revealed", [...saved]);
    if (!quiet) {
      won.push(rewards[p.i].text);
      clearTimeout(wonTimer);
      wonTimer = setTimeout(sendWon, 2000);
      ctx.sfx("sparkle");
      ctx.haptic([8, 30, 12]);
      const r = p.panel.getBoundingClientRect();
      heartBurst(ctx.stage, r.left + r.width / 2, r.top + r.height / 2, 5);
      p.text.animate([{ transform: "scale(.94)", opacity: 0.6 }, { transform: "scale(1.04)", opacity: 1, offset: 0.6 }, { transform: "none", opacity: 1 }], { duration: 520, easing: "ease-out" });
    }
    check(quiet);
  }

  function check(quiet) {
    if (done || !panels.every((p) => p.revealed)) return;
    done = true;
    revealAll.hidden = true;
    hint.hidden = true;
    footer.hidden = false;
    if (copyNote) copyNote.hidden = false;
    if (!quiet) {
      copyNote?.animate([{ opacity: 0 }, { opacity: 0.85 }], { duration: 600, delay: 900, easing: "ease-out", fill: "both" });
      footer.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 600, delay: 300, easing: "ease-out", fill: "both" });
      ctx.sfx("success");
    }
    ctx.done();
  }

  panels.forEach((p) => {
    const pos = (e) => {
      const r = p.panel.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    let down = false;
    p.panel.addEventListener("pointerdown", (e) => {
      if (p.revealed) return;
      e.preventDefault();
      down = true;
      p.last = null;
      p.panel.setPointerCapture?.(e.pointerId);
      const { x, y } = pos(e);
      scratchTo(p, x, y);
    }, { signal });
    p.panel.addEventListener("pointermove", (e) => {
      if (!down || p.revealed) return;
      const evs = e.getCoalescedEvents?.() || [e];
      for (const ev of evs) { const { x, y } = pos(ev); scratchTo(p, x, y); }
    }, { signal });
    const up = () => {
      if (!down) return;
      down = false;
      p.last = null;
      if (!p.revealed && cleared(p) > CLEAR_AT) reveal(p);
    };
    p.panel.addEventListener("pointerup", up, { signal });
    p.panel.addEventListener("pointercancel", up, { signal });
    p.panel.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); reveal(p); }
    }, { signal });
  });

  revealAll.addEventListener("click", () => {
    panels.filter((p) => !p.revealed).forEach((p, k) => ctx.later(() => reveal(p), k * 260));
  }, { signal });

  if (!rewards.length) ctx.done({ quiet: true });
}
