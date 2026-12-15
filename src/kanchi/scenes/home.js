/**
 * 22 · Our future home. A dollhouse cut open at night: every room is dark
 * until she taps it, then the light flickers on and the two of us are in
 * there doing something ordinary. The house is symbolic — no address, no
 * floor plan promises — just the feeling of a home. Bookshelf hides an egg.
 */
import { props } from "../art/characters.js";
import { fairyLights, heart, moon, mug, plant, sofa, softFilter, stand, star, steam } from "../art/scenery.js";
import { h, wait } from "../core/ui.js";
import css from "./home.css?inline";

export { css };

const VW = 360;
const VH = 440;
const ROOF = 108 / 136; // attic slope

const popcorn = `<g transform="translate(0 2) scale(1.3)"><path d="M-10 -3 L10 -3 L7 10 L-7 10Z" fill="#d6455d"/><path d="M-5 -3 L-4 10 M0 -3 V10 M5 -3 L4 10" stroke="#fff" stroke-width="2.2" opacity=".9"/><circle cx="-6" cy="-6" r="4" fill="#fff6d8"/><circle cx="0" cy="-8" r="4.4" fill="#fff3c4"/><circle cx="6" cy="-6" r="4" fill="#fff6d8"/></g>`;

const lamp = (x, y, len = 14) => `
  <path d="M${x} ${y} v${len}" stroke="#6e5a63" stroke-width="1.4"/>
  <path d="M${x - 9} ${y + len + 8} L${x - 5} ${y + len} L${x + 5} ${y + len} L${x + 9} ${y + len + 8}Z" fill="#7d6470"/>
  <circle class="lampglow" cx="${x}" cy="${y + len + 14}" r="26" fill="#ffd98f" filter="url(#soft)"/>
  <circle class="bulbx" cx="${x}" cy="${y + len + 9}" r="3.4"/>
  <path class="cone" d="M${x - 9} ${y + len + 8} L${x - 40} ${y + len + 80} L${x + 40} ${y + len + 80} L${x + 9} ${y + len + 8}Z" fill="#fff1c9"/>`;

const zz = (x, y) => `<g class="zz"><text x="${x}" y="${y}">z</text><text x="${x + 7}" y="${y - 8}" font-size="8">z</text></g>`;

/** Each room: its interior shape and its contents (drawn lit; a shade sits on top until it's on). */
const ROOMS = {
  balcony: {
    shape: `<polygon points="44,176 180,68 316,176"/>`,
    center: [180, 140],
    wall: "#f6dcc3",
    art: () => `
      <polygon points="44,176 180,68 316,176" fill="#f6dcc3"/>
      <circle cx="180" cy="100" r="13" fill="#2f2d5a"/><circle cx="180" cy="100" r="13" fill="none" stroke="#c9a585" stroke-width="3"/>
      ${star(176, 97, 1.4, "#fff3d6", "")}${star(186, 104, 1, "#fff3d6", "")}
      <g class="fl">${fairyLights(84, 131, 276, 131, 16, 11)}</g>
      <rect x="44" y="170" width="272" height="6" fill="#d9b796"/>
      ${plant(92, 172, 0.62)}${plant(268, 172, 0.62, "#b7798f")}
      <g class="who">
        ${stand("a", 160, 176, 0.32, { pose: "sit", outfit: "sweater", arms: { r: [-12, -70] }, holdR: mug(0, 4, "#fffaf3", 1.7), eyes: "happy", tilt: 5 })}
        ${stand("k", 200, 176, 0.32, { pose: "sit", outfit: "sweater", arms: { l: [-12, -70] }, holdL: mug(0, 4, "#fde9ec", 1.7), eyes: "happy", mouth: "grin", tilt: -6, blush: true })}
        ${steam(170, 140, 0.8)}${steam(190, 140, 0.8)}
      </g>
      <g fill="#8d5f4a"><rect x="74" y="152" width="212" height="4" rx="2"/>${Array.from({ length: 16 }, (_, i) => `<rect x="${78 + i * 13.4}" y="155" width="2.6" height="17"/>`).join("")}</g>`,
  },
  bedroom: {
    shape: `<rect x="32" y="184" width="141" height="104"/>`,
    center: [102, 236],
    wall: "#f3dade",
    art: () => `
      <rect x="32" y="184" width="141" height="104" fill="#f3dade"/>
      <rect x="32" y="276" width="141" height="12" fill="#d6b29d"/>
      <rect x="42" y="198" width="34" height="38" rx="3" fill="#33346a"/>${moon(64, 210, 6, "#fff3d6")}${star(50, 222, 1.2, "#fff3d6", "")}
      <rect x="42" y="198" width="34" height="38" rx="3" fill="none" stroke="#e8c9c4" stroke-width="3"/><path d="M59 198 v38" stroke="#e8c9c4" stroke-width="2"/>
      <rect x="40" y="262" width="26" height="22" rx="2" fill="#b98b7a"/><rect x="40" y="270" width="26" height="1.5" fill="#9c7262"/>
      <path d="M50 262 v-8 M44 254 L47 244 L53 244 L56 254Z" stroke="#7d6470" stroke-width="1.4" fill="#e9c7a8"/>
      <circle class="lampglow" cx="50" cy="250" r="24" fill="#ffd98f" filter="url(#soft)"/>
      <circle class="bulbx" cx="50" cy="252" r="2.6"/>
      <rect x="82" y="222" width="84" height="44" rx="10" fill="#b98a9c"/>
      <rect x="82" y="222" width="84" height="6" rx="3" fill="#a77789"/>
      <ellipse cx="107" cy="257" rx="16" ry="7" fill="#fffaf3"/><ellipse cx="142" cy="257" rx="16" ry="7" fill="#fffaf3"/>
      <g class="who">
        ${stand("a", 108, 304, 0.36, { outfit: "sweater", eyes: "closed", tilt: 10 })}
        ${stand("k", 141, 304, 0.36, { outfit: "night", eyes: "closed", tilt: -10, blush: true })}
        ${zz(158, 236)}
      </g>
      <path d="M78 266 C96 261 108 269 124 264 C140 259 154 268 170 263 L170 284 L78 284Z" fill="#c3a6d6"/>
      <path d="M86 272 C104 268 120 275 140 271" stroke="#ad8fc4" stroke-width="1.6" fill="none"/>
      ${heart(150, 276, 4, "#e9a4b6")}
      <rect x="78" y="283" width="92" height="5" fill="#8f6a5a"/>`,
  },
  living: {
    shape: `<rect x="179" y="184" width="149" height="104"/>`,
    center: [238, 236],
    wall: "#f4e4cf",
    art: () => `
      <rect x="179" y="184" width="149" height="104" fill="#f4e4cf"/>
      <rect x="179" y="276" width="149" height="12" fill="#caa68a"/>
      <rect x="214" y="198" width="40" height="26" rx="2" fill="#fffaf3" stroke="#c9a585" stroke-width="3"/>
      ${heart(228, 213, 5, "#d6455d")}${heart(240, 213, 5, "#bca6da")}
      <path d="M194 288 v-56" stroke="#6e5a63" stroke-width="2"/><path d="M186 232 L190 220 L198 220 L202 232Z" fill="#e9c7a8"/>
      <circle class="lampglow" cx="194" cy="232" r="24" fill="#ffd98f" filter="url(#soft)"/>
      <circle class="bulbx" cx="194" cy="230" r="2.6"/>
      <g class="shelf" data-noegg="1">
        <rect x="284" y="200" width="44" height="88" fill="transparent"/>
        <rect x="292" y="204" width="32" height="84" rx="2" fill="#9a6b4a"/>
        <rect x="295" y="208" width="26" height="78" fill="#7d5338"/>
        ${[226, 248, 270].map((y) => `<rect x="294" y="${y}" width="28" height="3" fill="#9a6b4a"/>`).join("")}
        <g>${[[297, "#d6455d", 15], [301, "#bca6da", 13], [305, "#8fa68a", 16], [310, "#e9c27a", 12], [314, "#7d8fb8", 15]].map(([x, c, hh]) => `<rect x="${x}" y="${226 - hh}" width="3.6" height="${hh}" fill="${c}"/>`).join("")}</g>
        <g>${[[297, "#e9c27a", 14], [301, "#7d8fb8", 16], [306, "#f2b8c6", 12]].map(([x, c, hh]) => `<rect x="${x}" y="${248 - hh}" width="3.6" height="${hh}" fill="${c}"/>`).join("")}
          <g class="secret"><rect x="311" y="233" width="4.2" height="15" fill="#f6d27a"/>${heart(313.1, 240, 1.8, "#d6455d")}</g></g>
        <g>${[[298, "#8fa68a", 13], [302, "#d6455d", 16], [307, "#bca6da", 12], [312, "#fffaf3", 10]].map(([x, c, hh]) => `<rect x="${x}" y="${270 - hh}" width="3.6" height="${hh}" fill="${c}"/>`).join("")}</g>
        ${plant(312, 286, 0.32)}
      </g>
      ${sofa(238, 288, 0.56, "#9c6b86")}
      <g class="who">
        ${stand("a", 218, 288, 0.35, { pose: "sit", outfit: "sweater", eyes: "closed", mouth: "o", tilt: 16 })}
        ${stand("k", 258, 288, 0.35, { pose: "sit", outfit: "night", arms: "holdL", holdL: popcorn, eyes: "happy", mouth: "grin" })}
        ${zz(202, 240)}
      </g>
      <rect x="179" y="282" width="110" height="6" fill="#6d79b8" class="tv" opacity="0"/>`,
  },
  kitchen: {
    shape: `<rect x="32" y="296" width="92" height="104"/>`,
    center: [78, 348],
    wall: "#e4eee2",
    art: () => `
      <rect x="32" y="296" width="92" height="104" fill="#e4eee2"/>
      <rect x="32" y="388" width="92" height="12" fill="#d5c6b2"/>
      <rect x="62" y="328" width="58" height="3" fill="#b49a80"/>
      <rect x="66" y="318" width="8" height="10" rx="2" fill="#f2b8c6"/><rect x="78" y="314" width="9" height="14" rx="2" fill="#f6d27a"/><rect x="91" y="320" width="8" height="8" rx="2" fill="#bca6da"/><circle cx="110" cy="323" r="5" fill="#8fa68a"/>
      <rect x="32" y="364" width="22" height="36" fill="#cfb08f"/><rect x="30" y="360" width="26" height="5" rx="2" fill="#dcc1a2"/>
      <rect x="35" y="350" width="18" height="11" rx="3" fill="#5f6f7a"/><rect x="33" y="348" width="22" height="3" rx="1.5" fill="#4d5b64"/>
      ${steam(44, 345, 0.9)}
      ${lamp(96, 296, 6)}
      <g class="who">
        ${stand("k", 72, 400, 0.35, { outfit: "saree", arms: { l: [58, -24], r: [38, -105] }, holdL: props.spoon(), eyes: "side", mouth: "smile" })}
        ${stand("a", 102, 400, 0.35, { outfit: "polo", arms: "kiss", holdR: props.spoon(), eyes: "happy", mouth: "grin" })}
      </g>`,
  },
  dining: {
    shape: `<rect x="130" y="296" width="100" height="104"/>`,
    center: [180, 348],
    wall: "#f6e6c8",
    art: () => `
      <rect x="130" y="296" width="100" height="104" fill="#f6e6c8"/>
      <rect x="130" y="388" width="100" height="12" fill="#c9a283"/>
      ${lamp(180, 296, 4)}
      <g class="who">
        ${stand("a", 160, 402, 0.37, { outfit: "polo", eyes: "side", mouth: "flat", tilt: 6 })}
        ${stand("k", 200, 402, 0.37, { outfit: "saree", eyes: "side", mouth: "pout", tilt: -6, blush: true })}
        <g class="think"><circle cx="171" cy="334" r="1.6" fill="#fffaf3"/><ellipse cx="180" cy="324" rx="12" ry="8.5" fill="#fffaf3"/>
          <text x="180" y="328" text-anchor="middle" font-size="11" fill="#8b3f5c" font-family="var(--f-display)" font-weight="600">?</text></g>
      </g>
      <rect x="138" y="368" width="84" height="5" rx="2" fill="#a77a5c"/>
      <path d="M140 372 h80 v12 c-5 4 -8 -2 -13 2 c-5 4 -8 -2 -13 2 c-5 4 -8 -2 -13 2 c-5 4 -8 -2 -13 2 c-5 4 -8 -2 -13 2 c-5 4 -8 -2 -15 0Z" fill="#fffaf3"/>
      <ellipse cx="160" cy="368" rx="9" ry="2.6" fill="#fffaf3" stroke="#e4d4c2"/><ellipse cx="200" cy="368" rx="9" ry="2.6" fill="#fffaf3" stroke="#e4d4c2"/>
      <path d="M174 367 c0 -6 12 -6 12 0Z" fill="#e3a77b"/>
      <path d="M146 384 v16 M214 384 v16" stroke="#8f6a5a" stroke-width="3"/>`,
  },
  door: {
    shape: `<rect x="236" y="296" width="92" height="104"/>`,
    center: [282, 348],
    wall: "#ebe0f0",
    art: () => `
      <rect x="236" y="296" width="92" height="104" fill="#ebe0f0"/>
      <rect x="236" y="388" width="92" height="12" fill="#c7a98f"/>
      <rect x="292" y="326" width="30" height="66" fill="#2f2d5a"/>${star(300, 338, 1.3, "#fff3d6", "")}${star(314, 350, 1, "#fff3d6", "")}
      <path d="M292 326 L280 332 L280 396 L292 392Z" fill="#c58a6c"/><circle cx="284" cy="364" r="1.6" fill="#f6d27a"/>
      <rect x="290" y="323" width="34" height="4" fill="#9a6b4a"/>
      <polygon class="spill" points="292,392 322,392 330,400 270,400" fill="#ffe7b3"/>
      <rect x="296" y="396" width="26" height="4" rx="1" fill="#c45c74"/>
      <path d="M244 318 h22" stroke="#8d5f4a" stroke-width="2.4" stroke-linecap="round"/><path d="M248 318 c-4 10 -2 22 0 26 l6 0 c2 -8 2 -18 -2 -26Z" fill="#b98a9c"/>
      <circle class="lampglow" cx="262" cy="306" r="22" fill="#ffd98f" filter="url(#soft)"/>
      <path d="M258 300 h8 l-2 8 h-4Z" fill="#7d6470"/><circle class="bulbx" cx="262" cy="309" r="2.6"/>
      <g class="who">
        ${stand("k", 258, 400, 0.35, { outfit: "saree", arms: "open", eyes: "happy", mouth: "grin", blush: true })}
        ${stand("a", 300, 400, 0.35, { outfit: "polo", arms: { l: [68, 12] }, holdL: props.rose(), eyes: "happy", mouth: "smile" })}
        <g class="float-heart">${heart(279, 334, 6, "#d6455d")}</g>
      </g>`,
  },
};

function houseSvg(c) {
  const rooms = Object.entries(ROOMS).map(([id, r]) => {
    const name = c.rooms?.[id]?.name || id;
    return `<g class="room" data-room="${id}" role="button" tabindex="0" aria-label="${name}" aria-pressed="false">
      <clipPath id="hc-${id}">${r.shape}</clipPath>
      <g clip-path="url(#hc-${id})">${r.art()}<g class="shade">${r.shape}</g></g>
      <g class="ring">${r.shape}</g>
    </g>`;
  }).join("");

  const stars = [[22, 30, 1.8], [96, 18, 1.4], [150, 30, 1.2], [236, 20, 1.6], [318, 40, 1.8], [342, 96, 1.2], [20, 120, 1.3], [300, 112, 1], [120, 76, 1], [60, 150, 1.1], [338, 150, 1.3]]
    .map(([x, y, r], i) => star(x, y, r, "#fff3d6", i % 3 ? "tw" : "tw slow")).join("");

  return `<svg class="home-svg" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="${c.title}">
    <defs>${softFilter}
      <linearGradient id="hm-grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#53705f"/><stop offset="1" stop-color="#3d5548"/></linearGradient>
    </defs>
    ${stars}${moon(54, 64, 15, "#fff3d6")}
    <rect x="258" y="72" width="22" height="56" fill="#a8606f"/><rect x="254" y="68" width="30" height="8" rx="2" fill="#8c4a5a"/>
    <g class="puff">${heart(269, 52, 9, "#f6c3cf")}</g>
    <polygon points="24,176 180,56 336,176" fill="#efdccd"/>
    <rect x="24" y="176" width="312" height="230" fill="#efdccd"/>
    <rect x="24" y="176" width="312" height="8" fill="#d8bba7"/><rect x="24" y="288" width="312" height="8" fill="#d8bba7"/>
    <rect x="173" y="184" width="6" height="104" fill="#e2c9b7"/><rect x="124" y="296" width="6" height="104" fill="#e2c9b7"/><rect x="230" y="296" width="6" height="104" fill="#e2c9b7"/>
    <rect x="18" y="400" width="324" height="8" rx="2" fill="#b99683"/>
    ${rooms}
    <path d="M12 182 L180 50 L348 182" stroke="#8c4a5a" stroke-width="16" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M12 182 L180 50 L348 182" stroke="#a65b6b" stroke-width="5" fill="none" stroke-dasharray="2 9" stroke-linejoin="round"/>
    <rect x="0" y="406" width="${VW}" height="${VH - 406}" fill="url(#hm-grass)"/>
    <path d="M0 408 C60 402 120 410 180 406 C240 402 300 410 360 405 L360 412 L0 412Z" fill="#62806d"/>
    <g fill="#5d7d68"><circle cx="16" cy="404" r="14"/><circle cx="34" cy="408" r="10"/><circle cx="346" cy="404" r="13"/><circle cx="328" cy="409" r="9"/></g>
    ${heart(30, 400, 3.2, "#f2b8c6")}${heart(340, 398, 3, "#fffaf3")}
    <g fill="#cdb6a6" opacity=".8"><ellipse cx="292" cy="416" rx="10" ry="3"/><ellipse cx="306" cy="426" rx="11" ry="3.4"/><ellipse cx="292" cy="436" rx="12" ry="3.6"/></g>
    <g class="pulse"><circle cx="282" cy="348" r="16" fill="none" stroke="#ffe2a8" stroke-width="2"/></g>
  </svg>`;
}

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  ctx.setTone?.("light");
  const ids = Object.keys(ROOMS);
  const lit = new Set((ctx.state.get("lit", []) || []).filter((id) => ROOMS[id]));

  const house = h("div.home-house", { html: houseSvg(c) });
  const count = h("span.k-eyebrow.home-count");
  const name = h("h3.home-name.k-hand");
  const text = h("p.home-text");
  const endLine = h("p.home-end.k-hand", { text: c.end });
  const note = h("div.home-note.paper", { "aria-live": "polite" }, count, name, text);
  const wrap = h("div.home", {},
    h("header.home-head.rise", {},
      h("div.home-over", {}, h("span.k-eyebrow.home-eyebrow", { text: c.eyebrow }), endLine),
      h("h2.k-title.home-title", { text: c.title })),
    house,
    note);
  el.append(wrap);

  const svgEl = house.querySelector("svg");
  const roomEl = (id) => svgEl.querySelector(`.room[data-room="${id}"]`);

  const showHint = () => {
    count.textContent = "";
    name.textContent = c.hint;
    text.textContent = "";
    note.classList.add("hint");
  };
  const show = (id) => {
    const r = c.rooms?.[id] || {};
    note.classList.remove("hint", "swap");
    void note.offsetWidth;
    note.classList.add("swap");
    count.textContent = `${lit.size} / ${ids.length}`;
    name.textContent = r.name || "";
    text.textContent = r.note || "";
  };
  const finish = () => {
    svgEl.classList.add("all");
    wrap.classList.add("all");
    if (!endLine.offsetParent) ctx.toast(c.end, "", 5200);
    ctx.sfx("sparkle");
    ctx.haptic([10, 40, 10]);
    ctx.done();
  };

  const light = (id) => {
    const g = roomEl(id);
    if (!g) return;
    if (lit.has(id)) { show(id); ctx.sfx("tap"); return; }
    lit.add(id);
    ctx.state.set("lit", [...lit]);
    g.classList.add("lit");
    g.setAttribute("aria-pressed", "true");
    svgEl.classList.add("started");
    ctx.sfx("tick");
    ctx.later(() => ctx.sfx("chime"), 260);
    ctx.haptic(8);
    show(id);
    if (lit.size === ids.length) ctx.later(finish, 1400);
  };

  ids.forEach((id) => {
    const g = roomEl(id);
    if (lit.has(id)) { g.classList.add("lit", "pre"); g.setAttribute("aria-pressed", "true"); }
    g.addEventListener("click", (e) => {
      if (e.target.closest(".shelf") && lit.has("living")) {
        const r = g.querySelector(".shelf").getBoundingClientRect();
        g.classList.remove("peek");
        void g.getBoundingClientRect();
        g.classList.add("peek");
        ctx.sfx("paper");
        ctx.egg("bookshelf", { x: r.left + r.width / 2, y: r.top + r.height * 0.4 });
        return;
      }
      light(id);
    }, { signal });
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); light(id); }
    }, { signal });
  });

  if (lit.size) svgEl.classList.add("started");
  if (lit.size === ids.length) {
    // coming back to a house that's already lit: just the closing thought
    showHint();
    name.textContent = c.again || "";
    svgEl.classList.add("all");
    wrap.classList.add("all");
    ctx.done();
  } else showHint();

  await wait(60);
  wrap.querySelector(".home-head").classList.add("in");
}
