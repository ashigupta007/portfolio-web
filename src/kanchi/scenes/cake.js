/**
 * 04 · Make a wish. Light the candles (tap near each, or "light them all"),
 * hold to wish, blow them out into the mic (analysed locally, never
 * recorded) or with a tap, then cut a slice to find the note inside.
 */
import { hold, drag } from "../core/gesture.js";
import { esc, h, heartBurst, wait } from "../core/ui.js";
import css from "./cake.css?inline";

export { css };

const CANDLES = [
  { x: 92, y: 160 }, { x: 117, y: 146 }, { x: 141, y: 139 }, { x: 176, y: 139 }, { x: 211, y: 152 },
];
const NS = "http://www.w3.org/2000/svg";

function drips() {
  // a scalloped icing edge along the front of the top ellipse
  let d = "M62 150";
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const x = 62 + (176 * i) / n;
    const y = 150 + 20 * Math.sqrt(Math.max(0, 1 - ((x - 150) / 88) ** 2));
    const len = [10, 22, 8, 16, 26, 9, 18, 12, 24, 8, 20, 14, 10, 22, 8][i];
    if (i === 0) { d += ` L${x} ${y}`; continue; }
    const px = 62 + (176 * (i - 0.5)) / n;
    const py = 150 + 20 * Math.sqrt(Math.max(0, 1 - ((px - 150) / 88) ** 2));
    d += ` Q${px - 3} ${py + len} ${px} ${py + len} Q${px + 3} ${py + len} ${x} ${y}`;
  }
  d += " L238 150 A88 20 0 0 0 62 150 Z";
  return d;
}

function pearls() {
  let s = "";
  for (let i = 0; i <= 22; i++) {
    const x = 64 + (172 * i) / 22;
    const y = 252 + 16 * Math.sqrt(Math.max(0, 1 - ((x - 150) / 88) ** 2));
    s += `<circle cx="${x.toFixed(1)}" cy="${(y - 2).toFixed(1)}" r="4.4" fill="#fffaf2"/><circle cx="${(x - 1.3).toFixed(1)}" cy="${(y - 3.4).toFixed(1)}" r="1.3" fill="#fff" opacity=".9"/>`;
  }
  return s;
}

function candle(c, i) {
  return `<g class="ck-candle" data-i="${i}">
    <rect x="${c.x - 3.6}" y="${c.y - 46}" width="7.2" height="46" rx="2.4" fill="url(#ck-stripe)"/>
    <rect x="${c.x - 3.6}" y="${c.y - 46}" width="2.4" height="46" rx="1" fill="#fff" opacity=".35"/>
    <path d="M${c.x} ${c.y - 46} q1.4 -3 0 -6" stroke="#3a2328" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    <g class="ck-flamewrap" transform="translate(${c.x} ${c.y - 51})">
      <g class="ck-lean">
        <circle class="ck-glow" r="22" fill="url(#ck-glowg)"/>
        <path class="ck-flame" d="M0 0 C-6 -4 -6 -12 0 -22 C6 -12 6 -4 0 0Z" fill="url(#ck-flameg)"/>
        <ellipse class="ck-core" cx="0" cy="-4" rx="2" ry="3.6" fill="#e9f4ff" opacity=".85"/>
      </g>
    </g>
    <g class="ck-smoke" transform="translate(${c.x} ${c.y - 54})"></g>
  </g>`;
}

function cakeSvg(label) {
  const front = `<path d="M62 150 L62 252 A88 16 0 0 0 238 252 L238 150 Z" fill="url(#ck-body)"/>
    <path d="M62 206 L62 216 A88 16 0 0 0 238 216 L238 206 A88 16 0 0 1 62 206Z" fill="#c98b8f" opacity=".55"/>
    <path d="${drips()}" fill="#fffaf2"/>
    ${pearls()}`;
  return `<svg class="ck-svg" viewBox="0 0 300 330" role="img" aria-label="${esc(label)}">
    <defs>
      <pattern id="ck-stripe" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="8" height="8" fill="#fffaf2"/><rect width="3" height="8" fill="#e19aa3"/></pattern>
      <radialGradient id="ck-glowg"><stop offset="0" stop-color="#ffd27a" stop-opacity=".6"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
      <linearGradient id="ck-flameg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff7a2e"/><stop offset=".5" stop-color="#ffc54a"/><stop offset="1" stop-color="#fff4c9"/></linearGradient>
      <linearGradient id="ck-body" x1="0" x2="1"><stop offset="0" stop-color="#e9b5b8"/><stop offset=".32" stop-color="#f8dcda"/><stop offset=".7" stop-color="#f3cfcf"/><stop offset="1" stop-color="#e1a8ad"/></linearGradient>
      <linearGradient id="ck-gold" x1="0" x2="1"><stop offset="0" stop-color="#c9a35b"/><stop offset=".5" stop-color="#ecd49b"/><stop offset="1" stop-color="#b68d45"/></linearGradient>
      <linearGradient id="ck-layers" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fffaf2"/><stop offset=".12" stop-color="#fffaf2"/><stop offset=".12" stop-color="#e9c48f"/><stop offset=".38" stop-color="#e9c48f"/>
        <stop offset=".38" stop-color="#b3263e"/><stop offset=".44" stop-color="#b3263e"/><stop offset=".44" stop-color="#fff2e2"/><stop offset=".52" stop-color="#fff2e2"/>
        <stop offset=".52" stop-color="#e4bb84"/><stop offset=".86" stop-color="#e4bb84"/><stop offset=".86" stop-color="#fff2e2"/><stop offset="1" stop-color="#fff2e2"/>
      </linearGradient>
      <linearGradient id="ck-shade" x1="0" x2="1"><stop offset="0" stop-color="#3a2328" stop-opacity=".35"/><stop offset=".25" stop-color="#3a2328" stop-opacity="0"/><stop offset=".75" stop-color="#3a2328" stop-opacity="0"/><stop offset="1" stop-color="#3a2328" stop-opacity=".28"/></linearGradient>
      <clipPath id="ck-sliceclip"><path d="M150 150 L157 169 L157 272 L203 272 L203 166 Z"/></clipPath>
      <g id="ck-front">${front}</g>
    </defs>
    <ellipse cx="150" cy="306" rx="84" ry="8" fill="#3a2328" opacity=".13"/>
    <path d="M126 302 L136 270 L164 270 L174 302 Z" fill="url(#ck-gold)"/>
    <ellipse cx="150" cy="302" rx="34" ry="6" fill="#b68d45"/>
    <ellipse cx="150" cy="270" rx="122" ry="18" fill="url(#ck-gold)"/>
    <ellipse cx="150" cy="266" rx="120" ry="15" fill="#fffaf2"/>
    <ellipse cx="150" cy="266" rx="104" ry="11" fill="#f4e9dc"/>
    <use href="#ck-front"/>
    <ellipse cx="150" cy="150" rx="88" ry="20" fill="#fffdf8"/>
    <ellipse cx="136" cy="145" rx="44" ry="7" fill="#fff" opacity=".6"/>
    <g class="ck-cavity" opacity="0">
      <path d="M150 150 L157 169 L157 260 A88 16 0 0 0 203 264 L203 166 Z" fill="url(#ck-layers)"/>
      <path d="M150 150 L157 169 L157 260 A88 16 0 0 0 203 264 L203 166 Z" fill="url(#ck-shade)"/>
    </g>
    <path class="ck-cut ck-cut1" d="M157 169 L157 262" stroke="#8a5a4a" stroke-width="1.3" stroke-dasharray="100" stroke-dashoffset="100" opacity=".6"/>
    <path class="ck-cut ck-cut2" d="M203 166 L203 266" stroke="#8a5a4a" stroke-width="1.3" stroke-dasharray="100" stroke-dashoffset="100" opacity=".6"/>
    <g class="ck-slice">
      <g clip-path="url(#ck-sliceclip)"><use href="#ck-front"/><ellipse cx="150" cy="150" rx="88" ry="20" fill="#fffdf8"/></g>
      <path d="M157 169 L157 262" stroke="#3a2328" stroke-width="1" opacity="0" class="ck-sliceedge"/>
    </g>
    <g class="ck-deco">
      ${[[84, 150], [104, 160], [196, 160], [222, 152], [118, 138], [184, 136]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 2.4 : 3}" fill="${i % 3 ? "#c9a35b" : "#b3263e"}"/>`).join("")}
      <circle cx="160" cy="146" r="6.5" fill="#b3263e"/><circle cx="158" cy="144" r="2" fill="#fff" opacity=".5"/><path d="M160 140 q4 -9 9 -10" stroke="#5f8a57" stroke-width="1.6" fill="none"/>
    </g>
    ${CANDLES.map(candle).join("")}
    <rect class="ck-hit" x="58" y="40" width="184" height="140" fill="transparent"/>
    <g class="ck-knifepos" style="transform: translate(154px, 56px)"><g class="ck-knife" opacity="0">
      <path d="M0 0 L7 0 L7 92 C7 98 3 104 0 108 Z" fill="#dfe3e8"/><path d="M0 0 L3 0 L3 100 L0 108Z" fill="#fff" opacity=".7"/>
      <rect x="-2.5" y="-52" width="12" height="54" rx="4" fill="#6e1e2f"/><circle cx="3.5" cy="-40" r="1.6" fill="#e7cf9a"/><circle cx="3.5" cy="-14" r="1.6" fill="#e7cf9a"/>
    </g></g>
  </svg>`;
}

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const inner = h("div.scene-inner.ck");
  const hint = h("p.k-sub.ck-hint", { "aria-live": "polite" });
  const head = h("header.ck-head", {}, h("span.k-eyebrow", { text: c.eyebrow }), hint);
  const art = h("div.ck-art", { html: cakeSvg(c.title) });
  const ui = h("div.ck-ui");
  const dim = h("div.ck-dim", { "aria-hidden": "true" });
  inner.append(head, art, ui);
  el.append(dim, inner);
  const svg = art.querySelector("svg");
  const q = (s) => svg.querySelector(s);
  const candles = [...svg.querySelectorAll(".ck-candle")];
  const lit = new Set();
  let stopMic = null;

  const say = (text) => {
    hint.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" }).finished.then(() => {
      hint.textContent = text;
      hint.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 500, fill: "forwards", easing: "cubic-bezier(.16,1,.3,1)" });
    });
  };
  const setUi = (...nodes) => {
    ui.replaceChildren(...nodes);
    ui.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: "cubic-bezier(.16,1,.3,1)" });
  };
  const btn = (cls, text, fn) => {
    const b = h(`button.k-btn${cls}`, { type: "button", text });
    b.addEventListener("click", fn, { signal });
    return b;
  };

  /* ------------------------------------------------------------ 1 · light */
  function light(i) {
    if (lit.has(i) || step !== "light") return;
    lit.add(i);
    candles[i].classList.add("lit");
    ctx.sfx("match");
    ctx.haptic(8);
    if (lit.size === candles.length) ctx.later(toWish, 900);
  }
  q(".ck-hit").addEventListener("click", (e) => {
    if (step !== "light") return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    let best = -1, bestD = Infinity;
    CANDLES.forEach((cd, i) => {
      if (lit.has(i)) return;
      const d = Math.abs(cd.x - p.x) + Math.abs(cd.y - 30 - p.y) * 0.25;
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best >= 0) light(best);
  }, { signal });

  let step = "light";
  hint.textContent = c.lightHint;
  setUi(btn(".ghost", c.lightAll, async () => {
    for (let i = 0; i < candles.length; i++) { if (!lit.has(i)) { light(i); await wait(170); } }
  }));

  /* ------------------------------------------------------------- 2 · wish */
  function toWish() {
    if (step !== "light") return;
    step = "wish";
    ctx.audio.play("birthday", { ambient: false });
    say(c.wishHint);
    const holdBtn = h("button.k-btn.ck-hold", { type: "button" }, h("span.ck-holdfill", { "aria-hidden": "true" }), h("span.ck-holdtxt", { text: c.wishHold }));
    const skip = btn("", c.wishButton, () => toBlow());
    skip.className = "k-link";
    setUi(holdBtn, skip);
    const fill = holdBtn.querySelector(".ck-holdfill");
    hold(holdBtn, {
      signal,
      ms: 2600,
      onStart: () => { el.classList.add("wishing"); holdBtn.querySelector(".ck-holdtxt").textContent = c.wishing; },
      onProgress: (p) => {
        fill.style.transform = `scaleX(${p})`;
        dim.style.opacity = String(0.15 + p * 0.55);
        if (p === 0) { el.classList.remove("wishing"); holdBtn.querySelector(".ck-holdtxt").textContent = c.wishHold; dim.style.opacity = ""; }
      },
      onDone: () => { ctx.sfx("sparkle"); ctx.haptic([10, 50, 10]); toBlow(); },
    });
  }

  /* ------------------------------------------------------------- 3 · blow */
  function toBlow() {
    if (step !== "wish") return;
    step = "blow";
    el.classList.remove("wishing");
    dim.style.opacity = "";
    say(c.blowHint);
    const note = h("p.ck-note", { text: c.micNote });
    const micBtn = btn("", c.micButton, startMic);
    const tapBtn = btn(".ghost", c.tapButton, () => blowOut());
    const row = h("div.ck-row", {}, micBtn, tapBtn);
    setUi(row, note);
    if (!navigator.mediaDevices?.getUserMedia) micBtn.remove();

    async function startMic() {
      micBtn.disabled = true;
      micBtn.textContent = "…";
      try {
        stopMic = await ctx.audio.listenForBlow({
          signal,
          onLevel: (lv) => {
            svg.querySelectorAll(".ck-candle.lit .ck-lean").forEach((g, i) => {
              g.style.transform = `skewX(${(-lv * 28 - (i % 2) * lv * 6).toFixed(1)}deg) scaleY(${(1 - lv * 0.35).toFixed(2)})`;
            });
          },
          onBlow: () => blowOut(),
        });
        const meter = h("span.ck-listen", {}, h("i"), h("i"), h("i"), " listening…");
        micBtn.replaceWith(meter);
      } catch {
        micBtn.remove();
        note.textContent = c.micDenied;
      }
    }
  }

  async function blowOut() {
    if (step !== "blow") return;
    step = "blown";
    stopMic?.();
    stopMic = null;
    ctx.sfx("blow");
    ctx.haptic([20, 30, 20]);
    ui.replaceChildren();
    const order = [...lit].sort((a, b) => CANDLES[a].x - CANDLES[b].x);
    for (const i of order) {
      const cd = candles[i];
      const lean = cd.querySelector(".ck-lean");
      lean.style.transform = "skewX(-30deg) scaleY(.7)";
      await wait(70);
      cd.classList.remove("lit");
      cd.classList.add("out");
      smoke(cd.querySelector(".ck-smoke"));
    }
    await wait(500);
    ctx.sfx("success");
    say(c.blown);
    const r = svg.getBoundingClientRect();
    heartBurst(ctx.stage, r.left + r.width / 2, r.top + r.height * 0.3, 6);
    ctx.later(toCut, 2000);
  }

  function smoke(g) {
    if (ctx.reduced) return;
    for (let k = 0; k < 4; k++) {
      const s = document.createElementNS(NS, "circle");
      s.setAttribute("r", "2.5");
      s.setAttribute("fill", "#b9aeb0");
      g.append(s);
      const dx = (Math.random() - 0.5) * 14;
      s.animate([
        { transform: "translate(0,0) scale(.6)", opacity: 0.0 },
        { opacity: 0.55, offset: 0.15 },
        { transform: `translate(${dx}px, ${-34 - k * 8}px) scale(${3 + k})`, opacity: 0 },
      ], { duration: 2200 + k * 300, delay: k * 160, easing: "cubic-bezier(.2,.6,.3,1)", fill: "forwards" }).finished.then(() => s.remove(), () => {});
    }
  }

  /* -------------------------------------------------------------- 4 · cut */
  function toCut() {
    step = "cut";
    say(c.cutHint);
    const knife = q(".ck-knifepos");
    q(".ck-knife").setAttribute("opacity", "1");
    knife.animate([{ opacity: 0, transform: "translate(154px, 36px)" }, { opacity: 1, transform: "translate(154px, 56px)" }], { duration: 600, easing: "cubic-bezier(.16,1,.3,1)" });
    const grab = h("button.ck-knifehit", { type: "button", "aria-label": c.cutButton });
    art.append(grab);
    const guide = h("span.ck-guide", { "aria-hidden": "true", html: `<svg viewBox="0 0 20 60"><path d="M10 2 L10 50" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 4"/><path d="M4 44 L10 52 L16 44" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>` });
    art.append(guide);
    setUi(btn(".ghost", c.cutButton, () => cut()));
    let scale = 1;
    drag(grab, {
      signal,
      axis: "y",
      onStart: () => { scale = 300 / svg.getBoundingClientRect().width; },
      onMove: ({ dy }) => {
        if (step !== "cut") return;
        const y = Math.max(0, Math.min(110, dy * scale));
        knife.style.transform = `translate(154px, ${56 + y}px)`;
        if (y > 80) cut();
      },
      onEnd: () => { if (step === "cut") knife.style.transform = "translate(154px, 56px)"; },
    });
    grab.addEventListener("click", () => { if (step === "cut" && !matchMedia("(pointer: coarse)").matches) cut(); }, { signal });
  }

  async function cut() {
    if (step !== "cut") return;
    step = "slice";
    art.querySelector(".ck-knifehit")?.remove();
    art.querySelector(".ck-guide")?.remove();
    ui.replaceChildren();
    const knife = q(".ck-knifepos");
    const ease = "cubic-bezier(.65,0,.35,1)";
    const go = (from, to, dur) => knife.animate([{ transform: from }, { transform: to }], { duration: ctx.reduced ? 1 : dur, easing: ease, fill: "forwards" }).finished;
    ctx.sfx("slide");
    await go("translate(154px,56px)", "translate(154px,158px)", 420);
    q(".ck-cut1").animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 300, fill: "forwards" });
    await go("translate(154px,158px)", "translate(200px,54px)", 420);
    ctx.sfx("slide");
    await go("translate(200px,54px)", "translate(200px,156px)", 420);
    q(".ck-cut2").animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 300, fill: "forwards" });
    await go("translate(200px,156px)", "translate(250px,-40px) rotate(30deg)", 520);
    knife.style.opacity = "0";
    q(".ck-cavity").setAttribute("opacity", "1");
    q(".ck-slice").animate([{ transform: "none" }, { transform: "translate(52px, 6px) rotate(7deg)" }], { duration: ctx.reduced ? 1 : 900, easing: "cubic-bezier(.16,1,.3,1)", fill: "forwards" });
    ctx.sfx("paper", 0.3);
    await wait(700);
    const card = h("figure.ck-card.paper", {},
      h("span.ck-fold", { "aria-hidden": "true" }),
      h("blockquote.k-hand", { text: c.slice }));
    setUi(card);
    card.animate([{ transform: "translateY(-60px) scale(.3) rotate(-8deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: ctx.reduced ? 1 : 900, easing: "cubic-bezier(.34,1.56,.64,1)" });
    hint.textContent = "";
    ctx.later(() => ctx.done(), 1200);
  }

  return () => stopMic?.();
}
