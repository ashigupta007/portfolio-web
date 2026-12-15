/**
 * 25 · A glimpse of growing old together. Six frames, told like stories:
 * the two of us stand in exactly the same spot while the world changes
 * behind us and we change with it — outfits, then grey hair, then still
 * holding hands. Tap right for next, left for back, hold to pause. It ends
 * on one line and a "watch again". No children, careers or rituals assumed.
 */
import { couple } from "../art/characters.js";
import { cloud, fairyLights, glow, gradient, heart, plant, softFilter, star, tree } from "../art/scenery.js";
import { h, wait } from "../core/ui.js";
import css from "./years.css?inline";

export { css };

const VW = 360;
const VH = 420;
const G = 384;
const S = 0.95;
const GAP = 84;
const X0 = 180 - ((GAP + 120) * S) / 2;
const Y0 = G - 204 * S;
const DWELL = 4800;

const bag = `<g transform="translate(0 6)"><rect x="-4" y="-20" width="6" height="18" rx="3" fill="#e9c27a" transform="rotate(-14)"/><path d="M2 -4 l3 -14 M6 -4 l7 -12" stroke="#7f9c74" stroke-width="3.4" stroke-linecap="round"/><path d="M-11 -4 L11 -4 L9 20 L-9 20Z" fill="#d9b27a"/><path d="M-11 -4 L11 -4 L10.6 0 L-10.6 0Z" fill="#c9a065"/></g>`;
const pot = `<g transform="translate(0 4) scale(.62)">${plant(0, 10, 1, "#c98b6b")}</g>`;
const map = `<g transform="translate(0 4)"><rect x="-13" y="-4" width="26" height="18" fill="#f6efdc" stroke="#c9b28f" stroke-width="1"/><path d="M-4 -4 V14 M5 -4 V14" stroke="#c9b28f" stroke-width="1"/><path d="M-10 9 C-5 2 2 12 10 2" stroke="#b3263e" stroke-width="1.4" stroke-dasharray="2 2" fill="none"/></g>`;
const camera = `<g transform="translate(0 4)"><rect x="-11" y="-5" width="22" height="15" rx="3" fill="#3d3a40"/><rect x="-8" y="-9" width="7" height="4" rx="1" fill="#3d3a40"/><circle cx="1" cy="2.5" r="5" fill="#8fa6b8" stroke="#22202a" stroke-width="2"/><circle cx="7" cy="-2" r="1.2" fill="#f6d27a"/></g>`;

const pair = (a, k) => couple({ x: X0, y: Y0, s: S, gap: GAP, a, k });

const petals = (n, color) => Array.from({ length: n }, (_, i) =>
  `<ellipse class="fall" cx="${(i * 53) % VW}" cy="-10" rx="3.2" ry="2" fill="${color[i % color.length]}" style="animation-delay:${((i * 0.47) % 4).toFixed(2)}s;animation-duration:${(4 + (i % 4) * 0.8).toFixed(1)}s"/>`).join("");
const leaves = (n) => Array.from({ length: n }, (_, i) =>
  `<path class="fall" d="M${(i * 61) % VW} -10 c4 -4 10 -2 10 3 c-4 4 -10 2 -10 -3Z" fill="${["#d9834a", "#e9a95a", "#c4603e"][i % 3]}" style="animation-delay:${((i * 0.61) % 5).toFixed(2)}s;animation-duration:${(5 + (i % 3)).toFixed(1)}s"/>`).join("");

const FRAMES = [
  // today
  () => `${gradient("yr0", [[0, "#fde7d6"], [1, "#f6d3cc"]])}<rect width="${VW}" height="${VH}" fill="url(#yr0)"/>
    ${glow(270, 110, 60, "#ffe9c4", 0.8)}<circle cx="270" cy="110" r="26" fill="#ffe2b3"/>
    ${cloud(40, 70, 1.1, "#fff8f1")}${cloud(200, 150, 0.7, "#fff8f1", 0.8)}
    <path d="M0 330 C90 312 180 338 260 324 C310 316 340 322 360 320 L360 ${VH} L0 ${VH}Z" fill="#efd2bf"/>
    ${tree(40, 352, 0.75, "#a9bf98", "#95ad86")}${tree(326, 348, 0.6, "#b6c9a5", "#9fb58f")}
    <rect y="${G - 4}" width="${VW}" height="${VH - G + 4}" fill="#e8c8b4"/>
    ${heart(180, 170, 9, "#e07a8a", "float")}
    ${pair({ outfit: "polo", eyes: "happy" }, { outfit: "saree", eyes: "happy", blush: true })}`,
  // newly married
  () => `${gradient("yr1", [[0, "#fbe3ea"], [1, "#f2cfdc"]])}<rect width="${VW}" height="${VH}" fill="url(#yr1)"/>
    ${glow(180, 120, 90, "#fff1dc", 0.7)}
    ${fairyLights(-10, 56, 370, 50, 46, 15)}
    <g transform="translate(180 128)"><circle cx="-7" cy="0" r="10" fill="none" stroke="#c9a35b" stroke-width="3"/><circle cx="7" cy="0" r="10" fill="none" stroke="#e3c37a" stroke-width="3"/>${star(13, -10, 2, "#fff6d8", "tw")}</g>
    <rect y="${G - 4}" width="${VW}" height="${VH - G + 4}" fill="#ebcbd3"/>
    <g class="fallers">${petals(16, ["#f2a7bd", "#fffaf3", "#e9c27a"])}</g>
    ${pair({ outfit: "kurta", eyes: "happy", mouth: "grin", blush: true }, { outfit: "lehenga", eyes: "happy", mouth: "grin", blush: true, tilt: -6 })}`,
  // everyday life
  () => `<rect width="${VW}" height="${VH}" fill="#f3e7d7"/>
    <rect x="200" y="60" width="116" height="140" rx="6" fill="#dcebf0"/><path d="M200 130 H316 M258 60 V200" stroke="#f3e7d7" stroke-width="6"/>
    <rect x="194" y="54" width="128" height="152" rx="8" fill="none" stroke="#e6d3bd" stroke-width="8"/>
    <rect x="188" y="204" width="140" height="8" rx="3" fill="#d6bfa5"/>
    ${plant(222, 204, 0.8)}${plant(262, 204, 0.6, "#b7798f")}${plant(298, 204, 0.75, "#8fa6b8")}
    <rect x="30" y="92" width="110" height="6" rx="2" fill="#c9a585"/>
    <rect x="40" y="70" width="14" height="22" rx="3" fill="#f2b8c6"/><rect x="60" y="76" width="12" height="16" rx="3" fill="#f6d27a"/><rect x="78" y="66" width="16" height="26" rx="3" fill="#bca6da"/><circle cx="112" cy="84" r="8" fill="#8fa68a"/>
    <rect y="${G - 4}" width="${VW}" height="${VH - G + 4}" fill="#dcc2a6"/>
    ${pair({ outfit: "sweater", age: 0.15, arms: { l: [34, -8] }, holdL: bag, eyes: "happy" }, { outfit: "sweater", age: 0.15, arms: { r: [34, -8] }, holdR: pot, eyes: "happy", mouth: "grin" })}`,
  // years of adventures
  () => `${gradient("yr3", [[0, "#cfe3ea"], [1, "#f6ecdb"]])}<rect width="${VW}" height="${VH}" fill="url(#yr3)"/>
    ${cloud(60, 60, 0.9, "#ffffff")}${cloud(250, 96, 0.7, "#ffffff", 0.85)}
    <path d="M-10 300 L70 170 L120 240 L180 140 L260 260 L300 210 L370 300Z" fill="#a9bdb6"/>
    <path d="M70 170 L84 192 L76 188 L66 198 L60 188Z M180 140 L196 166 L186 162 L176 172 L168 160Z" fill="#fffaf3"/>
    <path d="M0 300 C80 290 140 306 220 296 C290 288 330 300 360 296 L360 ${VH} L0 ${VH}Z" fill="#b9cfa8"/>
    <path d="M240 ${VH} C230 360 280 330 300 300" stroke="#d9c3a0" stroke-width="16" fill="none"/>
    <path d="M240 ${VH} C230 360 280 330 300 300" stroke="#fffaf3" stroke-width="1.4" stroke-dasharray="6 6" fill="none"/>
    <rect y="${G - 4}" width="${VW}" height="${VH - G + 4}" fill="#a9c29b"/>
    ${pair({ outfit: "polo", age: 0.35, arms: { l: [34, -8] }, holdL: map, eyes: "happy", mouth: "grin" }, { outfit: "saree", age: 0.35, arms: { r: [34, -8] }, holdR: camera, eyes: "wink" })}`,
  // growing older
  () => `${gradient("yr4", [[0, "#f8dfc4"], [1, "#efcaa8"]])}<rect width="${VW}" height="${VH}" fill="url(#yr4)"/>
    ${glow(80, 120, 60, "#ffe7c2", 0.7)}
    ${tree(56, 352, 1.05, "#e3a35e", "#d0884a")}${tree(312, 350, 0.95, "#e9b46a", "#cf7d43")}
    <path d="M0 330 C100 318 220 336 360 322 L360 ${VH} L0 ${VH}Z" fill="#e2bd98"/>
    <rect y="${G - 4}" width="${VW}" height="${VH - G + 4}" fill="#d6ae8a"/>
    <g class="fallers">${leaves(12)}</g>
    ${pair({ outfit: "sweater", age: 0.7, eyes: "happy", mouth: "grin" }, { outfit: "sweater", age: 0.7, eyes: "happy", mouth: "grin", blush: true })}`,
  // still holding hands
  () => `${gradient("yr5", [[0, "#6e5a8e"], [0.55, "#e7a19a"], [1, "#f8cfa8"]])}<rect width="${VW}" height="${VH}" fill="url(#yr5)"/>
    ${[[40, 40], [110, 70], [300, 36], [330, 90], [200, 28], [70, 120]].map(([x, y], i) => star(x, y, 1.6, "#fff3d6", i % 2 ? "tw" : "tw slow")).join("")}
    ${glow(180, 312, 90, "#ffd9a0", 0.85)}<circle cx="180" cy="318" r="44" fill="#ffd49a"/>
    <path d="M0 322 C90 312 270 312 360 322 L360 ${VH} L0 ${VH}Z" fill="#8f6f84"/>
    <rect y="${G - 4}" width="${VW}" height="${VH - G + 4}" fill="#7d5f75"/>
    <ellipse cx="180" cy="${G + 2}" rx="110" ry="6" fill="#3d2a3f" opacity=".25"/>
    ${heart(180, 196, 8, "#f6c3cf", "float")}
    ${pair({ outfit: "kurta", age: 1, eyes: "happy", tilt: 6 }, { outfit: "saree", age: 1, eyes: "closed", tilt: -8, blush: true })}`,
];

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const stages = (c.stages || []).slice(0, FRAMES.length);
  const n = stages.length;

  const bars = h("div.yr-bars", { "aria-hidden": "true" }, ...stages.map(() => h("i", {}, h("b"))));
  const pic = h("div.yr-pic", {
    html: `<svg viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${c.title}"><defs>${softFilter}</defs>${FRAMES.slice(0, n).map((f, i) => `<g class="fr" data-i="${i}">${f()}</g>`).join("")}</svg>`,
  });
  const label = h("span.k-eyebrow.yr-label");
  const line = h("p.yr-line");
  const text = h("div.yr-text", { "aria-live": "polite" }, label, line);
  const closing = h("p.yr-closing.k-hand", { text: c.closing });
  const replay = h("button.k-btn.ghost.small.yr-replay", { type: "button", text: c.replay || "Watch again" });
  const hint = h("p.yr-hint", { text: c.hint });
  const prevZone = h("button.yr-zone.prev", { type: "button", "aria-label": "Previous" });
  const nextZone = h("button.yr-zone.next", { type: "button", "aria-label": "Next" });
  const wrap = h("div.yr", {},
    h("header.yr-head.rise", {}, h("span.k-eyebrow", { text: c.eyebrow }), h("h2.k-title.yr-title", { text: c.title })),
    bars,
    h("div.yr-stage", {}, pic, prevZone, nextZone),
    h("div.yr-foot", {}, text, h("div.yr-end", {}, closing, replay), hint));
  el.append(wrap);

  const frames = [...pic.querySelectorAll(".fr")];
  let at = -1;
  let ended = false;
  let paused = false;

  const show = (i) => {
    i = Math.max(0, Math.min(n - 1, i));
    if (i === at && !ended) return;
    at = i;
    ended = false;
    wrap.classList.remove("ended");
    frames.forEach((f, k) => f.classList.toggle("on", k === i));
    [...bars.children].forEach((b, k) => {
      b.classList.toggle("done", k < i);
      b.classList.toggle("on", k === i);
      const bar = b.firstChild;
      bar.style.animation = "none";
      void bar.offsetWidth;
      bar.style.animation = "";
    });
    text.classList.remove("swap");
    void text.offsetWidth;
    text.classList.add("swap");
    label.textContent = stages[i].label;
    line.textContent = stages[i].line;
    if (i > 0) ctx.sfx("slide");
  };

  const end = () => {
    if (ended) return;
    ended = true;
    [...bars.children].forEach((b) => { b.classList.remove("on"); b.classList.add("done"); });
    wrap.classList.add("ended");
    ctx.sfx("chime");
    ctx.state.set("seen", true);
    ctx.done();
  };

  const forward = () => { hint.classList.add("gone"); if (at < n - 1) show(at + 1); else end(); };
  const back = () => { hint.classList.add("gone"); if (ended) show(n - 1); else show(at - 1); };

  // auto-advance: the active bar's CSS animation is the clock
  if (!ctx.reduced) {
    bars.addEventListener("animationend", (e) => {
      if (e.target.parentElement?.classList.contains("on") && !paused) forward();
    }, { signal });
  } else wrap.classList.add("manual");
  wrap.style.setProperty("--dwell", `${DWELL}ms`);

  // tap = step, hold = pause
  let downAt = 0;
  let holdT = 0;
  const pause = (on) => { paused = on; wrap.classList.toggle("paused", on); };
  [prevZone, nextZone].forEach((z) => {
    z.addEventListener("pointerdown", () => {
      downAt = performance.now();
      clearTimeout(holdT);
      holdT = setTimeout(() => pause(true), 220);
    }, { signal });
    const release = () => { clearTimeout(holdT); if (paused) pause(false); };
    z.addEventListener("pointerup", release, { signal });
    z.addEventListener("pointercancel", release, { signal });
    z.addEventListener("pointerleave", release, { signal });
    z.addEventListener("click", () => {
      if (performance.now() - downAt > 320 && downAt) { downAt = 0; return; } // that was a hold
      downAt = 0;
      if (z === nextZone) forward(); else back();
    }, { signal });
  });
  replay.addEventListener("click", () => { ctx.sfx("tap"); show(0); }, { signal });
  el.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" && !ended) { e.stopPropagation(); forward(); }
    if (e.key === "ArrowLeft") { e.stopPropagation(); back(); }
  }, { signal });

  show(0);
  if (ctx.state.get("seen", false)) ctx.done();
  await wait(60);
  wrap.querySelector(".yr-head").classList.add("in");
  return () => clearTimeout(holdT);
}
