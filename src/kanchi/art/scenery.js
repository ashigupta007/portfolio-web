/**
 * Scenery and props for the "memories we haven't made yet" act — skies,
 * lights, furniture, weather. Plain SVG strings, same soft flat style as the
 * characters. Every helper returns markup in the caller's coordinate space.
 */
import { ashish, kanchi } from "./characters.js";

/**
 * Place a character by its feet: (fx, fy) is where the feet touch ground.
 * The position/scale lives on an outer group and the figure itself is drawn
 * at 1:1 — base.css gives .char `transform-box: fill-box`, which would make
 * a scale on the figure's own transform pivot around its bounding box and
 * nudge it off its feet.
 */
export function stand(who, fx, fy, s = 0.6, opts = {}) {
  const draw = who === "a" ? ashish : kanchi;
  const x = fx - 60 * s;
  const y = fy - 204 * s;
  const t = opts.flip ? `translate(${x + 120 * s} ${y}) scale(${-s} ${s})` : `translate(${x} ${y}) scale(${s})`;
  return `<g transform="${t}">${draw({ ...opts, x: 0, y: 0, s: 1, flip: false })}</g>`;
}

export function gradient(id, stops, { x2 = 0, y2 = 1, radial = false } = {}) {
  const s = stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("");
  return radial
    ? `<radialGradient id="${id}" cx=".5" cy=".5" r=".5">${s}</radialGradient>`
    : `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${s}</linearGradient>`;
}

export const glow = (cx, cy, r, color = "#ffe3b0", op = 0.75) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" opacity="${op}" filter="url(#soft)"/>`;

export const softFilter = `<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>`;

export const cloud = (x, y, s = 1, fill = "#fff6ef", op = 0.9) =>
  `<g transform="translate(${x} ${y}) scale(${s})" opacity="${op}"><path d="M0 20 C-2 8 12 2 20 8 C24 -4 44 -4 48 8 C58 4 68 12 64 22 Z" fill="${fill}"/></g>`;

export const star = (x, y, r = 2, fill = "#fff3d6", cls = "twinkle") =>
  `<path class="${cls}" d="M${x} ${y - r * 2} L${x + r * 0.5} ${y - r * 0.5} L${x + r * 2} ${y} L${x + r * 0.5} ${y + r * 0.5} L${x} ${y + r * 2} L${x - r * 0.5} ${y + r * 0.5} L${x - r * 2} ${y} L${x - r * 0.5} ${y - r * 0.5}Z" fill="${fill}"/>`;

export const moon = (x, y, r = 14, fill = "#fff3d6") =>
  `<g><circle cx="${x}" cy="${y}" r="${r * 1.9}" fill="${fill}" opacity=".12"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/><circle cx="${x + r * 0.42}" cy="${y - r * 0.28}" r="${r * 0.86}" fill="var(--moon-cut, #2c2750)"/></g>`;

/** A sagging string of fairy lights between two points. */
export function fairyLights(x1, y1, x2, y2, sag = 24, n = 9, colors = ["#ffe3a8", "#ffd0d8", "#fff6d8", "#ffc98a"]) {
  const mx = (x1 + x2) / 2;
  const my = Math.max(y1, y2) + sag;
  let bulbs = "";
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * mx + t * t * x2;
    const y = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * my + t * t * y2;
    const c = colors[i % colors.length];
    bulbs += `<g class="bulb" style="animation-delay:${(i * 0.37) % 2.2}s"><circle cx="${x}" cy="${y + 4}" r="7" fill="${c}" opacity=".35"/><ellipse cx="${x}" cy="${y + 4}" rx="2.6" ry="3.4" fill="${c}"/></g>`;
  }
  return `<g class="lights"><path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" stroke="#5a4a52" stroke-width="1.1" fill="none" opacity=".7"/>${bulbs}</g>`;
}

export function rain(w, h, n = 34, color = "#cfd9ec") {
  let d = "";
  for (let i = 0; i < n; i++) {
    const x = ((i * 97) % w) + (i % 3) * 3;
    const y = ((i * 53) % h) - 20;
    d += `<line class="drop" style="animation-delay:${((i * 0.13) % 1).toFixed(2)}s" x1="${x}" y1="${y}" x2="${x - 4}" y2="${y + 14}" stroke="${color}" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>`;
  }
  return `<g class="rain">${d}</g>`;
}

export const steam = (x, y, s = 1) =>
  `<g class="steam" transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0 C-7 -6 1 -9 -3 -16" stroke="#fff" stroke-width="1.6" fill="none" opacity=".7" stroke-linecap="round"/><path d="M3 -2 C-1 -8 7 -11 3 -18" stroke="#fff" stroke-width="1.6" fill="none" opacity=".55" stroke-linecap="round"/></g>`;

export const mug = (x, y, fill = "#fffaf3", s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-6" y="-11" width="12" height="12" rx="2.5" fill="${fill}" stroke="#d2bfae" stroke-width=".8"/><path d="M6 -8 q5 0 5 3 q0 3 -5 3" stroke="#d2bfae" stroke-width="1.6" fill="none"/></g>`;

export const plant = (x, y, s = 1, pot = "#c98b6b") =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -10 C-10 -26 -18 -24 -20 -34 C-8 -32 -2 -22 0 -12 C2 -24 8 -36 18 -38 C16 -26 6 -20 0 -10Z" fill="#7f9c74"/><path d="M0 -10 C-3 -30 2 -40 6 -46 C10 -36 4 -24 0 -10Z" fill="#94b088"/><path d="M-10 -10 L10 -10 L7 6 L-7 6Z" fill="${pot}"/><rect x="-11" y="-12" width="22" height="4" rx="1.5" fill="${pot}" opacity=".85"/></g>`;

export const bench = (x, y, s = 1, wood = "#9a6b4a") =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-70" y="-46" width="140" height="8" rx="3" fill="${wood}"/><rect x="-70" y="-34" width="140" height="8" rx="3" fill="${wood}"/><rect x="-74" y="-18" width="148" height="9" rx="3" fill="${wood}"/><path d="M-62 -9 L-64 0 M62 -9 L64 0 M-58 -46 L-58 -18 M58 -46 L58 -18" stroke="#5a3f2e" stroke-width="4" stroke-linecap="round"/></g>`;

export function tree(x, y, s = 1, leaf = "#8fa68a", leaf2 = "#7a9474") {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 0 L-4 -70 L4 -70 L6 0Z" fill="#7a5a44"/><path d="M-2 -52 L-18 -66 M2 -58 L16 -74" stroke="#7a5a44" stroke-width="4" stroke-linecap="round"/>
    <circle cx="-22" cy="-82" r="26" fill="${leaf2}"/><circle cx="18" cy="-88" r="28" fill="${leaf}"/><circle cx="-2" cy="-108" r="26" fill="${leaf}"/><circle cx="-30" cy="-100" r="16" fill="${leaf}"/><circle cx="30" cy="-110" r="14" fill="${leaf2}"/></g>`;
}

export function cake(x, y, s = 1, candles = 5) {
  let c = "";
  for (let i = 0; i < candles; i++) {
    const cx = -20 + (40 / (candles - 1)) * i;
    c += `<rect x="${cx - 1.6}" y="-46" width="3.2" height="12" rx="1" fill="${i % 2 ? "#f2b8c6" : "#bca6da"}"/><path class="flame" d="M${cx} -55 C${cx - 3} -50 ${cx - 2} -47 ${cx} -46 C${cx + 2} -47 ${cx + 3} -50 ${cx} -55Z" fill="#ffc861"/>`;
  }
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="40" ry="6" fill="#e9dcc6"/><rect x="-32" y="-34" width="64" height="32" rx="6" fill="#f6dfe3"/><path d="M-32 -26 C-24 -18 -16 -30 -8 -22 C0 -14 8 -28 16 -20 C24 -14 28 -24 32 -24 L32 -34 L-32 -34Z" fill="#fffaf3"/><circle cx="-18" cy="-12" r="2" fill="#b3263e"/><circle cx="2" cy="-10" r="2" fill="#b3263e"/><circle cx="20" cy="-13" r="2" fill="#b3263e"/>${c}</g>`;
}

export function car(x, y, s = 1, body = "#b3263e") {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-78 -16 C-78 -30 -70 -34 -56 -36 L-40 -60 C-36 -66 -30 -68 -22 -68 L30 -68 C38 -68 44 -64 48 -58 L62 -36 C76 -34 82 -28 82 -16 L82 -6 L-78 -6Z" fill="${body}"/>
    <path d="M-36 -40 L-24 -60 L-2 -60 L-2 -40Z M4 -60 L28 -60 C34 -60 38 -56 42 -50 L50 -40 L4 -40Z" fill="#cfe2ee" opacity=".55"/>
    <rect x="-80" y="-14" width="164" height="6" rx="3" fill="#7a1830" opacity=".5"/>
    <circle cx="-46" cy="-4" r="13" fill="#2e2630"/><circle cx="-46" cy="-4" r="5" fill="#cfc8c2"/>
    <circle cx="50" cy="-4" r="13" fill="#2e2630"/><circle cx="50" cy="-4" r="5" fill="#cfc8c2"/>
    <circle cx="74" cy="-24" r="3.5" fill="#ffe3a8"/></g>`;
}

export const heart = (x, y, s = 10, fill = "#d6455d", cls = "") =>
  `<path class="${cls}" d="M${x} ${y + s * 0.35} C${x - s} ${y - s * 0.35} ${x - s * 0.45} ${y - s} ${x} ${y - s * 0.45} C${x + s * 0.45} ${y - s} ${x + s} ${y - s * 0.35} ${x} ${y + s * 0.35}Z" fill="${fill}"/>`;

export const note = (x, y, s = 1, fill = "#6b4e93") =>
  `<g class="float-note" transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 L0 -16 L10 -19 L10 -4" stroke="${fill}" stroke-width="1.8" fill="none"/><ellipse cx="-2.5" cy="1" rx="3.6" ry="2.8" fill="${fill}"/><ellipse cx="7.5" cy="-2" rx="3.6" ry="2.8" fill="${fill}"/></g>`;

/** Moving boxes with a little heart sticker. */
export const boxes = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-30" y="-26" width="34" height="26" fill="#d9b88f"/><rect x="-30" y="-26" width="34" height="5" fill="#c9a57a"/><rect x="0" y="-44" width="30" height="44" fill="#e3c49a"/><rect x="0" y="-44" width="30" height="5" fill="#cfae82"/><rect x="-22" y="-52" width="26" height="26" fill="#ead2ae"/><rect x="-22" y="-52" width="26" height="4" fill="#d6b98e"/>${heart(-9, -38, 5, "#d6455d")}<path d="M6 -26 h18" stroke="#a5835c" stroke-width="1.2"/></g>`;

export const sofa = (x, y, s = 1, fill = "#c98b8f") =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-74" y="-50" width="148" height="34" rx="12" fill="${fill}"/><rect x="-80" y="-24" width="160" height="22" rx="9" fill="${fill}" /><rect x="-86" y="-38" width="18" height="36" rx="8" fill="${fill}"/><rect x="68" y="-38" width="18" height="36" rx="8" fill="${fill}"/><rect x="-80" y="-24" width="160" height="6" rx="3" fill="#000" opacity=".06"/><path d="M-70 -2 L-70 6 M70 -2 L70 6" stroke="#6b4a3c" stroke-width="4" stroke-linecap="round"/></g>`;

export const grain = (id = "fgrain") =>
  `<filter id="${id}"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .25  0 0 0 0 .15  0 0 0 0 .15  0 0 0 .22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;
