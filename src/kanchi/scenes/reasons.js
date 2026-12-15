/**
 * 13 · 29 little reasons. A glass jar of folded notes. Tap it, the jar
 * wobbles, a note hops out and unfolds in thirds like a real letter. Notes
 * she has read stay read (and leave the jar). The 29th always comes out last.
 */
import { h } from "../core/ui.js";
import css from "./reasons.css?inline";

export { css };

const TOTAL = 29;
const COLORS = ["#f4c9cb", "#dccdf0", "#f6e4ab", "#d3dfc6", "#f6d3bb", "#fbf3e3", "#efc0cf"];

// tiny seeded random so the pile looks the same every visit
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** jar artwork: glass, cork, twine tag and a pile of folded notes (bottom → top) */
function jarSvg(label) {
  const r = rng(29);
  const notes = [];
  let i = 0;
  for (let row = 0; i < TOTAL; row++) {
    const y = 268 - row * 17 - r() * 4;
    const inset = row < 1 ? 34 : row < 5 ? 30 : 34;
    const n = row % 2 ? 5 : 6;
    for (let k = 0; k < n && i < TOTAL; k++, i++) {
      const x = inset + ((240 - inset * 2) / n) * (k + 0.5) + (r() - 0.5) * 12;
      const rot = (r() - 0.5) * 70;
      const w = 30 + r() * 8, hh = 17 + r() * 4;
      const col = COLORS[Math.floor(r() * COLORS.length)];
      notes.push(`<g class="jn" data-i="${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})">
        <rect x="${(-w / 2).toFixed(1)}" y="${(-hh / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${hh.toFixed(1)}" rx="2" fill="${col}"/>
        <path d="M${(-w / 2).toFixed(1)} ${(-hh / 6).toFixed(1)} H${(w / 2).toFixed(1)}" stroke="rgba(90,60,50,.16)" stroke-width="1"/>
        <path d="M${(-w / 2).toFixed(1)} ${(hh / 2).toFixed(1)} H${(w / 2).toFixed(1)}" stroke="rgba(90,60,50,.22)" stroke-width="1.4"/></g>`);
    }
  }
  const body = "M66 62 C34 72 24 92 24 122 V262 Q24 292 54 292 H186 Q216 292 216 262 V122 C216 92 206 72 174 62 Z";
  return `<svg class="jar-svg" viewBox="0 0 240 306" aria-hidden="true">
    <defs>
      <clipPath id="jarIn"><path d="${body}"/></clipPath>
      <linearGradient id="jarGlass" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".18" stop-color="#fff" stop-opacity=".12"/><stop offset=".8" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity=".4"/></linearGradient>
      <linearGradient id="jarCork" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d7b48a"/><stop offset="1" stop-color="#b98c5f"/></linearGradient>
    </defs>
    <ellipse cx="120" cy="296" rx="98" ry="8" fill="#5b4636" opacity=".16"/>
    <path d="${body}" fill="rgba(255,255,255,.28)"/>
    <g clip-path="url(#jarIn)" class="jar-pile">${notes.join("")}</g>
    <path d="${body}" fill="url(#jarGlass)" stroke="rgba(110,88,76,.38)" stroke-width="2"/>
    <path d="M44 118 C40 160 40 220 46 262" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55" fill="none"/>
    <path d="M196 132 C199 160 199 186 197 204" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45" fill="none"/>
    <rect x="62" y="48" width="116" height="18" rx="6" fill="rgba(255,255,255,.4)" stroke="rgba(110,88,76,.38)" stroke-width="2"/>
    <g class="jar-lid">
      <path d="M72 18 Q72 10 80 10 H160 Q168 10 168 18 L165 50 H75 Z" fill="url(#jarCork)"/>
      <g fill="#9c7350" opacity=".45"><circle cx="90" cy="24" r="1.6"/><circle cx="112" cy="36" r="1.3"/><circle cx="131" cy="21" r="1.5"/><circle cx="150" cy="38" r="1.4"/><circle cx="100" cy="42" r="1.1"/><circle cx="141" cy="30" r="1.1"/><circle cx="121" cy="27" r="1"/></g>
    </g>
    <path d="M64 58 C90 66 150 66 176 58" stroke="#a5683f" stroke-width="2.4" fill="none"/>
    <path d="M176 58 C186 62 190 72 188 82" stroke="#a5683f" stroke-width="1.8" fill="none"/>
    <g class="jar-tag" transform="translate(188 82) rotate(14)">
      <path d="M-24 0 H24 V56 H-24 Z" fill="#e8d2b0" stroke="#c9ad85" stroke-width="1"/>
      <circle cx="0" cy="7" r="3" fill="none" stroke="#a5683f" stroke-width="1.4"/>
      <text x="0" y="30" text-anchor="middle" class="jar-tag-t">${label.split(" ")[0] || ""}</text>
      <text x="0" y="46" text-anchor="middle" class="jar-tag-s">${label.split(" ").slice(1).join(" ")}</text>
    </g>
  </svg>`;
}

const fill = (tpl, n) => String(tpl).replace("{n}", n);

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const reasons = (c.reasons || []).slice(0, TOTAL);
  const N = reasons.length;
  let opened = new Set((ctx.state.get("opened", []) || []).filter((i) => i < N));
  const save = () => ctx.state.set("opened", [...opened]);

  const inner = h("div.scene-inner.rn");
  const head = h("header.rn-head", {}, h("span.k-eyebrow", { text: c.eyebrow }), h("p.k-sub", { text: c.intro }));
  const jar = h("button.rn-jar", { type: "button", "aria-label": c.jarLabel || c.label, html: jarSvg(c.label || "29 reasons") });
  const hint = h("p.rn-hint.k-hand", { "aria-hidden": "true" }, h("span", { text: c.tapHint }));
  const stage = h("div.rn-stage", {}, jar, hint);
  const count = h("p.rn-count.k-eyebrow", { "aria-live": "polite" });
  const allBtn = h("button.k-link.rn-all", { type: "button", text: c.readAll });
  const foot = h("div.rn-foot", {}, count, allBtn);
  inner.append(head, stage, foot);
  const live = h("p.sr-only", { "aria-live": "polite" });
  el.append(inner, live);

  const pile = [...jar.querySelectorAll(".jn")];

  function sync() {
    const left = N - opened.size;
    pile.forEach((g, i) => g.classList.toggle("gone", i >= left));
    count.textContent = fill(c.count, opened.size);
    jar.classList.toggle("empty", left === 0);
    if (left === 0) hint.firstChild.textContent = c.empty;
    hint.classList.toggle("on", opened.size === 0 || left === 0);
  }
  sync();
  if (opened.size >= 3) ctx.done({ quiet: true });

  /* ---------------------------------------------------- the folded note */

  let note = null;
  let busy = false;

  function buildNote(i) {
    const body = () => h("div.rn-body", {},
      h("span.rn-no", { text: `No. ${i + 1}` }),
      h("p.rn-text", { text: reasons[i] }),
      h("span.rn-sig", { text: "— A." }));
    const panel = (k, back) => {
      const front = h("div.face.front", {}, body());
      front.firstChild.style.top = `calc(var(--h) / -3 * ${k})`;
      if (k !== 1) front.setAttribute("aria-hidden", "true");
      const p = h(`div.rn-p.p${k}`, {}, front);
      if (back) p.append(h("div.face.back", {}, k === 2 ? h("span.rn-seal", { "aria-hidden": "true" }) : ""));
      return p;
    };
    const paper = h("div.rn-note", { style: `--paper:${COLORS[i % COLORS.length]}` }, panel(1, false), panel(0, true), panel(2, true));
    const another = h("button.k-btn.small", { type: "button", text: N - opened.size > 0 ? c.another : c.close });
    const close = h("button.k-btn.small.ghost", { type: "button", text: c.close });
    const actions = h("div.rn-actions", {}, another, close);
    const wrap = h("div.rn-out", { role: "group", "aria-label": `No. ${i + 1}` }, paper, actions);
    return { wrap, paper, another, close };
  }

  const anim = (node, kf, opts) => node.animate(kf, { fill: "forwards", ...opts }).finished.catch(() => {});

  async function fold(paper, dir) {
    // dir = 1 unfold, -1 fold
    const p0 = paper.querySelector(".p0"), p2 = paper.querySelector(".p2");
    const D = ctx.reduced ? 1 : 360;
    const open = "perspective(900px) rotateX(0deg)";
    const shut0 = "perspective(900px) rotateX(-179.5deg)";
    const shut2 = "perspective(900px) rotateX(179.5deg)";
    if (dir > 0) {
      ctx.sfx("paper");
      await anim(p2, [{ transform: shut2 }, { transform: open }], { duration: D, easing: "cubic-bezier(.3,.7,.3,1)" });
      ctx.sfx("paper", 0.02);
      await anim(p0, [{ transform: shut0 }, { transform: open }], { duration: D, easing: "cubic-bezier(.3,.7,.3,1)" });
    } else {
      ctx.sfx("paper");
      await anim(p0, [{ transform: open }, { transform: shut0 }], { duration: D * 0.8, easing: "cubic-bezier(.6,0,.6,1)" });
      await anim(p2, [{ transform: open }, { transform: shut2 }], { duration: D * 0.8, easing: "cubic-bezier(.6,0,.6,1)" });
    }
  }

  function pick() {
    const pool = [];
    for (let i = 0; i < N; i++) if (!opened.has(i)) pool.push(i);
    if (!pool.length) return -1;
    const last = c.lastFirst === false ? -1 : N - 1;
    const early = pool.filter((i) => i !== last);
    const from = early.length ? early : pool;
    return from[Math.floor(Math.random() * from.length)];
  }

  async function takeNote() {
    if (busy) return;
    const i = pick();
    if (i < 0) {
      jar.animate([{ rotate: "0deg" }, { rotate: "-4deg" }, { rotate: "3deg" }, { rotate: "0deg" }], { duration: 420 });
      ctx.sfx("tap");
      return;
    }
    busy = true;
    hint.classList.remove("on");
    // the jar wobbles, the lid lifts, and the top note hops out
    const pileTop = pile[N - opened.size - 1];
    ctx.sfx("pop");
    ctx.haptic(10);
    if (!ctx.reduced) {
      jar.animate([{ rotate: "0deg" }, { rotate: "-5deg" }, { rotate: "4deg" }, { rotate: "-2deg" }, { rotate: "0deg" }], { duration: 520, easing: "ease-in-out" });
      jar.querySelector(".jar-lid")?.animate([{ transform: "none" }, { transform: "translate(-6px,-26px) rotate(-14deg)", offset: 0.35 }, { transform: "translate(-6px,-26px) rotate(-14deg)", offset: 0.7 }, { transform: "none" }], { duration: 1100, easing: "ease-in-out" });
    }
    opened.add(i);
    save();
    sync();
    if (pileTop) pileTop.classList.add("gone");

    const n = buildNote(i);
    note = n;
    inner.append(n.wrap);
    stage.classList.add("dim");
    foot.classList.add("dim");
    n.paper.querySelector(".p0").style.transform = "perspective(900px) rotateX(-179.5deg)";
    n.paper.querySelector(".p2").style.transform = "perspective(900px) rotateX(179.5deg)";
    n.actions = n.wrap.querySelector(".rn-actions");
    n.actions.style.opacity = "0";

    // fly from the mouth of the jar to the middle
    const jr = jar.getBoundingClientRect();
    const pr = n.paper.getBoundingClientRect();
    const dx = jr.left + jr.width / 2 - (pr.left + pr.width / 2);
    const dy = jr.top + jr.height * 0.2 - (pr.top + pr.height / 2);
    if (!ctx.reduced) {
      ctx.sfx("whoosh", 0.1);
      await anim(n.paper, [
        { transform: `translate(${dx}px, ${dy}px) scale(.22) rotate(-24deg)`, opacity: 0 },
        { transform: `translate(${dx * 0.5}px, ${dy - 80}px) scale(.5) rotate(10deg)`, opacity: 1, offset: 0.45 },
        { transform: "none", opacity: 1 },
      ], { duration: 760, easing: "cubic-bezier(.3,.6,.3,1)" });
    }
    await fold(n.paper, 1);
    n.paper.getAnimations().forEach((a) => a.commitStyles?.());
    live.textContent = `No. ${i + 1}. ${reasons[i]}`;
    n.actions.animate([{ opacity: 0, translate: "0 8px" }, { opacity: 1, translate: "0 0" }], { duration: 380, fill: "forwards", easing: "ease-out" });
    n.actions.style.opacity = "";
    n.another.addEventListener("click", () => putBack(N - opened.size > 0), { signal });
    n.close.addEventListener("click", () => putBack(false), { signal });
    (ctx.reduced ? n.close : n.another).focus({ preventScroll: true });
    if (opened.size === 3) ctx.done();
    if (opened.size === N) ctx.done();
    busy = false;
  }

  async function putBack(thenAnother) {
    if (busy || !note) return;
    busy = true;
    const n = note;
    note = null;
    n.actions.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" });
    await fold(n.paper, -1);
    if (!ctx.reduced) {
      const cr = count.getBoundingClientRect();
      const pr = n.paper.getBoundingClientRect();
      await anim(n.paper, [
        { transform: "none", opacity: 1 },
        { transform: `translate(${cr.left + cr.width / 2 - (pr.left + pr.width / 2)}px, ${cr.top - (pr.top + pr.height / 2)}px) scale(.18) rotate(16deg)`, opacity: 0 },
      ], { duration: 520, easing: "cubic-bezier(.55,0,.4,1)" });
      count.animate([{ scale: "1" }, { scale: "1.12" }, { scale: "1" }], { duration: 300 });
    }
    n.wrap.remove();
    stage.classList.remove("dim");
    foot.classList.remove("dim");
    busy = false;
    if (thenAnother) takeNote();
    else jar.focus({ preventScroll: true });
  }

  jar.addEventListener("click", takeNote, { signal });

  /* ------------------------------------------------------ read them all */

  function readAll() {
    if (busy) return;
    const list = h("ol.rn-list", {}, ...reasons.map((r, i) => h("li", { style: `--paper:${COLORS[i % COLORS.length]};--r:${((i * 37) % 5) - 2}deg` },
      h("span.rn-no", { text: `No. ${i + 1}` }), h("span.rn-li", { text: r }))));
    const done = h("button.k-btn.small", { type: "button", text: c.allClose });
    const sheet = h("div.rn-sheet", { role: "dialog", "aria-modal": "true", "aria-label": c.allTitle },
      h("div.rn-sheet-in", {}, h("h2.rn-sheet-h.k-hand", { text: c.allTitle }), list, h("div.rn-sheet-foot", {}, done)));
    el.append(sheet);
    if (!ctx.reduced) sheet.animate([{ opacity: 0, translate: "0 24px" }, { opacity: 1, translate: "0 0" }], { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" });
    ctx.sfx("pageturn");
    for (let i = 0; i < N; i++) opened.add(i);
    save();
    const close = async () => {
      if (!ctx.reduced) await sheet.animate([{ opacity: 1 }, { opacity: 0, translate: "0 16px" }], { duration: 260, fill: "forwards" }).finished.catch(() => {});
      sheet.remove();
      sync();
      allBtn.focus({ preventScroll: true });
    };
    done.addEventListener("click", close, { signal });
    sheet.querySelector(".rn-sheet-h").focus?.();
    ctx.done();
  }
  allBtn.addEventListener("click", readAll, { signal });

  if (!ctx.reduced) {
    jar.animate([{ opacity: 0, translate: "0 24px", rotate: "-3deg" }, { opacity: 1, translate: "0 0", rotate: "0deg" }], { duration: 900, easing: "cubic-bezier(.16,1,.3,1)" });
  }
}
