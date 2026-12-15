/**
 * 06 · Emergency hug. Ashish waits with his arms open; press and hold and he
 * closes them around you, squeezing harder the longer you hold. At full
 * squeeze, two big arms wrap the whole screen. Refills unlimited.
 */
import { ashish, PALETTE, svg } from "../art/characters.js";
import { hold } from "../core/gesture.js";
import { h, heartBurst, wait } from "../core/ui.js";
import css from "./hug.css?inline";

export { css };

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const STAGE_AT = [0.02, 0.32, 0.68, 0.97];

function figure(p) {
  const a = ease(Math.min(1, p / 0.62));
  const arm = [Math.round(lerp(112, -8, a)), Math.round(lerp(0, -100, a))];
  const face = p >= 0.97 ? { eyes: "hearts", mouth: "grin", blush: true }
    : p > 0.34 ? { eyes: "closed", mouth: "smile", blush: true }
      : { eyes: "happy", mouth: "grin", blush: p > 0.1 };
  return { key: `${arm}|${face.eyes}|${face.blush}`, html: svg(ashish({ arms: { l: arm, r: arm }, ...face }), { pad: 14, label: "Ashish, arms open for a hug" }) };
}

// one big arm (sleeve → hand) reaching in from the screen edge
const BIG_ARM = `<svg viewBox="0 0 300 92" aria-hidden="true" preserveAspectRatio="xMaxYMid meet">
  <path d="M-40 16 H196 a30 30 0 0 1 0 60 H-40Z" fill="${PALETTE.polo}"/>
  <path d="M-40 62 H214 a30 30 0 0 1 -18 14 H-40Z" fill="${PALETTE.poloShade}" opacity=".7"/>
  <path d="M190 18 v56" stroke="${PALETTE.poloShade}" stroke-width="3" opacity=".6"/>
  <rect x="190" y="26" width="68" height="42" rx="21" fill="${PALETTE.skinA}"/>
  <path d="M244 24 C262 14 290 20 294 42 C298 62 282 74 262 72 C250 71 244 64 244 56Z" fill="${PALETTE.skinA}"/>
  <path d="M250 22 C256 10 272 10 276 18" stroke="${PALETTE.skinA}" stroke-width="11" stroke-linecap="round" fill="none"/>
  <path d="M266 40 h22 M266 50 h24 M264 60 h20" stroke="${PALETTE.skinAShade}" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
</svg>`;

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const stages = c.stages || [];
  const him = h("div.hg-him");
  const glow = h("div.hg-glow", { "aria-hidden": "true" });
  const status = h("p.hg-status", { role: "status", "aria-live": "polite" });
  const lean = h("div.hg-lean", {}, him);
  const stage = h("div.hg-stage", {}, glow, lean);
  const fill = h("span.hg-fill");
  const meter = h("div.hg-meter", { "aria-hidden": "true" }, fill, ...STAGE_AT.slice(1).map((t) => h("i.hg-tick", { style: { left: `${t * 100}%` } })));
  const ring = h("span.hg-ring", { "aria-hidden": "true" });
  const btn = h("button.hg-btn", { type: "button", "aria-label": c.hint }, ring, h("span.hg-heart", { "aria-hidden": "true", html: '<svg viewBox="-12 -12 24 24"><path d="M0 7 C-14 -3 -7 -13 0 -5.5 C7 -13 14 -3 0 7Z" fill="currentColor"/></svg>' }));
  const btnLabel = h("span.hg-btnlabel", { text: c.hint, "aria-hidden": "true" });
  const zone = h("div.hg-zone", {}, stage, status, meter, h("div.hg-btnrow", {}, btn, btnLabel));
  const instant = h("button.k-link.hg-instant", { type: "button", text: c.tapInstead });
  const doneBox = h("div.hg-done", { hidden: true }, h("p.k-hand", { text: c.done }), h("button.k-btn.small.ghost", { type: "button", text: c.again }));
  const ui = h("div.hg-ui", {}, instant, doneBox);
  const inner = h("div.scene-inner.hg", { "data-noegg": "" },
    h("header.hg-head", {}, h("span.k-eyebrow", { text: c.eyebrow }), h("h2.k-title", { text: c.title }), h("p.k-sub", { text: c.line })),
    zone, ui);
  const arms = h("div.hg-arms", { "aria-hidden": "true", "data-noegg": "" }, h("div.hg-arm.l", { html: BIG_ARM }), h("div.hg-arm.r", { html: BIG_ARM }));
  const motion = (n) => (ctx.reduced ? 1 : n);
  el.append(inner, arms);

  let lastKey = "";
  let stageIdx = -1;
  let hugs = 0;
  let round = null;

  function render(p) {
    const f = figure(p);
    if (f.key !== lastKey) { him.innerHTML = f.html; lastKey = f.key; }
    him.style.transform = `translateY(${p * 4}%) scale(${1 + p * 0.16})`;
    glow.style.opacity = String(0.25 + p * 0.75);
    fill.style.transform = `scaleX(${p})`;
    ring.style.setProperty("--p", String(p));
    let idx = -1;
    STAGE_AT.forEach((t, i) => { if (p >= t) idx = i; });
    if (idx !== stageIdx) {
      if (idx > stageIdx && idx >= 0) {
        ctx.haptic([[8], [14], [24], [30, 30, 60]][idx]);
        if (idx === 3) meter.animate([{ transform: "translateX(0)" }, { transform: "translateX(-3px)" }, { transform: "translateX(3px)" }, { transform: "translateX(0)" }], { duration: 220, iterations: 2 });
      }
      stageIdx = idx;
      status.textContent = idx >= 0 ? stages[idx] || "" : "";
      status.classList.toggle("on", idx >= 0);
      status.classList.toggle("max", idx === 3);
    }
    inner.classList.toggle("squeezing", p > 0.68);
  }

  function arm() {
    round?.abort();
    round = new AbortController();
    signal.addEventListener("abort", () => round.abort(), { once: true });
    return hold(zone, {
      ms: 2200,
      signal: round.signal,
      onStart: () => { ctx.sfx("tap"); zone.classList.add("holding"); },
      onProgress: (p) => { render(p); if (p === 0) zone.classList.remove("holding"); },
      onDone: () => delivered(),
    });
  }
  let holder = arm();
  render(0);

  zone.addEventListener("pointerup", () => zone.classList.remove("holding"), { signal });

  instant.addEventListener("click", () => {
    // non-hold alternative: glide the hug to full on its own
    instant.disabled = true;
    const t0 = performance.now();
    const stop = ctx.loop((t) => {
      const p = Math.min(1, (t - t0) / (ctx.reduced ? 300 : 1500));
      render(p);
      if (p >= 1) { stop?.(); holder.finish(); }
    });
  }, { signal });

  async function delivered() {
    hugs += 1;
    zone.classList.remove("holding");
    instant.hidden = true;
    render(1);
    ctx.sfx("heart");
    ctx.haptic([20, 40, 20, 40, 70]);
    // he leans in through the screen… and the screen gets hugged
    const r = him.getBoundingClientRect();
    await lean.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(8%) scale(1.9)", opacity: 0 }], { duration: motion(520), easing: "cubic-bezier(.5,0,.75,0)", fill: "forwards" }).finished.catch(() => {});
    arms.classList.add("in");
    inner.classList.add("hugged");
    heartBurst(ctx.stage, r.left + r.width / 2, r.top + r.height * 0.45, 9);
    await wait(2400);
    if (signal.aborted) return;
    arms.classList.remove("in");
    inner.classList.remove("hugged");
    await wait(350);
    await lean.animate([{ transform: "scale(.7)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: motion(650), easing: "cubic-bezier(.34,1.56,.64,1)", fill: "forwards" }).finished.catch(() => {});
    lean.getAnimations().forEach((a) => a.cancel());
    doneBox.hidden = false;
    doneBox.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 600, easing: "cubic-bezier(.16,1,.3,1)" });
    if (hugs === 1) ctx.done({ label: "Hug received" });
  }

  doneBox.querySelector("button").addEventListener("click", async () => {
    doneBox.hidden = true;
    ctx.sfx("pop");
    // arms ease back open, ready for a refill
    const t0 = performance.now();
    await new Promise((res) => {
      const stop = ctx.loop((t) => {
        const p = 1 - Math.min(1, (t - t0) / (ctx.reduced ? 1 : 700));
        render(p);
        if (p <= 0) { stop?.(); res(); }
      });
    });
    instant.hidden = false;
    instant.disabled = false;
    stageIdx = -1;
    render(0);
    holder = arm();
  }, { signal });

  return () => round?.abort();
}
