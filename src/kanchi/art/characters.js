/**
 * The two recurring characters, drawn as parametric SVG so every scene can
 * pose them without new artwork.
 *
 *  Ashish — round thin-frame glasses, short full beard, swept-up dark hair,
 *           rust polo or black sherwani.
 *  Kanchi — long dark hair with a side-swept fringe, tiny bindi, gold jhumkas,
 *           lavender saree or sage lehenga.
 *
 * Each figure lives in a 120×210 box with the feet at (60, 204). Options:
 *   x, y, s (scale), flip, tilt (head, deg), arms: { l, r } where each arm is
 *   an angle in degrees (0 = hanging down, + = swings outward) or
 *   [shoulder, elbow] for a bent arm, eyes, mouth, outfit, age (0…1), pose.
 */

export const PALETTE = {
  ink: "#3a2328",
  skinA: "#c98f6b",
  skinAShade: "#b27a58",
  skinK: "#d9a27f",
  skinKShade: "#c48d6b",
  hair: "#2a1e1a",
  hairK: "#1f1615",
  grey: "#cfc8c2",
  greyShade: "#b3aba4",
  polo: "#a2512f",
  poloShade: "#8a4327",
  sherwani: "#26202a",
  pants: "#33293a",
  saree: "#bca6da",
  sareeShade: "#a189c6",
  sareeBorder: "#d8b768",
  sage: "#8fa68a",
  sageShade: "#77906f",
  gold: "#d9b25c",
  cheek: "#ef8b8b",
  white: "#fffaf3",
};

const P = PALETTE;

const lerpHex = (a, b, t) => {
  const pa = a.match(/\w\w/g).map((h) => parseInt(h, 16));
  const pb = b.match(/\w\w/g).map((h) => parseInt(h, 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
};

/* ------------------------------------------------------------------ faces */

function eyes(kind, cx1, cx2, cy) {
  const dot = (cx) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="2.7" ry="3.2" fill="${P.ink}"/><circle cx="${cx + 0.9}" cy="${cy - 1.1}" r="0.9" fill="#fff"/>`;
  const happy = (cx) =>
    `<path d="M${cx - 3.6} ${cy + 1} Q${cx} ${cy - 3.6} ${cx + 3.6} ${cy + 1}" stroke="${P.ink}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const closed = (cx) =>
    `<path d="M${cx - 3.6} ${cy - 0.5} Q${cx} ${cy + 3} ${cx + 3.6} ${cy - 0.5}" stroke="${P.ink}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const heart = (cx) =>
    `<path d="M${cx} ${cy + 3} C${cx - 6} ${cy - 1} ${cx - 3} ${cy - 6} ${cx} ${cy - 3} C${cx + 3} ${cy - 6} ${cx + 6} ${cy - 1} ${cx} ${cy + 3}Z" fill="#d6455d"/>`;
  switch (kind) {
    case "happy": return happy(cx1) + happy(cx2);
    case "closed": return closed(cx1) + closed(cx2);
    case "wink": return dot(cx1) + happy(cx2);
    case "hearts": return heart(cx1) + heart(cx2);
    case "side": return dot(cx1 + 1.5) + dot(cx2 + 1.5);
    default: return dot(cx1) + dot(cx2);
  }
}

function mouth(kind, cx, cy, onBeard = false) {
  const lip = onBeard ? "#8a3b3b" : "#9c3d45";
  switch (kind) {
    case "grin":
      return `<path d="M${cx - 6} ${cy - 1} Q${cx} ${cy + 8} ${cx + 6} ${cy - 1} Z" fill="${lip}"/><path d="M${cx - 4.5} ${cy - 0.3} L${cx + 4.5} ${cy - 0.3}" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`;
    case "kiss":
      return `<path d="M${cx - 1} ${cy - 3} Q${cx + 3} ${cy - 2} ${cx} ${cy} Q${cx + 3} ${cy + 2} ${cx - 1} ${cy + 3}" stroke="${lip}" stroke-width="1.9" fill="none" stroke-linecap="round"/>`;
    case "o":
      return `<ellipse cx="${cx}" cy="${cy + 1}" rx="2.6" ry="3.2" fill="${lip}"/>`;
    case "flat":
      return `<path d="M${cx - 3.5} ${cy} L${cx + 3.5} ${cy}" stroke="${lip}" stroke-width="1.9" stroke-linecap="round"/>`;
    case "pout":
      return `<path d="M${cx - 4} ${cy + 2} Q${cx} ${cy - 2} ${cx + 4} ${cy + 2}" stroke="${lip}" stroke-width="1.9" fill="none" stroke-linecap="round"/>`;
    default:
      return `<path d="M${cx - 5} ${cy - 1} Q${cx} ${cy + 5} ${cx + 5} ${cy - 1}" stroke="${lip}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  }
}

/* ------------------------------------------------------------------- arms */

/**
 * One arm from a shoulder pivot. `spec` is an angle (straight arm) or
 * [shoulder, elbow]. `side` is -1 for the figure's right (viewer's left).
 */
function arm(sx, sy, spec, side, { skin, sleeve, sleeveLen = 0.5, len = 36, width = 10.5, holding = "" }) {
  const [a1, a2] = Array.isArray(spec) ? spec : [spec, 0];
  const seg = len / 2;
  const rot1 = side * a1;
  const rot2 = side * a2;
  const sleeveStroke = sleeve
    ? `<line x1="0" y1="0" x2="0" y2="${seg * Math.min(1, sleeveLen * 2)}" stroke="${sleeve}" stroke-width="${width + 1.5}" stroke-linecap="round"/>`
    : "";
  const sleeveLower = sleeve && sleeveLen > 0.5
    ? `<line x1="0" y1="0" x2="0" y2="${seg * (sleeveLen - 0.5) * 2}" stroke="${sleeve}" stroke-width="${width + 1}" stroke-linecap="round"/>`
    : "";
  return `<g transform="translate(${sx} ${sy}) rotate(${rot1})">
    <line x1="0" y1="0" x2="0" y2="${seg}" stroke="${skin}" stroke-width="${width}" stroke-linecap="round"/>
    ${sleeveStroke}
    <g transform="translate(0 ${seg}) rotate(${rot2})">
      <line x1="0" y1="0" x2="0" y2="${seg}" stroke="${skin}" stroke-width="${width - 0.6}" stroke-linecap="round"/>
      ${sleeveLower}
      <circle cx="0" cy="${seg + 1.5}" r="${width * 0.56}" fill="${skin}"/>
      ${holding ? `<g transform="translate(0 ${seg + 2}) rotate(${-rot1 - rot2})">${holding}</g>` : ""}
    </g>
  </g>`;
}

const ARM_PRESETS = {
  down: { l: 8, r: 8 },
  open: { l: 112, r: 112 },
  up: { l: 165, r: 165 },
  wave: { l: 8, r: [150, 25] },
  hips: { l: [38, -105], r: [38, -105] },
  heart: { l: [150, -112], r: [150, -112] },
  give: { l: 8, r: [68, 12] },
  hold: { l: 8, r: [30, 0] },
  holdL: { l: [30, 0], r: 8 },
  hug: { l: [-8, -100], r: [-8, -100] },
  cheer: { l: [150, 22], r: [150, 22] },
  kiss: { l: 8, r: [38, -178] },
  shy: { l: [-14, -72], r: [-14, -72] },
};

function resolveArms(arms) {
  if (!arms) return ARM_PRESETS.down;
  if (typeof arms === "string") return ARM_PRESETS[arms] || ARM_PRESETS.down;
  return { ...ARM_PRESETS.down, ...arms };
}

function wrap(inner, { x = 0, y = 0, s = 1, flip = false, cls = "", label = "" }) {
  const t = `translate(${x} ${y}) scale(${flip ? -s : s} ${s})${flip ? " translate(-120 0)" : ""}`;
  const aria = label ? ` role="img" aria-label="${label}"` : "";
  return `<g class="char ${cls}" transform="${t}"${aria}>${inner}</g>`;
}

/* ----------------------------------------------------------------- Ashish */

export function ashish(o = {}) {
  const age = o.age || 0;
  const hair = age ? lerpHex(P.hair, P.grey, Math.min(1, age * 1.1)) : P.hair;
  const beard = age ? lerpHex(P.hair, P.grey, Math.min(1, age * 1.25)) : P.hair;
  const outfit = o.outfit || "polo";
  const shirt = outfit === "sherwani" ? P.sherwani : outfit === "sweater" ? "#7d5a7a" : outfit === "kurta" ? "#f3e6cf" : P.polo;
  const shirtShade = outfit === "sherwani" ? "#18141b" : outfit === "sweater" ? "#6a4b67" : outfit === "kurta" ? "#e3d2b4" : P.poloShade;
  const arms = resolveArms(o.arms);
  const sitting = o.pose === "sit";
  const bodyY = sitting ? 14 : 0;
  const skin = P.skinA;
  const sleeveLen = outfit === "polo" ? 0.42 : 1.02;

  const legs = sitting
    ? `<rect x="36" y="160" width="48" height="16" rx="8" fill="${P.pants}"/>
       <line x1="45" y1="172" x2="44" y2="196" stroke="${P.pants}" stroke-width="13" stroke-linecap="round"/>
       <line x1="75" y1="172" x2="76" y2="196" stroke="${P.pants}" stroke-width="13" stroke-linecap="round"/>
       <ellipse cx="42" cy="201" rx="9" ry="4.5" fill="#1d1719"/><ellipse cx="78" cy="201" rx="9" ry="4.5" fill="#1d1719"/>`
    : `<line x1="47" y1="160" x2="47" y2="196" stroke="${P.pants}" stroke-width="14" stroke-linecap="round"/>
       <line x1="73" y1="160" x2="73" y2="196" stroke="${P.pants}" stroke-width="14" stroke-linecap="round"/>
       <ellipse cx="45" cy="201" rx="10" ry="5" fill="#1d1719"/><ellipse cx="75" cy="201" rx="10" ry="5" fill="#1d1719"/>`;

  const torso = `<g transform="translate(0 ${bodyY})">
    <path d="M33 104 C33 94 44 90 60 90 C76 90 87 94 87 104 L89 158 C89 165 80 168 60 168 C40 168 31 165 31 158 Z" fill="${shirt}"/>
    <path d="M60 92 L60 168" stroke="${shirtShade}" stroke-width="${outfit === "sherwani" ? 1.4 : 0}"/>
    ${outfit === "sherwani"
      ? [104, 118, 132, 146].map((cy) => `<circle cx="60" cy="${cy}" r="1.6" fill="${P.gold}"/>`).join("") +
        `<path d="M50 91 L60 99 L70 91" stroke="${P.gold}" stroke-width="1.4" fill="none" opacity=".8"/>` +
        [[44, 120], [76, 128], [42, 146], [78, 108], [50, 136], [70, 150]]
          .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r=".9" fill="${P.gold}" opacity=".7"/>`).join("")
      : outfit === "polo"
        ? `<path d="M50 91 L60 103 L70 91 L66 89 L60 96 L54 89 Z" fill="${shirtShade}"/><path d="M60 100 L60 114" stroke="${shirtShade}" stroke-width="1.4"/>
           <circle cx="60" cy="106" r="1" fill="#f4e6da"/><circle cx="60" cy="111" r="1" fill="#f4e6da"/>
           <path d="M72 116 l6 0 l0 6 l-3 2 l-3 -2z" fill="#2c3f5a" opacity=".85"/>`
        : outfit === "kurta"
          ? `<path d="M55 91 L60 104 L65 91" stroke="${shirtShade}" stroke-width="1.6" fill="none"/>`
          : `<path d="M50 92 Q60 100 70 92" stroke="${shirtShade}" stroke-width="3" fill="none"/>`}
  </g>`;

  const headY = bodyY;
  const tilt = o.tilt || 0;
  const eyesKind = o.eyes || "dot";
  const mouthKind = o.mouth || "smile";
  const head = `<g transform="translate(0 ${headY}) rotate(${tilt} 60 92)">
    <rect x="53" y="84" width="14" height="12" rx="5" fill="${P.skinAShade}"/>
    <ellipse cx="28.5" cy="66" rx="5" ry="7" fill="${skin}"/><ellipse cx="91.5" cy="66" rx="5" ry="7" fill="${skin}"/>
    <ellipse cx="60" cy="62" rx="31" ry="31.5" fill="${skin}"/>
    ${age > 0.6
      ? `<path d="M30 56 C30 36 42 28 60 28 C78 28 90 36 90 56 C86 46 78 40 70 40 C64 44 54 44 46 40 C38 42 32 48 30 56Z" fill="${hair}"/>`
      : `<path d="M28.5 64 C25 40 37 23 58 22 C70 15 87 18 92 30 C96 38 95 54 91.5 64 C89 52 85 45 78 41 C72 46 60 46 50 43 C40 45 33 52 28.5 64Z" fill="${hair}"/>
         <path d="M46 31 C52 16 76 12 88 26 C80 22 70 22 62 26 C56 28 50 30 46 31Z" fill="${lerpHex(hair, "#ffffff", 0.08)}"/>`}
    <path d="M29.5 64 C29 86 42 99.5 60 99.5 C78 99.5 91 86 90.5 64 C88 73 84 80 77 82 C71 78 49 78 43 82 C36 80 32 73 29.5 64Z" fill="${beard}"/>
    <path d="M46 80.5 C52 76 57 77 60 79 C63 77 68 76 74 80.5 C68 82.5 64 81.5 60 81.5 C56 81.5 52 82.5 46 80.5Z" fill="${beard}"/>
    <ellipse cx="60" cy="86" rx="9" ry="5" fill="${lerpHex(beard, skin, 0.35)}" opacity=".55"/>
    ${mouth(mouthKind, 60, 86, true)}
    ${eyes(eyesKind, 47, 73, 62)}
    <path d="M41 52 Q47 49.5 53 52" stroke="${hair}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M67 52 Q73 49.5 79 52" stroke="${hair}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <g fill="rgba(255,255,255,.14)" stroke="#5d4c40" stroke-width="1.7">
      <circle cx="47" cy="62" r="10"/><circle cx="73" cy="62" r="10"/>
    </g>
    <path d="M57 61 Q60 58.5 63 61" stroke="#5d4c40" stroke-width="1.7" fill="none"/>
    <path d="M37 60 L30 58 M83 60 L90 58" stroke="#5d4c40" stroke-width="1.5"/>
    ${o.blush ? `<ellipse cx="40" cy="74" rx="5" ry="3" fill="${P.cheek}" opacity=".5"/><ellipse cx="80" cy="74" rx="5" ry="3" fill="${P.cheek}" opacity=".5"/>` : ""}
    ${age > 0.5 ? `<path d="M34 64 l-3 -2 M34 67 l-3 1 M86 64 l3 -2 M86 67 l3 1" stroke="${P.skinAShade}" stroke-width="1.2" stroke-linecap="round"/>` : ""}
  </g>`;

  const armOpts = { skin, sleeve: shirt, sleeveLen, len: 36, width: 11 };
  const armL = arm(33, 100 + bodyY, arms.l, 1, { ...armOpts, holding: o.holdL || "" });
  const armR = arm(87, 100 + bodyY, arms.r, -1, { ...armOpts, holding: o.holdR || "" });
  const cane = o.cane ? `<path d="M96 140 L100 203 M96 140 Q96 132 104 132" stroke="#7a5233" stroke-width="3.5" fill="none" stroke-linecap="round"/>` : "";
  const behind = o.armsBehind ? armL + armR : "";
  const front = o.armsBehind ? "" : armL + armR;
  return wrap(`${behind}${legs}${torso}${head}${cane}${front}`, { ...o, cls: `ashish ${o.cls || ""}` });
}

/* ----------------------------------------------------------------- Kanchi */

export function kanchi(o = {}) {
  const age = o.age || 0;
  const hair = age ? lerpHex(P.hairK, P.grey, Math.min(1, age * 1.05)) : P.hairK;
  const outfit = o.outfit || "saree";
  const main = outfit === "lehenga" ? P.sage : outfit === "sweater" ? "#e6b8c0" : outfit === "night" ? "#9fb2d6" : P.saree;
  const shade = outfit === "lehenga" ? P.sageShade : outfit === "sweater" ? "#d39aa5" : outfit === "night" ? "#869bc4" : P.sareeShade;
  const arms = resolveArms(o.arms);
  const sitting = o.pose === "sit";
  const bodyY = sitting ? 14 : 0;
  const skin = P.skinK;
  const bun = age > 0.55 || o.hair === "bun";

  const backHair = bun
    ? `<circle cx="60" cy="27" r="13" fill="${hair}"/>`
    : `<path d="M27 62 C22 34 40 22 60 22 C82 22 98 34 94 62 C97 92 98 120 92 140 C84 146 72 146 66 140 L60 100 L54 140 C48 146 36 146 28 140 C22 120 23 92 27 62Z" fill="${hair}"/>`;

  const skirt = sitting
    ? `<path d="M38 136 C44 132 76 132 82 136 L94 197 C74 203 46 203 26 197 Z" fill="${main}"/>
       <path d="M26 197 C46 203 74 203 94 197" stroke="${P.sareeBorder}" stroke-width="3.2" fill="none"/>
       <path d="M40 150 Q60 160 80 150" stroke="${shade}" stroke-width="1.4" fill="none" opacity=".7"/>
       <ellipse cx="49" cy="203" rx="7" ry="3.6" fill="${P.skinKShade}"/><ellipse cx="71" cy="203" rx="7" ry="3.6" fill="${P.skinKShade}"/>`
    : `<path d="M41 120 L79 120 L93 196 C74 202 46 202 27 196 Z" fill="${main}"/>
       <path d="M27 196 C46 202 74 202 93 196" stroke="${P.sareeBorder}" stroke-width="3.2" fill="none"/>
       <path d="M52 124 L48 196 M66 124 L70 196" stroke="${shade}" stroke-width="1.3" opacity=".6"/>
       <ellipse cx="49" cy="203" rx="7" ry="3.6" fill="${P.skinKShade}"/><ellipse cx="71" cy="203" rx="7" ry="3.6" fill="${P.skinKShade}"/>`;

  const bodice = `<g transform="translate(0 ${bodyY})">
    <path d="M38 104 C38 95 47 91 60 91 C73 91 82 95 82 104 L80 124 C72 128 48 128 40 124 Z" fill="${main}"/>
    ${outfit === "saree" || outfit === "lehenga"
      ? `<path d="M76 93 C70 108 56 124 42 150 L56 152 C66 128 78 112 84 100 Z" fill="${shade}" opacity=".9"/>
         <path d="M76 93 C70 108 56 124 42 150" stroke="${P.sareeBorder}" stroke-width="2.2" fill="none"/>
         ${[0.2, 0.45, 0.7].map((t) => `<circle cx="${76 - 30 * t}" cy="${100 + 45 * t}" r=".9" fill="#fff8e7"/>`).join("")}`
      : `<path d="M52 92 Q60 99 68 92" stroke="${shade}" stroke-width="2.6" fill="none"/>`}
  </g>`;

  const tilt = o.tilt || 0;
  const head = `<g transform="translate(0 ${bodyY}) rotate(${tilt} 60 92)">
    <rect x="54" y="84" width="12" height="12" rx="5" fill="${P.skinKShade}"/>
    <ellipse cx="60" cy="63" rx="30" ry="30.5" fill="${skin}"/>
    ${eyes(o.eyes || "dot", 48, 72, 64)}
    <path d="M43 55 Q48 52.5 53 54.5" stroke="${hair}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="M67 54.5 Q72 52.5 77 55" stroke="${hair}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <ellipse cx="41" cy="75" rx="5.5" ry="3.3" fill="${P.cheek}" opacity="${o.blush ? 0.75 : 0.42}"/>
    <ellipse cx="79" cy="75" rx="5.5" ry="3.3" fill="${P.cheek}" opacity="${o.blush ? 0.75 : 0.42}"/>
    ${mouth(o.mouth || "smile", 60, 80)}
    <circle cx="60" cy="49" r="1.7" fill="#b3263e"/>
    ${bun
      ? `<path d="M30 62 C28 38 42 30 60 30 C78 30 92 38 90 62 C86 50 76 42 62 42 C50 44 38 50 30 62Z" fill="${hair}"/>`
      : `<path d="M30 66 C27 40 43 26 62 26 C82 26 95 40 91 66 C88 52 82 44 74 40 C67 48 52 52 38 52 C34 56 31 61 30 66Z" fill="${hair}"/>
         <path d="M62 27 C70 34 72 38 74 40" stroke="${lerpHex(hair, "#ffffff", 0.12)}" stroke-width="1.4" fill="none"/>`}
    <g fill="${P.gold}">
      <circle cx="30.5" cy="72" r="1.6"/><path d="M27.5 74 h6 l-1.2 5 h-3.6z"/>
      <circle cx="89.5" cy="72" r="1.6"/><path d="M86.5 74 h6 l-1.2 5 h-3.6z"/>
    </g>
    ${age > 0.5 ? `<g fill="none" stroke="#6d5b52" stroke-width="1.5"><circle cx="48" cy="64" r="7.5"/><circle cx="72" cy="64" r="7.5"/><path d="M55.5 63 Q60 61 64.5 63"/></g>` : ""}
  </g>`;

  const armOpts = { skin, sleeve: main, sleeveLen: 0.38, len: 33, width: 9 };
  const armL = arm(39, 100 + bodyY, arms.l, 1, { ...armOpts, holding: o.holdL || "" });
  const armR = arm(81, 100 + bodyY, arms.r, -1, { ...armOpts, holding: o.holdR || "" });
  const behind = o.armsBehind ? armL + armR : "";
  const front = o.armsBehind ? "" : armL + armR;
  return wrap(`<g transform="translate(0 ${bodyY})">${backHair}</g>${behind}${skirt}${bodice}${head}${front}`, {
    ...o,
    cls: `kanchi ${o.cls || ""}`,
  });
}

/* ------------------------------------------------------------------ props */

export const props = {
  heart: (size = 10, fill = "#d6455d") =>
    `<path d="M0 ${size * 0.35} C${-size} ${-size * 0.35} ${-size * 0.45} ${-size} 0 ${-size * 0.45} C${size * 0.45} ${-size} ${size} ${-size * 0.35} 0 ${size * 0.35}Z" fill="${fill}"/>`,
  rose: (fill = "#c9374f") =>
    `<g><path d="M0 0 L0 30" stroke="#5f8a57" stroke-width="2.2"/><path d="M0 16 q-8 -4 -10 2 q6 2 10 -2" fill="#6e9a63"/>
     <circle cx="0" cy="-2" r="7" fill="${fill}"/><path d="M-4 -3 q4 -6 8 0 q-4 3 -8 0" fill="${lerpHex(fill, "#000000", 0.18)}"/></g>`,
  bouquet: () =>
    `<g transform="translate(0 -10)"><path d="M-10 6 L0 34 L10 6 Z" fill="#f3d9c9" stroke="#e3b7a3" stroke-width="1"/>
     <circle cx="-7" cy="0" r="6" fill="#e07a8a"/><circle cx="6" cy="-2" r="6.5" fill="#c9374f"/><circle cx="0" cy="-9" r="6" fill="#f2b8c6"/>
     <circle cx="-1" cy="2" r="5" fill="#f6d27a"/><path d="M-12 -4 q-4 -6 2 -6 M12 -6 q5 -5 -1 -7" stroke="#6e9a63" stroke-width="2" fill="none"/></g>`,
  cup: (fill = "#fffaf3") =>
    `<g><rect x="-6" y="-8" width="12" height="12" rx="2.5" fill="${fill}" stroke="#d7c3b0"/><path d="M6 -5 q5 0 5 3 q0 3 -5 3" stroke="#d7c3b0" stroke-width="1.6" fill="none"/>
     <path d="M-2 -12 q-2 -3 0 -6 M2 -12 q2 -3 0 -6" stroke="#cdb8a6" stroke-width="1.2" fill="none" opacity=".8"/></g>`,
  umbrella: (fill = "#b3263e") =>
    `<g><path d="M0 0 L0 -64" stroke="#5a4048" stroke-width="2.2"/><path d="M0 0 q0 5 -5 5" stroke="#5a4048" stroke-width="2.2" fill="none"/>
     <path d="M-46 -60 Q0 -112 46 -60 Q34 -68 23 -60 Q11 -68 0 -60 Q-11 -68 -23 -60 Q-34 -68 -46 -60Z" fill="${fill}"/>
     <path d="M0 -60 Q-6 -84 0 -88 Q6 -84 0 -60" fill="rgba(255,255,255,.18)"/></g>`,
  spoon: () => `<g><path d="M0 0 L0 -20" stroke="#a98463" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="0" cy="-23" rx="3.6" ry="5" fill="#a98463"/></g>`,
};

/**
 * The two of them side by side (Ashish on the left), hands meeting in the
 * middle unless `hands: false`. `gap` is the distance between figure boxes.
 */
export function couple({ x = 0, y = 0, s = 1, gap = 92, hands = true, a = {}, k = {} } = {}) {
  const ashX = 87; // his left-hand shoulder x inside his box
  const kanX = gap + 39;
  const midX = (ashX + kanX) / 2;
  const angA = Math.min(80, (Math.asin(Math.min(1, (midX - ashX) / 36)) * 180) / Math.PI);
  const angK = Math.min(80, (Math.asin(Math.min(1, (kanX - midX) / 33)) * 180) / Math.PI);
  const aArms = hands ? { ...(a.arms && typeof a.arms === "object" ? a.arms : {}), r: [angA, 0] } : a.arms;
  const kArms = hands ? { ...(k.arms && typeof k.arms === "object" ? k.arms : {}), l: [angK, 0] } : k.arms;
  return `<g transform="translate(${x} ${y}) scale(${s})">${ashish({ ...a, arms: aArms })}${kanchi({ ...k, x: gap, arms: kArms })}</g>`;
}

/** Wrap one or more figures in a standalone, responsive SVG. */
export function svg(inner, { w = 120, h = 210, cls = "", label = "", pad = 0 } = {}) {
  const aria = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="art ${cls}" viewBox="${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}" ${aria} xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
}
