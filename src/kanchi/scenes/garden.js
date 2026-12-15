/**
 * 24 · Plant our little garden. Seven patches of soil; tap one and the
 * watering can floats over, tips, waters it — and a stem draws itself up
 * into a flower. Each flower is something I hope we grow. When all seven are
 * up, the light turns golden and the two of us are on a bench in front of
 * them. Tapping a bloom later makes it wiggle (and finds an egg, once).
 */
import { couple } from "../art/characters.js";
import { bench, cloud, glow, gradient, softFilter } from "../art/scenery.js";
import { h, wait } from "../core/ui.js";
import css from "./garden.css?inline";

export { css };

const VW = 360;
const VH = 420;
const SOIL = 336;
const XS = Array.from({ length: 7 }, (_, i) => Math.round(40 + i * 46.67));
const TOPS = [204, 166, 192, 150, 184, 162, 146];
const DX = [-4, 3, -2, 4, -3, 2, 0];
const INK = ["#c4587a", "#b88a1c", "#8a7a52", "#c9733a", "#5d78b8", "#c25a32", "#b3263e"];

const petals = (n, ry, cy, fill, rx = ry * 0.5, stroke = "") =>
  Array.from({ length: n }, (_, i) => `<ellipse cx="0" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${stroke} transform="rotate(${(360 / n) * i})"/>`).join("");

/** Seven flowers, each centred on (0,0). */
const BLOOM = [
  // kindness — pink cosmos
  `${petals(8, 9, -9, "#f2a7bd", 4.8)}${petals(8, 6, -6, "#f7c3d2", 2.6)}<circle r="4.6" fill="#f6d27a"/><circle r="2" fill="#e3a93f"/>`,
  // patience — sunflower
  `${petals(16, 10.5, -12, "#f6c445", 3.4)}${petals(16, 8, -9, "#f2b632", 2.6)}<circle r="7.5" fill="#7a5233"/>${[[-2, -2], [2, 1], [-1, 3], [3, -3], [0, 0]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#a8774d"/>`).join("")}`,
  // laughter — daisy
  `${petals(13, 9.5, -9.5, "#fffaf3", 3.4, 'stroke="#eadfd0" stroke-width=".6"')}<circle r="4.8" fill="#f6c445"/><circle cx="-1.2" cy="-1.4" r="1.4" fill="#fde39a"/>`,
  // friendship — peach tulip
  `<path d="M-10 -4 C-13 -18 -6 -24 0 -18 C6 -24 13 -18 10 -4 C6 6 -6 6 -10 -4Z" fill="#f6b97a"/><path d="M-4 -2 C-6 -14 0 -22 0 -22 C0 -22 6 -14 4 -2 C2 3 -2 3 -4 -2Z" fill="#fbd3a6"/><path d="M-10 -4 C-8 2 -4 5 0 5" stroke="#e39a5c" stroke-width="1" fill="none"/>`,
  // understanding — forget-me-nots
  [[-7, -4], [6, -6], [0, 5], [-2, -12], [9, 4]].map(([x, y], i) => `<g transform="translate(${x} ${y}) scale(${i === 3 ? 0.8 : 1})">${petals(5, 3.2, -3.2, i % 2 ? "#9fb7e6" : "#aec4ef", 2.8)}<circle r="1.6" fill="#f6d27a"/></g>`).join(""),
  // adventures — poppy
  `${[0, 60, 120, 180, 240, 300].map((a) => `<circle cx="0" cy="-7" r="8" fill="${a % 120 ? "#f08a5d" : "#e9774a"}" transform="rotate(${a})"/>`).join("")}<circle r="4.2" fill="#4a2a2a"/>${[0, 72, 144, 216, 288].map((a) => `<line x1="0" y1="0" x2="0" y2="-6" stroke="#4a2a2a" stroke-width=".8" transform="rotate(${a})"/>`).join("")}`,
  // love — a rose
  `<path d="M-13 2 C-16 -10 -8 -18 0 -14 C8 -18 16 -10 13 2 C10 10 -10 10 -13 2Z" fill="#b3263e"/><circle cy="-4" r="9" fill="#c9374f"/><path d="M-5 -4 C-5 -10 5 -10 5 -4 C5 1 -3 2 -3 -3 C-3 -6 2 -6 2 -3" stroke="#8f1d33" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M-12 0 C-8 6 8 6 12 0" stroke="#8f1d33" stroke-width="1" fill="none" opacity=".6"/>`,
];

const leaf = (x, y, a, s = 1.2) => `<path class="leaf" d="M0 0 C6 -8 16 -8 20 -2 C14 2 6 4 0 0Z" fill="#7f9c74" transform="translate(${x} ${y}) rotate(${a}) scale(${s})"/>`;

function plot(i) {
  const x = XS[i];
  const top = TOPS[i];
  const tx = x + DX[i];
  const midY = (SOIL + top) / 2;
  const d = `M${x} ${SOIL} C${x + DX[i] * 2} ${midY + 30} ${tx - DX[i] * 2} ${midY - 20} ${tx} ${top + 4}`;
  const leaves = leaf(x + DX[i] * 0.6, SOIL - (SOIL - top) * 0.32, -30, 0.9) + leaf(x + DX[i] * 0.4, SOIL - (SOIL - top) * 0.52, 210, 0.8);
  return `<g class="plot" data-i="${i}" role="button" tabindex="0" aria-label="Seed ${i + 1} of 7">
    <rect x="${x - 23}" y="110" width="46" height="${372 - 110}" fill="transparent"/>
    <path class="stem" d="${d}" stroke="#6e9a63" stroke-width="3.6" fill="none" stroke-linecap="round"/>
    <g class="leaves">${leaves}</g>
    <g transform="translate(${tx} ${top}) scale(1.5)"><g class="bloom">${BLOOM[i]}</g></g>
    <ellipse class="mound" cx="${x}" cy="${SOIL + 2}" rx="19" ry="6.5"/>
    <g class="sprout"><path d="M${x} ${SOIL - 2} q-1 -6 -5 -8 M${x} ${SOIL - 2} q1 -5 5 -7" stroke="#7f9c74" stroke-width="2" fill="none" stroke-linecap="round"/></g>
  </g>`;
}

const can = `<g class="can-tilt">
  <path d="M-12 -2 L-40 -14" stroke="#7fa3a6" stroke-width="5" stroke-linecap="round"/>
  <path d="M-46 -20 L-38 -8 L-42 -6 L-49 -17Z" fill="#6c9396"/>
  <rect x="-15" y="-15" width="32" height="30" rx="7" fill="#95b9bb"/>
  <rect x="-15" y="-15" width="32" height="7" rx="3.5" fill="#a9c9ca"/>
  <path d="M4 -15 C6 -30 26 -30 22 -8" stroke="#7fa3a6" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M-8 2 C-4 -2 4 -2 8 2 C4 8 -4 8 -8 2Z" fill="#f2b8c6" opacity=".9"/>
</g>`;

const drops = Array.from({ length: 7 }, (_, i) => `<ellipse class="drop" cx="${(i % 3) * 3 - 3 + (i > 3 ? 1.5 : 0)}" cy="0" rx="1.4" ry="2.6" fill="#8fb8d8" style="animation-delay:${(i * 0.11).toFixed(2)}s"/>`).join("");

function gardenSvg(c) {
  const picket = Array.from({ length: 20 }, (_, i) => `<path d="M${6 + i * 18} 322 V292 l5 -6 l5 6 V322Z" fill="#fbf6ec" stroke="#e5dccb" stroke-width=".8"/>`).join("");
  return `<svg class="gd-svg" viewBox="0 34 ${VW} ${VH - 34}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="${c.title}">
    <defs>${softFilter}
      ${gradient("gd-sky", [[0, "#e7f0e2"], [1, "#f8f3e4"]])}
      ${gradient("gd-gold", [[0, "#ffcf94", 0.85], [0.55, "#ffe2b8", 0.45], [1, "#ffe9c9", 0]])}
      <clipPath id="gd-clip"><rect x="0" y="34" width="${VW}" height="${VH - 34}" rx="18"/></clipPath>
    </defs>
    <g clip-path="url(#gd-clip)">
    <rect width="${VW}" height="${VH}" fill="url(#gd-sky)"/>
    <rect class="gold" width="${VW}" height="${VH}" fill="url(#gd-gold)"/>
    <g class="sun">${glow(292, 70, 46, "#fff1c9", 0.9)}<circle cx="292" cy="70" r="20" fill="#fff3d0"/></g>
    ${cloud(40, 54, 0.9, "#ffffff", 0.85)}${cloud(176, 92, 0.6, "#ffffff", 0.7)}
    <path d="M0 262 C60 226 130 240 190 256 C250 270 310 236 360 246 L360 330 L0 330Z" fill="#cfdcc2"/>
    <path d="M0 290 C70 270 140 284 220 280 C280 276 320 266 360 272 L360 330 L0 330Z" fill="#bccfae"/>
    <g class="fence">${picket}<rect x="0" y="298" width="${VW}" height="4" fill="#efe7d8"/><rect x="0" y="312" width="${VW}" height="4" fill="#efe7d8"/></g>
    <rect x="0" y="372" width="${VW}" height="${VH - 372}" fill="#a9c29b"/>
    <path d="M0 374 C80 368 160 378 240 372 C300 368 330 374 360 372 L360 380 L0 380Z" fill="#9db78f"/>
    <rect x="10" y="334" width="340" height="12" rx="3" fill="#6e5443"/>
    ${Array.from({ length: 7 }, (_, i) => plot(i)).join("")}
    <g class="planter"><rect x="8" y="344" width="344" height="30" rx="4" fill="#b2865f"/><path d="M8 358 H352" stroke="#9c7350" stroke-width="1.4"/><rect x="8" y="344" width="344" height="5" rx="2" fill="#c49a72"/>
      ${[60, 150, 240, 320].map((x) => `<circle cx="${x}" cy="352" r="1.4" fill="#7d5a3c"/><circle cx="${x}" cy="366" r="1.4" fill="#7d5a3c"/>`).join("")}</g>
    <g class="drops" transform="translate(-100 -100)">${drops}</g>
    <g class="can" style="transform: translate(318px, 92px)">${can}</g>
    <g class="ending">
      ${bench(180, 412, 0.8, "#9a6b4a")}
      ${couple({ x: 180 - ((74 + 120) * 0.5) / 2, y: 410 - 204 * 0.5, s: 0.5, gap: 74, a: { pose: "sit", outfit: "kurta", eyes: "happy", tilt: 6 }, k: { pose: "sit", outfit: "sweater", eyes: "closed", tilt: -12, blush: true } })}
      <g class="fly f1"><path d="M0 0 C-6 -8 -12 -2 -6 2 C-10 6 -4 10 0 3 C4 10 10 6 6 2 C12 -2 6 -8 0 0Z" fill="#f2b8c6"/></g>
      <g class="fly f2"><path d="M0 0 C-6 -8 -12 -2 -6 2 C-10 6 -4 10 0 3 C4 10 10 6 6 2 C12 -2 6 -8 0 0Z" fill="#bca6da"/></g>
    </g>
    </g>
  </svg>`;
}

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const flowers = c.flowers || [];
  const grown = new Set((ctx.state.get("grown", []) || []).filter((i) => i >= 0 && i < 7));

  const holder = h("div.gd-wrap", { html: gardenSvg(c) });
  const count = h("span.k-eyebrow.gd-count");
  const value = h("h3.k-hand.gd-value");
  const note = h("p.gd-note");
  const cap = h("div.gd-cap", { "aria-live": "polite" }, count, value, note);
  const endLine = h("p.gd-end.k-hand", { text: c.end });
  const wrap = h("div.gd", {},
    h("header.gd-head.rise", {},
      h("div.gd-over", {}, h("span.k-eyebrow.gd-eyebrow", { text: c.eyebrow }), endLine),
      h("h2.k-title.gd-title", { text: c.title })),
    holder,
    cap);
  el.append(wrap);

  const svgEl = holder.querySelector("svg");
  const canEl = svgEl.querySelector(".can");
  const dropsEl = svgEl.querySelector(".drops");
  const plotEl = (i) => svgEl.querySelector(`.plot[data-i="${i}"]`);

  const say = (i) => {
    const f = flowers[i] || {};
    cap.classList.remove("hint", "swap");
    void cap.offsetWidth;
    cap.classList.add("swap");
    count.textContent = `${grown.size} / 7`;
    value.textContent = f.value || "";
    value.style.color = INK[i];
    note.textContent = f.note || "";
  };
  const hint = () => {
    cap.classList.add("hint");
    count.textContent = "";
    value.textContent = c.hint;
    value.style.color = "";
    note.textContent = "";
  };

  const bloomNow = (i) => {
    const g = plotEl(i);
    g.classList.add("grown");
    g.setAttribute("aria-label", flowers[i]?.value || `Flower ${i + 1}`);
  };

  const finish = (instant) => {
    svgEl.classList.add("all");
    wrap.classList.add("all");
    ctx.done();
    if (instant) return;
    if (!endLine.offsetParent) ctx.toast(c.end, "", 5200);
    ctx.sfx("success");
    ctx.haptic([10, 40, 10]);
  };

  let busy = false;
  let egged = false;
  const water = async (i) => {
    const g = plotEl(i);
    if (grown.has(i)) {
      // a bloomed flower: wiggle, re-read, and (once) an egg
      g.classList.remove("wiggle");
      void g.getBoundingClientRect();
      g.classList.add("wiggle");
      ctx.later(() => g.classList.remove("wiggle"), 900);
      ctx.sfx("pop");
      say(i);
      if (!egged) {
        egged = true;
        const r = g.querySelector(".bloom").getBoundingClientRect();
        ctx.egg("bloom", { x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }
      return;
    }
    if (busy) return;
    busy = true;
    grown.add(i);
    ctx.state.set("grown", [...grown]);
    const x = XS[i];
    if (!ctx.reduced) {
      canEl.style.transform = `translate(${x + 41}px, 236px)`;
      ctx.sfx("whoosh");
      await wait(520);
      canEl.classList.add("pour");
      dropsEl.setAttribute("transform", `translate(${x} 252)`);
      dropsEl.classList.add("on");
      ctx.sfx("water");
      await wait(1000);
      canEl.classList.remove("pour");
      dropsEl.classList.remove("on");
      g.classList.add("wet");
      canEl.style.transform = "translate(318px, 92px)";
    } else {
      ctx.sfx("water");
      g.classList.add("wet");
    }
    bloomNow(i);
    ctx.later(() => { ctx.sfx("sparkle"); ctx.haptic(8); }, ctx.reduced ? 0 : 1150);
    say(i);
    await wait(ctx.reduced ? 80 : 700);
    busy = false;
    if (grown.size === 7) ctx.later(() => finish(false), ctx.reduced ? 300 : 1600);
  };

  for (let i = 0; i < 7; i++) {
    const g = plotEl(i);
    if (grown.has(i)) { g.classList.add("pre", "wet"); bloomNow(i); }
    g.addEventListener("click", () => water(i), { signal });
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); water(i); }
    }, { signal });
  }

  if (grown.size === 7) {
    svgEl.classList.add("pre");
    hint();
    value.textContent = c.again || "";
    finish(true);
  } else if (grown.size) say([...grown].pop());
  else hint();

  await wait(60);
  wrap.querySelector(".gd-head").classList.add("in");
}
