/**
 * 23 · Our little adventure map. An old paper map of places we haven't been
 * — kinds of places, never named ones. Tap a pin and the two of us walk
 * there along a dotted line; a postcard from "someday" slides in. Nothing
 * here claims a destination we've visited or agreed on.
 */
import { couple, props } from "../art/characters.js";
import { car, cloud, gradient, heart, mug, steam, tree } from "../art/scenery.js";
import { h, wait } from "../core/ui.js";
import css from "./map.css?inline";

export { css };

const VW = 360;
const VH = 450;
const DY = 25; // content sits a little lower on the taller sheet
const START = [196, 362];

const PINS = {
  mountains: [96, 98],
  rain: [286, 92],
  cafes: [178, 178],
  quiet: [70, 252],
  beach: [284, 236],
  road: [122, 314],
  new: [318, 336],
};

/** Little postcard pictures, 100×100. */
const VIG = {
  mountains: `${gradient("vg-m", [[0, "#cfe0ea"], [1, "#f4efe2"]])}<rect width="100" height="100" fill="url(#vg-m)"/>
    <circle cx="74" cy="28" r="10" fill="#f6d27a"/>
    <path d="M-4 86 L30 34 L52 66 L66 46 L104 92Z" fill="#8ea6a0"/><path d="M30 34 L38 46 L33 44 L27 50 L24 44Z M66 46 L72 55 L66 53 L61 57Z" fill="#fffaf3"/>
    <path d="M-4 100 L-4 80 C20 72 40 84 60 78 C80 72 92 80 104 76 L104 100Z" fill="#7f9c74"/>
    ${heart(50, 88, 4, "#d6455d")}`,
  beach: `<rect width="100" height="100" fill="#fbe6cf"/><rect y="46" width="100" height="22" fill="#9ccbd0"/>
    <path d="M0 50 q10 -4 20 0 t20 0 t20 0 t20 0 t20 0" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>
    <path d="M0 68 C30 62 70 64 100 60 L100 100 L0 100Z" fill="#f0d6a4"/>
    <circle cx="22" cy="22" r="9" fill="#f6c27a"/>
    <g transform="translate(66 92) scale(.5)">${props.umbrella("#d6455d")}</g>
    <path d="M18 88 h20 v-8 h-3 v3 h-3 v-3 h-3 v3 h-3 v-3 h-3 v3 h-2 v-3 h-3Z" fill="#d9b27a"/>`,
  cafes: `<rect width="100" height="100" fill="#f4e4d2"/><rect y="66" width="100" height="34" fill="#c99f7d"/>
    <rect y="64" width="100" height="5" fill="#dcb895"/>
    ${mug(36, 64, "#fffaf3", 2.4)}${mug(66, 64, "#fde9ec", 2.4)}
    ${steam(34, 30, 1.2)}${steam(64, 30, 1.2)}
    ${heart(36, 52, 3.5, "#c98b6b")}${heart(66, 52, 3.5, "#c98b6b")}
    <circle cx="16" cy="18" r="6" fill="#fff6d8" opacity=".9"/><circle cx="84" cy="14" r="5" fill="#fff6d8" opacity=".7"/>`,
  road: `${gradient("vg-r", [[0, "#ffd9b8"], [1, "#fbeee0"]])}<rect width="100" height="100" fill="url(#vg-r)"/>
    <circle cx="70" cy="32" r="12" fill="#f6b97a" opacity=".9"/>
    <path d="M0 64 C20 52 40 60 60 54 C76 50 90 56 100 52 L100 100 L0 100Z" fill="#a9c29b"/>
    <path d="M0 84 C30 76 70 80 100 74 L100 90 C70 96 30 92 0 98Z" fill="#7d7680"/>
    <path d="M4 90 C34 82 66 86 96 80" stroke="#fffaf3" stroke-width="1.4" stroke-dasharray="5 5" fill="none"/>
    ${car(52, 86, 0.3, "#b3263e")}${note(72, 62, 0.8, "#6b4e93")}`,
  rain: `<rect width="100" height="100" fill="#e9e3ee"/>
    <rect x="16" y="10" width="68" height="62" rx="4" fill="#9fb0c8"/>
    <g opacity=".85">${[22, 34, 46, 58, 70, 28, 52, 76].map((x, i) => `<line x1="${x}" y1="${14 + (i % 3) * 10}" x2="${x - 4}" y2="${26 + (i % 3) * 10}" stroke="#eef3fb" stroke-width="1.6" stroke-linecap="round"/>`).join("")}</g>
    <path d="M16 41 H84 M50 10 V72" stroke="#f5efe9" stroke-width="4"/>
    <rect x="12" y="70" width="76" height="8" rx="2" fill="#d9c4b3"/>
    ${mug(38, 70, "#fffaf3", 1.8)}${mug(60, 70, "#fde9ec", 1.8)}${steam(37, 50, 0.9)}${steam(59, 50, 0.9)}`,
  quiet: `<rect width="100" height="100" fill="#eef1e4"/>
    <path d="M0 78 C30 72 70 74 100 70 L100 100 L0 100Z" fill="#a9c29b"/>
    ${tree(18, 82, 0.42)}${tree(84, 80, 0.4, "#9bb593", "#86a07f")}
    <path d="M22 50 C40 70 62 70 80 50" stroke="#c98b8f" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M22 50 C40 64 62 64 80 50" stroke="#e7b8bc" stroke-width="2" fill="none"/>
    ${heart(51, 44, 4, "#d6455d")}
    <g opacity=".7"><text x="56" y="30" font-family="var(--f-hand)" font-size="11" fill="#6b5468">z</text><text x="62" y="23" font-family="var(--f-hand)" font-size="8" fill="#6b5468">z</text></g>`,
  new: `<rect width="100" height="100" fill="#e6eef0"/>
    ${cloud(8, 18, 0.5, "#fff")}${cloud(60, 60, 0.45, "#fff")}
    <path d="M10 82 C30 70 40 84 58 64" stroke="#8b3f5c" stroke-width="1.4" stroke-dasharray="3 4" fill="none"/>
    <g transform="translate(66 52) rotate(-24)"><path d="M-14 0 L16 -8 L0 8Z" fill="#fffaf3" stroke="#c9b8a6"/><path d="M-14 0 L16 -8 L-2 2Z" fill="#efe6da"/></g>
    <text x="74" y="36" font-family="var(--f-display)" font-size="22" font-style="italic" fill="#8b3f5c">?</text>`,
};

function note(x, y, s, fill) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 L0 -12 L8 -14 L8 -3" stroke="${fill}" stroke-width="1.6" fill="none"/><ellipse cx="-2" cy="1" rx="3" ry="2.3" fill="${fill}"/><ellipse cx="6" cy="-1.6" rx="3" ry="2.3" fill="${fill}"/></g>`;
}

const pinShape = `<ellipse class="pin-shadow" cx="0" cy="1" rx="7" ry="2.4" fill="#3d2a3f" opacity=".22"/>
  <g class="pin-body"><path d="M0 0 C-3 -6 -11 -12 -11 -21 A11 11 0 1 1 11 -21 C11 -12 3 -6 0 0Z"/>
  <circle class="pin-dot" cx="0" cy="-21" r="4.2" fill="#fffaf3"/>
  <path class="pin-heart" d="M0 -17.5 C-7 -22 -4 -27 0 -23.5 C4 -27 7 -22 0 -17.5Z" fill="#fffaf3"/></g>`;

function mapSvg(c) {
  const pins = Object.entries(PINS).map(([id, [x, y]]) => `
    <g class="pin" data-pin="${id}" role="button" tabindex="0" aria-label="${c.pins?.[id]?.name || id}" transform="translate(${x} ${y})">
      <circle cx="0" cy="-14" r="22" fill="transparent"/>${pinShape}
    </g>`).join("");

  const trees = [[40, 300], [56, 286], [30, 270], [100, 262], [112, 246], [24, 226], [118, 222]]
    .map(([x, y], i) => `<g transform="translate(${x} ${y})"><path d="M0 0 L-7 0 L0 -16 L7 0Z" fill="${i % 2 ? "#7f9c74" : "#93ad87"}"/><path d="M0 -6 L-8 4 L8 4Z" fill="${i % 2 ? "#93ad87" : "#7f9c74"}"/></g>`).join("");

  const houses = [[160, 196, "#e7b8bc"], [176, 202, "#f3e3c8"], [194, 194, "#bfd0dc"], [206, 206, "#e9c27a"], [168, 214, "#c9b6dc"], [188, 216, "#f2c6b0"]]
    .map(([x, y, f]) => `<g transform="translate(${x} ${y})"><rect x="-5" y="-8" width="10" height="9" fill="${f}" stroke="#8d6f5e" stroke-width=".6"/><path d="M-6.5 -8 L0 -14 L6.5 -8Z" fill="#a65b6b"/></g>`).join("");

  return `<svg class="map-svg" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="${c.title}">
    <defs>
      ${gradient("mp-paper", [[0, "#f6efdc"], [1, "#efe3c8"]], { x2: 1, y2: 1 })}
      ${gradient("mp-sea", [[0, "#cfe2e0"], [1, "#b2d0cf"]])}
      ${gradient("mp-fold", [[0, "#000", 0], [0.5, "#000", 0.07], [1, "#000", 0]], { x2: 1, y2: 0 })}
      ${gradient("mp-foldh", [[0, "#000", 0], [0.5, "#000", 0.06], [1, "#000", 0]])}
      <clipPath id="mp-clip"><rect x="6" y="6" width="${VW - 12}" height="${VH - 12}" rx="10"/></clipPath>
    </defs>
    <rect x="6" y="10" width="${VW - 12}" height="${VH - 12}" rx="10" fill="#2f3a2c" opacity=".14"/>
    <g clip-path="url(#mp-clip)">
      <rect width="${VW}" height="${VH}" fill="url(#mp-paper)"/>
      <g transform="translate(0 ${DY})">
      <path class="sea" d="M360 128 C326 146 300 170 312 200 C322 228 268 250 272 290 C276 318 248 352 254 400 L250 440 L360 440Z" fill="url(#mp-sea)"/>
      <path d="M360 128 C326 146 300 170 312 200 C322 228 268 250 272 290 C276 318 248 352 254 400 L250 440" stroke="#ead7ae" stroke-width="9" fill="none"/>
      <path d="M360 128 C326 146 300 170 312 200 C322 228 268 250 272 290 C276 318 248 352 254 400 L250 440" stroke="#8fb3b3" stroke-width="1.2" fill="none" stroke-dasharray="2 3" transform="translate(6 2)"/>
      <g stroke="#8fb3b3" stroke-width="1.3" fill="none" stroke-linecap="round" class="waves">
        <path d="M322 180 q5 -4 10 0 t10 0"/><path d="M300 270 q5 -4 10 0 t10 0"/><path d="M330 236 q5 -4 10 0 t10 0"/><path d="M286 372 q5 -4 10 0 t10 0"/>
      </g>
      <path d="M302 344 C300 330 314 322 326 326 C340 330 342 346 332 352 C320 360 304 356 302 344Z" fill="#efe3c8" stroke="#8fb3b3" stroke-width="1.2" stroke-dasharray="3 3"/>
      <text x="310" y="386" class="maplabel" font-size="11" text-anchor="middle">here be adventures</text>

      <g class="mtns">
        <path d="M14 132 L52 62 L78 104 L104 52 L142 120 L160 132Z" fill="#a9b9b0"/>
        <path d="M52 62 L60 76 L55 74 L49 80 L45 74Z M104 52 L113 68 L107 65 L100 72 L96 66Z" fill="#fffaf3"/>
        <path d="M14 132 L52 62 L56 132Z M78 104 L104 52 L108 132Z" fill="#94a79d" opacity=".55"/>
      </g>
      <g class="hill">
        <path d="M222 132 C240 96 300 92 340 128 Z" fill="#a9c29b"/>
        <rect x="270" y="104" width="16" height="13" fill="#f3e3c8" stroke="#8d6f5e" stroke-width=".7"/><path d="M268 104 L278 95 L288 104Z" fill="#a65b6b"/>
        <rect x="275" y="108" width="5" height="5" fill="#ffe3a8"/>
        ${cloud(256, 40, 0.62, "#d7dce8")}
        <g class="mp-rain" stroke="#9fb0c8" stroke-width="1.3" stroke-linecap="round">${[264, 274, 284, 294, 304].map((x, i) => `<line x1="${x}" y1="${58 + (i % 2) * 3}" x2="${x - 3}" y2="${68 + (i % 2) * 3}"/>`).join("")}</g>
      </g>
      <ellipse cx="72" cy="282" rx="30" ry="12" fill="url(#mp-sea)"/><path d="M58 282 q4 -3 8 0 t8 0" stroke="#8fb3b3" stroke-width="1.1" fill="none"/>
      ${trees}
      <g transform="translate(62 244)"><rect x="-8" y="-9" width="16" height="11" fill="#f3e3c8" stroke="#8d6f5e" stroke-width=".7"/><path d="M-10 -9 L0 -18 L10 -9Z" fill="#a65b6b"/><rect x="2" y="-21" width="3" height="6" fill="#8d6f5e"/></g>
      ${houses}
      <g transform="translate(212 186)"><circle r="7" fill="#fffaf3" stroke="#c98b6b" stroke-width="1.2"/>${mug(0, 4, "#fffaf3", 0.7)}</g>
      <path class="road" d="M0 340 C40 330 70 330 100 320 C140 306 150 270 160 240 C166 222 172 214 180 210" stroke="#d9c3a0" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M0 340 C40 330 70 330 100 320 C140 306 150 270 160 240 C166 222 172 214 180 210" stroke="#fffaf3" stroke-width="1" stroke-dasharray="4 4" fill="none"/>
      <path d="M160 240 C150 200 120 160 110 130" stroke="#d9c3a0" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
      ${car(98, 324, 0.13, "#b3263e")}
      <g transform="translate(40 362)" class="compass"><circle r="16" fill="#f6efdc" stroke="#8d6f5e" stroke-width="1"/><path d="M0 -14 L4 0 L0 14 L-4 0Z" fill="#8b3f5c"/><path d="M-14 0 L0 -3 L14 0 L0 3Z" fill="#8d6f5e" opacity=".6"/><text y="-19" text-anchor="middle" class="maplabel" font-size="9">N</text></g>
      <text x="96" y="148" class="maplabel" font-size="11" text-anchor="middle">mountains, somewhere</text>
      <rect y="${-DY}" width="${VW}" height="${VH}" fill="url(#mp-fold)"/><rect y="${-DY}" width="${VW}" height="${VH}" fill="url(#mp-foldh)"/>
      <g class="route"></g>
      <g class="start" transform="translate(${START[0]} ${START[1]})">${heart(0, 8, 7, "#d6455d")}<text y="24" text-anchor="middle" class="maplabel" font-size="11">you &amp; me</text></g>
      ${pins}
      <g class="us"><g class="us-bob">${couple({ x: 0, y: 0, s: 0.19, gap: 72, a: { outfit: "polo", eyes: "happy" }, k: { outfit: "saree", eyes: "happy", blush: true } })}</g></g>
      </g>
    </g>
    <rect x="6" y="6" width="${VW - 12}" height="${VH - 12}" rx="10" fill="none" stroke="#c9b28f" stroke-width="1.4"/>
    <rect x="12" y="12" width="${VW - 24}" height="${VH - 24}" rx="7" fill="none" stroke="#c9b28f" stroke-width=".7" stroke-dasharray="1 3"/>
  </svg>`;
}

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const ids = Object.keys(PINS);
  const visited = (ctx.state.get("visited", []) || []).filter((id) => PINS[id]);

  const map = h("div.map-wrap", { html: mapSvg(c) });
  const card = h("div.map-card", { "aria-live": "polite" });
  const endLine = h("p.map-end.k-hand", { text: c.end });
  const wrap = h("div.map", {},
    h("header.map-head.rise", {},
      h("div.map-over", {}, h("span.k-eyebrow.map-eyebrow", { text: c.eyebrow }), endLine),
      h("h2.k-title.map-title", { text: c.title })),
    map,
    card);
  el.append(wrap);

  const svgEl = map.querySelector("svg");
  const route = svgEl.querySelector(".route");
  const us = svgEl.querySelector(".us");
  const usW = (72 + 120) * 0.19;
  const usH = 204 * 0.19;
  // they stand beside a pin, not on it — on the left when the pin is near the sea edge
  const place = ([x, y]) => us.setAttribute("transform", `translate(${(x + (x > 250 ? -27 : 27) - usW / 2).toFixed(1)} ${(y - usH + 4).toFixed(1)})`);
  let at = visited.length ? PINS[visited[visited.length - 1]] : START;
  place(at);

  const hint = () => {
    card.className = "map-card hint";
    card.replaceChildren(h("p.k-hand.map-hint", { text: c.hint }));
  };
  const postcard = (id) => {
    const p = c.pins?.[id] || {};
    const n = visited.indexOf(id) + 1;
    const pc = h("article.map-post", { style: { "--tilt": `${(n % 2 ? -1 : 1) * 1.2}deg` } },
      h("div.map-vig", { html: `<svg viewBox="0 0 100 100" aria-hidden="true">${VIG[id] || ""}</svg>` }),
      h("div.map-txt", {},
        h("span.map-n", { text: `${n} / ${ids.length}` }),
        h("h3.k-hand.map-name", { text: p.name || "" }),
        h("p.map-note", { text: p.note || "" })),
      h("div.map-stamp", { "aria-hidden": "true", html: `<svg viewBox="0 0 40 46"><rect x="2" y="2" width="36" height="42" fill="#fffaf3" stroke="#d6c3ad" stroke-dasharray="2 2"/><rect x="6" y="6" width="28" height="34" fill="#f2c6b0"/>${heart(20, 25, 8, "#d6455d")}</svg>` }),
      h("div.map-mark", { "aria-hidden": "true", text: "someday" }));
    card.className = "map-card";
    const old = card.querySelector(".map-post");
    if (old && !ctx.reduced) {
      old.classList.add("out");
      setTimeout(() => old.remove(), 420);
    } else if (old) old.remove();
    card.querySelector(".map-hint")?.remove();
    card.append(pc);
  };

  const segment = (from, to, instant) => {
    const [x1, y1] = from;
    const [x2, y2] = to;
    const mx = (x1 + x2) / 2 + (y2 - y1) * 0.18;
    const my = (y1 + y2) / 2 - (x2 - x1) * 0.18;
    const d = `M${x1} ${y1 - 2} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2} ${y2 - 2}`;
    const k = route.children.length;
    route.insertAdjacentHTML("beforeend", `<g><mask id="mp-m${k}" maskUnits="userSpaceOnUse"><path d="${d}" stroke="#fff" stroke-width="6" fill="none" class="seg-mask"/></mask>
      <path d="${d}" mask="url(#mp-m${k})" stroke="#8b3f5c" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round" fill="none"/></g>`);
    const g = route.lastElementChild;
    const m = g.querySelector(".seg-mask");
    const len = m.getTotalLength();
    m.style.strokeDasharray = `${len}`;
    m.style.strokeDashoffset = instant ? "0" : `${len}`;
    return { path: g.lastElementChild, len, mask: m };
  };

  const markPin = (id) => svgEl.querySelector(`.pin[data-pin="${id}"]`)?.classList.add("seen");

  // replay what's already been explored
  let prev = START;
  for (const id of visited) { segment(prev, PINS[id], true); markPin(id); prev = PINS[id]; }

  let busy = false;
  const walk = (seg, dur) => new Promise((res) => {
    if (ctx.reduced) { seg.mask.style.strokeDashoffset = "0"; res(); return; }
    const t0 = performance.now();
    us.classList.add("walking");
    const stop = ctx.loop((t) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const p = seg.path.getPointAtLength(seg.len * e);
      place([p.x, p.y + 2]);
      seg.mask.style.strokeDashoffset = `${seg.len * (1 - e)}`;
      if (k >= 1) { stop(); us.classList.remove("walking"); res(); }
    });
  });

  const finish = () => {
    wrap.classList.add("all");
    svgEl.classList.add("all");
    if (!endLine.offsetParent) ctx.toast(c.end, "", 5200);
    ctx.sfx("sparkle");
    ctx.haptic([10, 40, 10]);
    ctx.done();
  };

  const open = async (id) => {
    if (busy) return;
    const fresh = !visited.includes(id);
    if (!fresh) {
      ctx.sfx("paper");
      postcard(id);
      return;
    }
    busy = true;
    visited.push(id);
    ctx.state.set("visited", [...visited]);
    ctx.sfx("pop");
    const to = PINS[id];
    const seg = segment(at, to, false);
    const dist = Math.hypot(to[0] - at[0], to[1] - at[1]);
    await walk(seg, Math.max(700, Math.min(1500, dist * 6)));
    at = to;
    place(at);
    markPin(id);
    ctx.sfx("paper");
    ctx.haptic(8);
    postcard(id);
    busy = false;
    if (visited.length === ids.length) ctx.later(finish, 900);
  };

  svgEl.querySelectorAll(".pin").forEach((g) => {
    const id = g.dataset.pin;
    g.addEventListener("click", () => open(id), { signal });
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(id); }
    }, { signal });
  });

  if (visited.length === ids.length) {
    postcard(visited[visited.length - 1]);
    wrap.classList.add("all");
    svgEl.classList.add("all");
    ctx.done();
  } else if (visited.length) postcard(visited[visited.length - 1]);
  else hint();

  await wait(60);
  wrap.querySelector(".map-head").classList.add("in");
}
