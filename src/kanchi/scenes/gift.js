/**
 * 01 · A mysterious parcel. Pull the loose ribbon end (or press and hold the
 * bow) to untie it; the lid lifts, light spills out, and the journey begins.
 * Also asks — once — whether she'd like sound, so nothing ever plays
 * unexpectedly wherever she happens to be when she opens it.
 */
import { ashish, svg } from "../art/characters.js";
import { drag, hold } from "../core/gesture.js";
import { esc, h, heartBurst, wait } from "../core/ui.js";
import css from "./gift.css?inline";

export { css };

const PAPER = `
  <defs>
    <pattern id="gp" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
      <rect width="26" height="26" fill="#f3c9cb"/>
      <path d="M13 16.5 C7 12.5 9.5 8.6 13 11.2 C16.5 8.6 19 12.5 13 16.5Z" fill="#e4a4ab" opacity=".55"/>
      <circle cx="2" cy="3" r="1.1" fill="#fff4ef" opacity=".7"/>
    </pattern>
    <linearGradient id="gsheen" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".5" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="grib" x1="0" x2="1"><stop offset="0" stop-color="#7a1830"/><stop offset=".45" stop-color="#a3243f"/><stop offset="1" stop-color="#7a1830"/></linearGradient>
    <radialGradient id="gglow" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#fff1c9" stop-opacity=".95"/><stop offset=".5" stop-color="#ffd9a0" stop-opacity=".45"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient>
  </defs>`;

function parcel(c) {
  return `<svg class="parcel" viewBox="0 0 320 330" role="img" aria-label="A wrapped gift with a ribbon and a tag addressed to you">
    ${PAPER}
    <ellipse class="p-shadow" cx="160" cy="300" rx="118" ry="12" fill="#3a2328" opacity=".12"/>
    <circle class="p-glow" cx="160" cy="150" r="150" fill="url(#gglow)" opacity="0"/>
    <g class="p-box">
      <rect x="62" y="150" width="196" height="146" rx="7" fill="url(#gp)"/>
      <rect x="62" y="150" width="196" height="146" rx="7" fill="#7a1830" opacity=".06"/>
      <rect x="62" y="150" width="14" height="146" fill="#3a2328" opacity=".05"/>
      <rect class="rib-h" x="62" y="208" width="196" height="24" fill="url(#grib)"/>
      <rect class="rib-v" x="148" y="150" width="24" height="146" fill="url(#grib)"/>
    </g>
    <g class="p-lid">
      <rect x="52" y="118" width="216" height="44" rx="7" fill="url(#gp)"/>
      <rect x="52" y="152" width="216" height="10" fill="#3a2328" opacity=".08"/>
      <rect x="52" y="118" width="216" height="44" rx="7" fill="url(#gsheen)"/>
      <rect class="rib-l" x="148" y="118" width="24" height="44" fill="url(#grib)"/>
    </g>
    <g class="p-tag">
      <path d="M156 120 C120 140 70 150 36 206" stroke="#9c7b5b" stroke-width="1.4" fill="none"/>
      <g transform="translate(22 176) rotate(-7)">
        <path d="M0 8 L14 0 L118 0 L118 76 L14 76 L0 68 Z" fill="#e8d4b2" stroke="#c9ad85" stroke-width="1"/>
        <circle cx="13" cy="38" r="4" fill="#fbf3ea" stroke="#c9ad85"/>
        <text x="26" y="26" class="tag-t">${esc(c.tagTo)}</text>
        <text x="26" y="47" class="tag-f">${twoLines(c.tagFrom).map((l, i) => `<tspan x="26" dy="${i ? 15 : 0}">${esc(l)}</tspan>`).join("")}</text>
      </g>
    </g>
    <g class="p-bow">
      <path class="loop-l" d="M160 118 C126 76 88 84 98 110 C106 130 140 126 160 118Z" fill="#9d2340"/>
      <path class="loop-l" d="M160 118 C130 92 108 96 112 108 C116 118 142 120 160 118Z" fill="#7a1830" opacity=".55"/>
      <path class="loop-r" d="M160 118 C194 76 232 84 222 110 C214 130 180 126 160 118Z" fill="#9d2340"/>
      <path class="loop-r" d="M160 118 C190 92 212 96 208 108 C204 118 178 120 160 118Z" fill="#7a1830" opacity=".55"/>
      <path class="tail-l" d="M154 122 L128 168 L139 166 L142 178 L162 124Z" fill="#8c1d35"/>
      <path class="tail-pull" d="M166 122 C186 150 212 160 236 168" stroke="#8c1d35" stroke-width="11" stroke-linecap="round" fill="none"/>
      <circle class="tail-end" cx="236" cy="168" r="6.5" fill="#a3243f"/>
      <ellipse class="knot" cx="160" cy="119" rx="12" ry="10" fill="#b02a47"/>
      <ellipse cx="156" cy="115" rx="4" ry="2.4" fill="#fff" opacity=".25"/>
    </g>
    <g class="p-sparks"></g>
  </svg>`;
}

/** Split a short phrase into two lines of similar length (for the gift tag). */
function twoLines(text) {
  const w = text.split(" ");
  let best = [text, ""], score = text.length;
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(" "), b = w.slice(i).join(" ");
    if (Math.max(a.length, b.length) < score) { score = Math.max(a.length, b.length); best = [a, b]; }
  }
  return best.filter(Boolean);
}

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const inner = h("div.scene-inner.gift");
  el.append(inner);

  const top = h("div.gift-top.rise", {},
    h("span.k-eyebrow", { text: c.eyebrow }),
    c.headline ? h("p.k-sub", { text: c.headline }) : null);
  const stageBox = h("div.gift-stage");
  stageBox.innerHTML = parcel(c);
  const him = h("div.gift-him", { "aria-hidden": "true", html: svg(ashish({ arms: "hips", eyes: "happy" }), { pad: 4 }) });
  stageBox.append(him);
  const pullHit = h("button.gift-pull", { type: "button", "aria-label": c.hint, "data-noegg": "" });
  const bowHit = h("button.gift-bow", { type: "button", "aria-label": c.holdHint, "data-noegg": "" });
  const ring = h("span.gift-ring", { "aria-hidden": "true" });
  bowHit.append(ring);
  stageBox.append(pullHit, bowHit);
  const hint = h("div.gift-hint", {},
    h("span.k-hand", { text: c.hint }),
    h("svg.gift-arrow", { viewBox: "0 0 60 30", "aria-hidden": "true", html: `<path d="M2 22 C18 4 38 4 54 16" stroke="currentColor" stroke-width="1.6" fill="none" stroke-dasharray="3 4"/><path d="M48 9 L55 16 L46 19" stroke="currentColor" stroke-width="1.6" fill="none"/>` }),
    h("span.gift-sub", { text: c.holdHint }));
  const after = h("div.gift-after.k-stack", {},
    h("h1.k-title.gift-title", { text: c.opened }),
    h("p.k-sub", { text: c.openedSub }));
  inner.append(top, stageBox, hint, after);

  // sound choice — asked once, remembered
  const st = ctx.state;
  const asked = st.get("soundAsked", false);
  let choice = null;
  if (!asked) {
    choice = h("div.gift-sound", { role: "group", "aria-label": "Sound" },
      h("p.k-hand", { text: c.soundAsk || "Open it…" }),
      h("div.row", {},
        h("button.k-btn.small", { type: "button", "data-s": "on", html: "with sound <span aria-hidden='true'>♪</span>" }),
        h("button.k-btn.small.ghost", { type: "button", "data-s": "off", text: "quietly" })));
    inner.append(choice);
    choice.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      ctx.audio.unlock();
      ctx.audio.setSound(b.dataset.s === "on");
      st.set("soundAsked", true);
      choice.classList.remove("in");
      setTimeout(() => choice.remove(), 500);
      if (b.dataset.s === "on") ctx.sfx("chime");
      ctx.toast(c.soundHint, "", 3800);
    }, { signal });
  }

  await wait(120);
  top.classList.add("in");
  choice?.classList.add("in");

  const svgEl = stageBox.querySelector(".parcel");
  const q = (s) => svgEl.querySelector(s);
  const tail = q(".tail-pull");
  const tailEnd = q(".tail-end");
  const loops = svgEl.querySelectorAll(".loop-l, .loop-r");
  let opened = false;
  let progress = 0;

  const setProgress = (p, pull = { x: 236, y: 168 }) => {
    progress = p;
    const s = 1 - p * 0.55;
    loops.forEach((l) => { l.style.transform = `scale(${s})`; });
    tail.setAttribute("d", `M166 122 C186 150 ${212 + (pull.x - 236) * 0.5} ${160 + (pull.y - 168) * 0.5} ${pull.x} ${pull.y}`);
    tailEnd.setAttribute("cx", pull.x);
    tailEnd.setAttribute("cy", pull.y);
    ring.style.setProperty("--p", p);
  };

  // drag the loose end
  let rect = null;
  drag(pullHit, {
    signal,
    onStart: () => { rect = svgEl.getBoundingClientRect(); ctx.sfx("slide"); hint.classList.add("gone"); },
    onMove: ({ dx, dy }) => {
      if (opened) return;
      const k = 320 / rect.width;
      const dist = Math.hypot(dx, dy) * k;
      const p = Math.min(1, dist / 90);
      const ang = Math.atan2(dy, dx);
      const reach = Math.min(dist, 130);
      setProgress(p, { x: 236 + Math.cos(ang) * reach, y: 168 + Math.sin(ang) * reach });
      if (p >= 1) unwrap();
    },
    onEnd: () => {
      if (opened) return;
      hint.classList.remove("gone");
      const from = progress;
      const t0 = performance.now();
      const back = (t) => {
        const k = Math.min(1, (t - t0) / 380);
        const e = 1 - (1 - k) ** 3;
        setProgress(from * (1 - e));
        if (k < 1 && !opened) requestAnimationFrame(back);
      };
      requestAnimationFrame(back);
    },
  });
  pullHit.addEventListener("click", () => { if (!opened && progress === 0 && matchMedia("(pointer: coarse)").matches === false) unwrap(); }, { signal });

  // or hold the bow
  hold(bowHit, {
    signal,
    ms: 1200,
    onStart: () => { hint.classList.add("gone"); ctx.haptic(8); },
    onProgress: (p) => { if (!opened) setProgress(p * 0.98); },
    onDone: () => unwrap(),
  });

  async function unwrap() {
    if (opened) return;
    opened = true;
    pullHit.disabled = bowHit.disabled = true;
    hint.classList.add("gone");
    choice?.classList.remove("in");
    ctx.sfx("whoosh");
    ctx.haptic([12, 30, 18]);
    const ease = "cubic-bezier(.16,1,.3,1)";
    const fall = "cubic-bezier(.55,0,.9,.6)";
    const A = (sel, frames, opts) => svgEl.querySelectorAll(sel).forEach((n) => n.animate(frames, { fill: "forwards", easing: ease, ...opts }));
    A(".loop-l", [{ transform: `scale(${1 - progress * 0.55})` }, { transform: "translate(-30px,-20px) scale(0) rotate(-40deg)", opacity: 0 }], { duration: 420 });
    A(".loop-r", [{ transform: `scale(${1 - progress * 0.55})` }, { transform: "translate(30px,-20px) scale(0) rotate(40deg)", opacity: 0 }], { duration: 420 });
    A(".knot", [{ transform: "scale(1)" }, { transform: "scale(0)", opacity: 0 }], { duration: 360, delay: 120 });
    A(".tail-l, .tail-pull, .tail-end", [{ transform: "none" }, { transform: "translate(10px, 260px) rotate(24deg)", opacity: 0 }], { duration: 900, easing: fall, delay: 80 });
    A(".p-tag", [{ transform: "none" }, { transform: "translate(-30px, 240px) rotate(-30deg)", opacity: 0 }], { duration: 1000, easing: fall, delay: 160 });
    A(".rib-v, .rib-l", [{ transform: "scaleY(1)" }, { transform: "scaleY(0)" }], { duration: 520, delay: 260 });
    A(".rib-h", [{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: 520, delay: 320 });
    await wait(650);
    ctx.sfx("paper");
    A(".p-lid", [{ transform: "none" }, { transform: "translate(0,-46px) rotate(-6deg)", offset: 0.45 }, { transform: "translate(-160px,-150px) rotate(-38deg)", opacity: 0 }], { duration: 1300 });
    A(".p-glow", [{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1)" }], { duration: 1600 });
    sparks(svgEl.querySelector(".p-sparks"));
    ctx.sfx("sparkle", 0.3);
    him.innerHTML = svg(ashish({ arms: "cheer", eyes: "happy", mouth: "grin" }), { pad: 4 });
    him.classList.add("cheer");
    const r = svgEl.getBoundingClientRect();
    heartBurst(ctx.stage, r.left + r.width / 2, r.top + r.height * 0.4, 7);
    await wait(1400);
    inner.classList.add("opened");
    await wait(500);
    after.querySelectorAll("*").forEach((n, i) => n.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 1000, delay: i * 380, easing: ease, fill: "both" }));
    ctx.later(() => ctx.done({ label: c.begin || "Let’s begin" }), 1400);
  }

  function sparks(g) {
    if (ctx.reduced) return;
    const NS = "http://www.w3.org/2000/svg";
    for (let i = 0; i < 16; i++) {
      const s = document.createElementNS(NS, "path");
      const x = 120 + Math.random() * 80;
      s.setAttribute("d", `M${x} 150 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2z`);
      s.setAttribute("fill", i % 3 ? "#ffe3a8" : "#fff8ec");
      g.append(s);
      s.animate([{ transform: "translateY(0) scale(.4)", opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${(Math.random() - 0.5) * 120}px, ${-90 - Math.random() * 120}px) scale(1)`, opacity: 0 }],
        { duration: 1600 + Math.random() * 900, delay: i * 70, easing: "cubic-bezier(.16,1,.3,1)", fill: "forwards" });
    }
  }
}
