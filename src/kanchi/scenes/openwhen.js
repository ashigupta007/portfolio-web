/**
 * 18 · Open when… Eight letters pegged to a little washing line. Tap one and
 * it unclips, turns over, the wax seal cracks, the flap lifts and the letter
 * slides out and unfolds. Each letter has its own small doodle that moves
 * the way the letter feels. They never expire; opened ones stay re-readable.
 */
import { couple } from "../art/characters.js";
import { esc, h, heartBurst } from "../core/ui.js";
import css from "./openwhen.css?inline";

export { css };

const ICON = {
  plane: '<path d="M3 11.5 21 3l-6.5 18-3.3-7.4z"/><path d="M11.2 13.6 21 3"/>',
  cloud: '<circle cx="16.5" cy="7.5" r="3"/><path d="M6.5 19h10a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6-1A4 4 0 0 0 6.5 19z"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10 10.5z"/><path d="M17 3.5v3M15.5 5h3"/>',
  flag: '<path d="M6 21V3.5"/><path d="M6 4.5c3-2 6 1.5 9 0s4-1 4-1v8s-1-.5-4 1-6-2-9 0"/>',
  anchor: '<circle cx="12" cy="5" r="2.2"/><path d="M12 7.2V21M8 10.5h8M4.5 13.5a7.5 7.5 0 0 0 15 0"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  hearts: '<path d="M9 19s-6-3.7-6-8.2A3.3 3.3 0 0 1 9 9a3.3 3.3 0 0 1 6 1.8C15 15.3 9 19 9 19z"/><path d="M16.5 9.5s-2.5-1.6-2.5-3.5a1.5 1.5 0 0 1 2.5-.9 1.5 1.5 0 0 1 2.5.9c0 1.9-2.5 3.5-2.5 3.5z"/>',
  hug: '<circle cx="8.5" cy="6" r="2.4"/><circle cx="15.5" cy="6" r="2.4"/><path d="M4 20c0-5 2-8 4.5-8s3.5 2 3.5 2 1-2 3.5-2S20 15 20 20"/><path d="M6.5 15.5c2.5 1.5 8.5 1.5 11 0"/>',
};
const icon = (m, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[m] || ICON.hearts}</svg>`;

const HEART = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6C-7 1-6-6-2-6c1.3 0 1.9.8 2 1.6.1-.8.7-1.6 2-1.6 4 0 5 7-2 12z"/>`;

/** The little moving doodle at the top of each letter (viewBox 200×90). */
function art(motif) {
  switch (motif) {
    case "plane": {
      const path = "M8 74 C46 76 52 22 88 30 S112 80 142 56 S176 22 194 16";
      return `<defs><mask id="ow-m"><path class="draw" d="${path}" pathLength="1" stroke="#fff" stroke-width="8" fill="none"/></mask></defs>
        <path d="${path}" mask="url(#ow-m)" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 6" opacity=".55"/>
        <g class="plane"><path d="M-11-4 11-1-11 9-6 1z" fill="#fffaf2" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M-6 1 11-1" stroke="currentColor" stroke-width="1"/>
        <animateMotion dur="2.8s" path="${path}" rotate="auto" fill="freeze" begin="indefinite" calcMode="spline" keyTimes="0;1" keySplines=".5 0 .3 1"/></g>`;
    }
    case "cloud":
      return `<g class="sun"><circle cx="118" cy="38" r="15" fill="#f3c66b"/>${Array.from({ length: 8 }, (_, i) => `<path d="M118 14v-7" transform="rotate(${i * 45} 118 38)" stroke="#e0a93e" stroke-width="2.4" stroke-linecap="round"/>`).join("")}</g>
        <g class="rain">${[78, 92, 106, 120].map((x, i) => `<path style="--k:${i}" d="M${x} 58 l-3 9" stroke="#7d93b5" stroke-width="2" stroke-linecap="round"/>`).join("")}</g>
        <g class="cloud"><path d="M70 56h52a13 13 0 0 0 1-26 18 18 0 0 0-34-4 14 14 0 0 0-19 30z" fill="#fffaf2" stroke="currentColor" stroke-width="1.6"/></g>`;
    case "moon":
      return `<g class="moon"><path d="M112 14a26 26 0 1 0 22 40 22 22 0 0 1-22-40z" fill="#f6e7b8" stroke="currentColor" stroke-width="1.4"/></g>
        ${[[60, 22], [150, 18], [168, 52], [44, 58], [84, 70]].map(([x, y], i) => `<path class="tw" style="--k:${i}" d="M${x} ${y - 5}v10M${x - 5} ${y}h10" stroke="#c9a35b" stroke-width="1.6" stroke-linecap="round"/>`).join("")}
        ${[0, 1, 2].map((i) => `<text class="z" style="--k:${i}" x="${140 + i * 9}" y="${40 - i * 9}" font-size="${11 + i * 3}">z</text>`).join("")}`;
    case "flag":
      return `<path d="M84 84V10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="84" cy="9" r="3" fill="currentColor"/>
        <g class="flag"><path d="M85 13c12-6 22 5 34 0s16-3 16-3v28s-6-2-16 2-22-7-34 0z" fill="#fffdf8" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></g>
        <path d="M60 84h48" stroke="currentColor" stroke-width="1.4" opacity=".4" stroke-linecap="round"/>`;
    case "anchor":
      return `<g class="waves" fill="none" stroke="#7d93b5" stroke-width="1.6" stroke-linecap="round"><path d="M30 78q10-6 20 0t20 0 20 0 20 0 20 0 20 0 20 0"/></g>
        <g class="anchor"><path d="M100 -40V26" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2 3"/>
        <g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="100" cy="31" r="5"/><path d="M100 36v34M90 46h20M82 58a18 16 0 0 0 36 0"/></g></g>`;
    case "star":
      return `<path class="star" d="m100 12 8.6 17.4 19.2 2.8-13.9 13.5 3.3 19.1L100 55.8 82.8 64.8l3.3-19.1L72.2 32.2l19.2-2.8z" pathLength="1" fill="#f3c66b" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
        ${[[62, 26], [140, 20], [150, 62], [54, 64]].map(([x, y], i) => `<path class="spark" style="--k:${i}" d="M${x} ${y - 7}q1 6 7 7q-6 1-7 7q-1-6-7-7q6-1 7-7z" fill="#e0a93e"/>`).join("")}`;
    case "hearts":
      return `<g fill="#d6455d">${[[70, 70, 1.2], [96, 74, 0.9], [118, 68, 1.4], [138, 74, 0.8], [84, 76, 0.7]].map(([x, y, s], i) => `<g class="rise" style="--k:${i}">${HEART(x, y, s)}</g>`).join("")}</g>`;
    case "hug":
      return `<g class="hugs" transform="translate(58 2) scale(.42)">${couple({ gap: 64, a: { tilt: 10, arms: { l: 8 } }, k: { tilt: -10, arms: { r: 8 } } })}</g>
        <g class="beat" fill="#d6455d">${HEART(100, 12, 1.3)}</g>`;
    default:
      return "";
  }
}

/** Twine sagging between two nails, as one row of the washing line. */
const LINE = `<svg class="ow-line" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 4 Q50 22 100 4" fill="none" stroke="#a98463" stroke-width="1.8" vector-effect="non-scaling-stroke"/>
  <path d="M0 4 Q50 22 100 4" fill="none" stroke="#e5cfae" stroke-width="1.8" stroke-dasharray="2 4" vector-effect="non-scaling-stroke"/></svg>`;
const PIN = `<svg class="ow-pin" viewBox="0 0 14 34" aria-hidden="true"><rect x="1.5" y="0" width="5.5" height="34" rx="2.5" fill="#c99a6a"/><rect x="7" y="0" width="5.5" height="34" rx="2.5" fill="#b8865a"/><rect x="0.5" y="12" width="13" height="5" rx="1.5" fill="#9aa1a6"/><rect x="2.5" y="2" width="1.6" height="9" rx=".8" fill="#fff" opacity=".35"/></svg>`;

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const letters = c.letters || [];
  const opened = new Set(ctx.state.get("opened", []));
  const host = ctx.stage.parentElement || document.body;
  el.classList.add("scroll");

  const rack = h("div.ow-rack");
  const root = h("div.ow",
    {},
    h("header.ow-head", {},
      h("span.k-eyebrow", { text: c.eyebrow }),
      h("h2.k-title", { text: c.title }),
      h("p.k-sub", { text: c.lead }),
      h("span.ow-hint", { "aria-hidden": "true", html: `${esc(c.tap)} <svg viewBox="0 0 40 24" width="34" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 4c10 1 18 6 22 15"/><path d="M19 16l6 4 2-7"/></svg>` })),
    rack,
  );
  el.append(root);

  const envs = new Map();
  for (let r = 0; r < letters.length; r += 2) {
    const row = h("div.ow-row", { html: LINE });
    letters.slice(r, r + 2).forEach((L, k) => {
      const i = r + k;
      const b = h("button.ow-env", { type: "button" });
      b.style.setProperty("--paper", L.color);
      b.style.setProperty("--seal", L.seal);
      b.style.setProperty("--r", `${[-2.2, 1.6, 1.2, -1.8, -1, 2.2, 1.8, -1.4][i % 8]}deg`);
      b.style.setProperty("--d", `${-(i * 0.9)}s`);
      b.innerHTML = `${PIN}<span class="ow-face">
          <span class="ow-stamp">${icon(L.motif)}<i>29</i></span>
          <span class="ow-mark"><b></b></span>
          <span class="ow-when">${esc(c.openWhen)}</span>
          <span class="ow-label">${esc(L.label)}</span>
        </span>`;
      b.addEventListener("click", () => open(L, b), { signal });
      envs.set(L.id, b);
      paint(L, b);
      row.append(b);
    });
    rack.append(row);
  }

  function paint(L, b) {
    const was = opened.has(L.id);
    b.classList.toggle("is-open", was);
    b.querySelector(".ow-mark b").textContent = was ? c.opened : "29 · 12";
    b.setAttribute("aria-label", `${c.openWhen} ${L.label}${was ? ` (${c.opened})` : ""}`);
  }

  /* ---------------------------------------------------------- the letter */
  let ov = null;
  let busy = false;

  function buildOverlay(L) {
    const o = h("div.ow-ov", { "data-motif": L.motif, role: "dialog", "aria-modal": "true", "aria-label": `${c.openWhen} ${L.label}` });
    o.style.setProperty("--paper", L.color);
    o.style.setProperty("--seal", L.seal);
    o.innerHTML = `<div class="ow-dim"></div>
      <div class="ow-fly" aria-hidden="true">
        <div class="ow-front"></div>
        <div class="ow-back">
          <div class="ow-inside"></div>
          <div class="ow-peek"><i></i><i></i><i></i></div>
          <svg class="ow-pocket" viewBox="0 0 300 200" preserveAspectRatio="none">
            <path d="M0 0 152 112 0 200z" class="side"/><path d="M300 0 148 112 300 200z" class="side r"/>
            <path d="M0 200 150 96 300 200z" class="bottom"/></svg>
          <svg class="ow-flap" viewBox="0 0 300 120" preserveAspectRatio="none"><path d="M0 0h300L156 114q-6 4-12 0z"/></svg>
          <div class="ow-seal"><span class="half l">${icon(L.motif)}</span><span class="half r">${icon(L.motif)}</span></div>
        </div>
      </div>
      <article class="ow-letter" tabindex="-1">
        <button class="ow-x" type="button" aria-label="${esc(c.closeAria)}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        <svg class="ow-art" viewBox="0 0 200 90" aria-hidden="true">${art(L.motif)}</svg>
        <span class="ow-when">${esc(c.openWhen)}</span>
        <h3 class="ow-title">${esc(L.label)}</h3>
        <div class="ow-text">${(L.body || []).map((p) => `<p>${esc(p)}</p>`).join("")}</div>
        <p class="ow-sign">${esc(c.sign || "")}</p>
        <button class="k-btn ghost small ow-fold" type="button">${esc(c.close)}</button>
      </article>`;
    return o;
  }

  const anim = (node, frames, opts) => node.animate(frames, { fill: "both", ...opts }).finished.catch(() => {});
  const pause = (ms) => new Promise((r) => ctx.later(r, ms));

  async function open(L, b) {
    if (busy || ov) return;
    busy = true;
    ctx.sfx("paper");
    ctx.haptic(8);
    const o = buildOverlay(L);
    ov = { o, L, b };
    host.append(o);
    const fly = o.querySelector(".ow-fly");
    const letter = o.querySelector(".ow-letter");
    const dim = o.querySelector(".ow-dim");

    if (ctx.reduced) {
      fly.remove();
      await anim(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
      letter.classList.add("shown");
      await anim(letter, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    } else {
      // 1 · unclip and fly to the middle
      const face = b.querySelector(".ow-face");
      const from = face.getBoundingClientRect();
      const to = fly.getBoundingClientRect();
      // the front is the very envelope from the line, scaled up, so nothing jumps
      const twin = face.cloneNode(true);
      twin.style.width = `${face.offsetWidth}px`;
      twin.style.transform = `scale(${to.width / face.offsetWidth})`;
      fly.querySelector(".ow-front").append(twin);
      const s = face.offsetWidth / to.width;
      const dx = from.left + from.width / 2 - (to.left + to.width / 2);
      const dy = from.top + from.height / 2 - (to.top + to.height / 2);
      const rot = parseFloat(getComputedStyle(b).getPropertyValue("--r")) || 0;
      b.classList.add("away");
      anim(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
      await anim(fly, [
        { transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${s})` },
        { transform: `translate(${dx * 0.4}px, ${dy * 0.4 - 30}px) rotate(${rot * -2}deg) scale(${(s + 1) / 2})`, offset: 0.5 },
        { transform: "none" },
      ], { duration: 640, easing: "cubic-bezier(.3,.7,.2,1)" });
      if (!o.isConnected) return;

      // 2 · turn it over
      const front = fly.querySelector(".ow-front");
      const back = fly.querySelector(".ow-back");
      ctx.sfx("slide");
      await anim(front, [{ transform: "perspective(900px) rotateY(0)" }, { transform: "perspective(900px) rotateY(90deg)" }], { duration: 230, easing: "ease-in" });
      if (!o.isConnected) return;
      front.style.visibility = "hidden";
      back.style.visibility = "visible";
      await anim(back, [{ transform: "perspective(900px) rotateY(-90deg)" }, { transform: "perspective(900px) rotateY(0)" }], { duration: 300, easing: "cubic-bezier(.2,.8,.3,1.2)" });
      await pause(260);
      if (!o.isConnected) return;

      // 3 · crack the seal
      ctx.sfx("crack");
      ctx.haptic([10, 30, 14]);
      fly.querySelector(".ow-seal").classList.add("cracked");
      await pause(420);

      // 4 · lift the flap
      ctx.sfx("paper");
      const flap = fly.querySelector(".ow-flap");
      await anim(flap, [{ transform: "perspective(700px) rotateX(0)" }, { transform: "perspective(700px) rotateX(90deg)" }], { duration: 240, easing: "ease-in" });
      flap.classList.add("behind");
      await anim(flap, [{ transform: "perspective(700px) rotateX(90deg)" }, { transform: "perspective(700px) rotateX(180deg)" }], { duration: 320, easing: "cubic-bezier(.2,.8,.3,1)" });
      if (!o.isConnected) return;

      // 5 · the letter slides out…
      const peek = fly.querySelector(".ow-peek");
      await anim(peek, [{ transform: "none" }, { transform: "translateY(-62%)" }], { duration: 560, easing: "cubic-bezier(.3,.7,.2,1)" });
      if (!o.isConnected) return;

      // 6 · …and unfolds out of the envelope
      const pr = peek.getBoundingClientRect();
      letter.classList.add("shown");
      const lr = letter.getBoundingClientRect();
      anim(fly, [{ transform: "none", opacity: 1 }, { transform: "translateY(45vh) rotate(6deg)", opacity: 0 }], { duration: 560, easing: "cubic-bezier(.5,0,.75,0)" });
      peek.style.visibility = "hidden";
      ctx.sfx("pageturn");
      const sx = pr.width / lr.width;
      const ty = pr.top - lr.top;
      const tx = pr.left + pr.width / 2 - (lr.left + lr.width / 2);
      const s1 = pr.height / lr.height;
      await anim(letter, [
        { transform: `translate(${tx}px, ${ty}px) scale(${sx}, ${s1})`, transformOrigin: "50% 0" },
        { transform: `translate(${tx * 0.3}px, ${ty * 0.3}px) scale(${(sx + 1) / 2}, ${Math.max(s1, 0.36)})`, transformOrigin: "50% 0", offset: 0.4 },
        { transform: `translate(0, 0) scale(1, 0.68)`, transformOrigin: "50% 0", offset: 0.7 },
        { transform: "none", transformOrigin: "50% 0" },
      ], { duration: 820, easing: "cubic-bezier(.3,.6,.2,1)" });
      fly.remove();
    }
    if (!o.isConnected) return;
    letter.classList.add("inked");
    playArt(o, L);
    letter.querySelector(".ow-x").focus({ preventScroll: true });
    o.querySelector(".ow-x").addEventListener("click", close, { signal });
    o.querySelector(".ow-fold").addEventListener("click", close, { signal });
    o.querySelector(".ow-dim").addEventListener("click", close, { signal });

    if (!opened.has(L.id)) {
      opened.add(L.id);
      ctx.state.set("opened", [...opened]);
    }
    busy = false;
    ctx.done();
  }

  function playArt(o, L) {
    const a = o.querySelector(".ow-art");
    a.classList.add("go");
    switch (L.motif) {
      case "plane":
        a.querySelector("animateMotion")?.beginElement?.();
        ctx.sfx("whoosh", 120);
        break;
      case "cloud":
        ctx.sfx("water");
        ctx.sfx("chime", 1900);
        break;
      case "moon":
        ctx.sfx("chime", 200);
        break;
      case "flag":
        ctx.sfx("paper", 100);
        break;
      case "anchor":
        ctx.sfx("thud", 520);
        ctx.later(() => ctx.haptic(16), 520);
        break;
      case "star":
        ctx.sfx("sparkle", 900);
        break;
      case "hearts": {
        const r = a.getBoundingClientRect();
        ctx.later(() => heartBurst(o, r.left + r.width / 2, r.top + r.height * 0.6, 7, "#d6455d"), 300);
        ctx.sfx("heart", 300);
        break;
      }
      case "hug":
        ctx.sfx("heart", 400);
        ctx.later(() => ctx.haptic([40, 80, 40]), 400);
        break;
    }
  }

  async function close() {
    if (!ov || busy) return;
    busy = true;
    const { o, L, b } = ov;
    const letter = o.querySelector(".ow-letter");
    ctx.sfx("paper");
    if (!ctx.reduced) {
      letter.classList.remove("inked");
      anim(o.querySelector(".ow-dim"), [{ opacity: 1 }, { opacity: 0 }], { duration: 520, delay: 160 });
      await anim(letter, [
        { transform: "none", opacity: 1, transformOrigin: "50% 0" },
        { transform: "scale(1, .5)", opacity: 1, transformOrigin: "50% 0", offset: 0.45 },
        { transform: "translateY(30vh) scale(.6, .3) rotate(-4deg)", opacity: 0, transformOrigin: "50% 0" },
      ], { duration: 620, easing: "cubic-bezier(.5,0,.6,1)" });
    } else {
      await anim(o, [{ opacity: 1 }, { opacity: 0 }], { duration: 160 });
    }
    o.remove();
    ov = null;
    paint(L, b);
    b.classList.remove("away");
    if (!ctx.reduced) {
      b.querySelector(".ow-face").animate([{ transform: "translateY(-26px) scale(1.04)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.34,1.56,.64,1)" });
      ctx.later(() => b.classList.add("stamped"), 380);
      ctx.later(() => b.classList.remove("stamped"), 1200);
    }
    b.focus({ preventScroll: true });
    busy = false;
  }

  addEventListener("keydown", (e) => {
    if (!ov) return;
    if (e.key === "Escape") close();
    if (e.key === "Tab") {
      // keep focus inside the open letter
      const f = [...ov.o.querySelectorAll("button")];
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  }, { signal });

  return () => { ov?.o.remove(); ov = null; };
}
