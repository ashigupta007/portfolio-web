/**
 * 21 · Memories we haven't made yet. A swipeable row of illustrated
 * postcards from the future — every one labelled "imagined", every caption
 * in the future tense. Native scroll-snap does the swiping (fast, accessible,
 * keyboard-friendly); arrows and dots are there for anyone who'd rather tap.
 */
import { props } from "../art/characters.js";
import {
  bench, boxes, cake, cloud, fairyLights, glow, gradient, heart, moon, mug, note, plant, rain, softFilter, stand, star, steam, tree,
} from "../art/scenery.js";
import { esc, h, wait } from "../core/ui.js";
import css from "./future.css?inline";

export { css };

const W = 320;
const H = 240;
const GROUND = 226;

/** Where a straight arm's hand ends up, in scene coordinates. */
function handAt(fx, fy, s, who, side, angle) {
  const sx = who === "a" ? (side > 0 ? 33 : 87) : side > 0 ? 39 : 81;
  const len = who === "a" ? 37 : 34;
  const rot = ((side * angle) * Math.PI) / 180;
  const lx = sx + -Math.sin(rot) * len;
  const ly = 100 + Math.cos(rot) * len;
  return [fx - 60 * s + lx * s, fy - 204 * s + ly * s];
}

const ART = {
  morning: (p) => `
    <defs>${gradient(`${p}w`, [[0, "#ffd1a8"], [0.6, "#ffe9c4"], [1, "#fff6e4"]])}${gradient(`${p}r`, [[0, "#fbefe2"], [1, "#f3dfcd"]])}${softFilter}</defs>
    <rect width="${W}" height="${H}" fill="url(#${p}r)"/>
    <rect x="22" y="28" width="104" height="120" rx="4" fill="url(#${p}w)"/>
    <circle cx="74" cy="118" r="22" fill="#ffc27a" opacity=".85"/>
    ${glow(74, 118, 40, "#ffd59a", 0.5)}
    <path d="M22 88 H126 M74 28 V148" stroke="#fbefe2" stroke-width="5"/>
    <rect x="16" y="22" width="116" height="132" rx="6" fill="none" stroke="#e6d0bb" stroke-width="6"/>
    <path d="M12 18 C30 60 26 120 20 160 L8 160 L8 18Z" fill="#e9b9bd" opacity=".9"/>
    <polygon points="126,60 210,226 330,226 330,190 136,40" fill="#fff3d9" opacity=".45"/>
    <rect x="0" y="${GROUND}" width="${W}" height="${H - GROUND}" fill="#e7cfb7"/>
    ${boxes(262, GROUND, 1.1)}
    ${stand("a", 150, GROUND, 0.56, { outfit: "sweater", arms: "up", eyes: "closed", mouth: "o" })}
    ${stand("k", 212, GROUND, 0.56, { outfit: "night", arms: { r: [-14, -78] }, holdR: mug(0, 6, "#fffaf3", 1.6), eyes: "happy", tilt: -4 })}
    ${steam(205, 128, 1.1)}
    <text x="146" y="70" class="zz" font-size="14" fill="#b9767e">yawn</text>`,

  sunday: (p) => `
    <defs>${gradient(`${p}b`, [[0, "#f7e6d3"], [1, "#efd7c2"]])}${softFilter}</defs>
    <rect width="${W}" height="${H}" fill="url(#${p}b)"/>
    <rect x="214" y="20" width="84" height="92" rx="4" fill="#fff1d6"/>
    <path d="M214 66 H298 M256 20 V112" stroke="#f7e6d3" stroke-width="4"/>
    ${glow(256, 66, 46, "#ffe4b0", 0.55)}
    <polygon points="214,112 298,112 250,226 150,226" fill="#fff4dc" opacity=".35"/>
    ${plant(30, GROUND, 1.5)}
    <rect x="0" y="${GROUND}" width="${W}" height="${H - GROUND}" fill="#e2c7ad"/>
    <rect x="62" y="140" width="200" height="70" rx="18" fill="#b9767e"/>
    <rect x="70" y="198" width="184" height="16" rx="7" fill="#c98b8f"/>
    <rect x="66" y="210" width="192" height="10" rx="4" fill="#a8686f"/>
    <rect x="50" y="168" width="26" height="54" rx="11" fill="#c98b8f"/><rect x="248" y="168" width="26" height="54" rx="11" fill="#c98b8f"/>
    <path d="M78 220 v6 M246 220 v6" stroke="#6b4a3c" stroke-width="4" stroke-linecap="round"/>
    ${stand("a", 128, GROUND, 0.62, { pose: "sit", outfit: "sweater", arms: { r: [-12, -70], l: 6 }, holdR: mug(0, 4, "#fffaf3", 1.7), eyes: "happy", tilt: 6 })}
    ${stand("k", 192, GROUND, 0.62, { pose: "sit", outfit: "night", arms: { l: [-12, -70], r: 6 }, holdL: mug(0, 4, "#fde9ec", 1.7), eyes: "closed", tilt: -9, blush: true })}
    ${steam(116, 140)}${steam(206, 140)}`,

  cooking: (p) => `
    <defs>${gradient(`${p}k`, [[0, "#f3efe6"], [1, "#e9e1d2"]])}
      <pattern id="${p}t" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#f7f2e8"/><rect width="21" height="21" fill="#eaf0e6"/></pattern>${softFilter}</defs>
    <rect width="${W}" height="${H}" fill="url(#${p}k)"/>
    <rect x="0" y="70" width="${W}" height="130" fill="url(#${p}t)"/>
    <path d="M40 22 H280" stroke="#9a7b62" stroke-width="3"/>
    <path d="M70 22 v12 M120 22 v16 M116 38 h8 v18 h-8Z M250 22 v10" stroke="#7d6a5c" stroke-width="2" fill="#c9b8a6"/>
    <circle cx="70" cy="42" r="8" fill="#c9b8a6" stroke="#7d6a5c" stroke-width="2"/>
    <circle cx="250" cy="42" r="11" fill="none" stroke="#7d6a5c" stroke-width="3"/>
    ${stand("a", 112, 244, 0.7, { outfit: "polo", arms: { l: [-18, -70], r: [72, -18] }, holdR: props.spoon(), eyes: "happy", mouth: "grin" })}
    ${stand("k", 214, 244, 0.7, { outfit: "saree", arms: "shy", eyes: "happy", mouth: "o", tilt: -9, blush: true })}
    <circle cx="96" cy="108" r="3.2" fill="#fff"/><circle cx="88" cy="114" r="2.2" fill="#fff"/><circle cx="226" cy="74" r="2.4" fill="#fff"/>
    <g class="flour" opacity=".92"><circle cx="160" cy="70" r="11" fill="#fff"/><circle cx="172" cy="60" r="8" fill="#fff"/><circle cx="150" cy="58" r="6" fill="#fff"/><circle cx="180" cy="74" r="5" fill="#fffaf3"/></g>
    <rect x="0" y="196" width="${W}" height="44" fill="#c9a27e"/><rect x="0" y="192" width="${W}" height="9" rx="2" fill="#dcbb98"/>
    <rect x="22" y="170" width="54" height="24" rx="5" fill="#5f6f7a"/><rect x="16" y="166" width="66" height="6" rx="3" fill="#4d5b64"/>
    ${steam(48, 162, 1.4)}
    <ellipse cx="278" cy="186" rx="26" ry="8" fill="#f3e6d3"/><path d="M252 186 C254 200 302 200 304 186" fill="#e3d3bd"/>
    <circle cx="272" cy="180" r="3" fill="#f6d27a"/><circle cx="283" cy="182" r="3.5" fill="#fff"/><path d="M262 170 l8 10" stroke="#b08a66" stroke-width="2.4" stroke-linecap="round"/>`,

  roadtrip: (p) => `
    <defs>${gradient(`${p}s`, [[0, "#ffd3b0"], [0.55, "#ffe9cf"], [1, "#fff3e2"]])}${softFilter}</defs>
    <rect width="${W}" height="${H}" fill="url(#${p}s)"/>
    <circle cx="250" cy="70" r="26" fill="#ffc98a" opacity=".9"/>${glow(250, 70, 46, "#ffd8a8", 0.5)}
    <g class="drift">${cloud(40, 40, 0.9)}${cloud(150, 26, 0.7, "#fff", 0.8)}</g>
    <path d="M0 150 C60 110 110 120 160 140 C210 160 260 110 320 120 L320 240 L0 240Z" fill="#b8c9a8"/>
    <path d="M0 176 C70 150 140 170 200 176 C250 182 290 160 320 166 L320 240 L0 240Z" fill="#9db48f"/>
    <path d="M0 224 C80 206 240 206 320 222 L320 240 L0 240Z" fill="#6f6466"/>
    <path class="dash" d="M0 230 C80 214 240 214 320 230" stroke="#f6e3c0" stroke-width="2.4" stroke-dasharray="12 12" fill="none"/>
    <g class="bob">
      ${stand("a", 132, 216, 0.5, { outfit: "polo", arms: { l: [60, -30], r: [-10, -40] }, eyes: "happy", mouth: "grin" })}
      ${stand("k", 182, 216, 0.5, { outfit: "saree", arms: { l: 8, r: [165, 10] }, eyes: "happy", mouth: "grin", tilt: -8 })}
      <path d="M78 206 C78 192 88 186 104 184 L118 178 L222 178 C238 178 248 186 252 196 L258 206 C262 214 258 222 246 222 L88 222 C80 222 78 214 78 206Z" fill="#b3263e"/>
      <path d="M118 178 L126 158 L132 158 L128 178Z" fill="#7a1830"/>
      <path d="M86 204 H250" stroke="#7a1830" stroke-width="2" opacity=".5"/>
      <circle cx="248" cy="200" r="3.4" fill="#ffe3a8"/>
      <circle cx="110" cy="222" r="13" fill="#2e2630"/><circle cx="110" cy="222" r="5" fill="#cfc8c2"/>
      <circle cx="222" cy="222" r="13" fill="#2e2630"/><circle cx="222" cy="222" r="5" fill="#cfc8c2"/>
    </g>
    ${heart(270, 150, 7, "#d6455d", "float-heart")}`,

  rain: (p) => {
    const [hx, hy] = handAt(118, GROUND, 0.58, "a", -1, 168);
    return `
    <defs>${gradient(`${p}s`, [[0, "#7f86a8"], [0.6, "#a6a9c2"], [1, "#c9c3d3"]])}${softFilter}</defs>
    <rect width="${W}" height="${H}" fill="url(#${p}s)"/>
    <rect x="18" y="60" width="40" height="166" fill="#6d7192" opacity=".45"/><rect x="262" y="40" width="46" height="186" fill="#6d7192" opacity=".45"/>
    <rect x="28" y="74" width="8" height="10" fill="#ffe3a8" opacity=".7"/><rect x="274" y="60" width="8" height="10" fill="#ffe3a8" opacity=".7"/><rect x="290" y="96" width="8" height="10" fill="#ffe3a8" opacity=".5"/>
    <path d="M238 226 V90 q0 -10 10 -10 h8" stroke="#3f3d52" stroke-width="3" fill="none"/>
    ${glow(258, 86, 26, "#ffe3a8", 0.6)}<circle cx="258" cy="84" r="5" fill="#fff1c9"/>
    <rect x="0" y="${GROUND}" width="${W}" height="${H - GROUND}" fill="#5d5f78"/>
    <ellipse class="ripple" cx="70" cy="232" rx="22" ry="3" fill="none" stroke="#c9cfe6" stroke-width="1"/>
    <ellipse class="ripple r2" cx="220" cy="234" rx="18" ry="2.5" fill="none" stroke="#c9cfe6" stroke-width="1"/>
    ${rain(W, H, 40)}
    ${stand("a", 118, GROUND, 0.58, { outfit: "sweater", arms: { l: 8, r: 168 }, eyes: "happy", tilt: 6 })}
    ${stand("k", 172, GROUND, 0.58, { outfit: "saree", arms: { l: [-10, -60] }, eyes: "happy", blush: true, tilt: -8 })}
    <path d="M${hx} ${hy} L${hx + 6} ${hy - 64}" stroke="#4b3a40" stroke-width="2.4"/>
    <path d="M${hx} ${hy} q0 6 -5 6" stroke="#4b3a40" stroke-width="2.4" fill="none"/>
    <g transform="translate(${hx + 7} ${hy - 62}) rotate(4)">
      <path d="M-74 0 Q0 -72 74 0 Q56 -10 37 0 Q18 -10 0 0 Q-18 -10 -37 0 Q-56 -10 -74 0Z" fill="#b3263e"/>
      <path d="M0 0 Q-10 -40 0 -50 Q10 -40 0 0" fill="#fff" opacity=".14"/><path d="M-37 0 Q-30 -44 0 -50" stroke="#7a1830" stroke-width="1" fill="none" opacity=".5"/><path d="M37 0 Q30 -44 0 -50" stroke="#7a1830" stroke-width="1" fill="none" opacity=".5"/>
      <circle cx="0" cy="-52" r="2.4" fill="#7a1830"/>
    </g>`;
  },

  birthday: (p) => `
    <defs>${gradient(`${p}b`, [[0, "#fbe3e6"], [1, "#f6d3d8"]])}${softFilter}</defs>
    <rect width="${W}" height="${H}" fill="url(#${p}b)"/>
    <path d="M0 16 Q160 60 320 16" stroke="#b9767e" stroke-width="1.2" fill="none"/>
    ${[0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.92].map((t, i) => {
      const x = t * 320; const y = 16 + 44 * 4 * t * (1 - t) * 0.5;
      return `<path d="M${x - 9} ${y} L${x + 9} ${y} L${x} ${y + 16}Z" fill="${["#b3263e", "#bca6da", "#f6d27a", "#8fa68a"][i % 4]}"/>`;
    }).join("")}
    <g class="balloon"><path d="M36 150 C30 120 50 110 40 96" stroke="#9a7a80" stroke-width="1" fill="none"/><ellipse cx="40" cy="80" rx="15" ry="18" fill="#bca6da"/></g>
    <g class="balloon b2"><path d="M290 150 C296 120 276 110 284 90" stroke="#9a7a80" stroke-width="1" fill="none"/><ellipse cx="284" cy="74" rx="15" ry="18" fill="#f2b8c6"/></g>
    <rect x="0" y="${GROUND}" width="${W}" height="${H - GROUND}" fill="#e7c3c6"/>
    ${stand("k", 132, GROUND, 0.58, { outfit: "lehenga", arms: "cheer", eyes: "happy", mouth: "grin" })}
    <path d="M124 92 L132 64 L142 92Z" fill="#f6d27a"/><circle cx="132" cy="63" r="3.5" fill="#b3263e"/><path d="M126 86 l12 -2" stroke="#b3263e" stroke-width="1.4"/>
    ${stand("a", 216, GROUND, 0.58, { outfit: "kurta", arms: "cheer", eyes: "happy", mouth: "grin" })}
    <rect x="128" y="196" width="104" height="30" rx="4" fill="#fffaf3"/><path d="M128 204 h104" stroke="#e9cfd3" stroke-width="2"/>
    ${cake(180, 198, 0.85)}
    <g class="confetti">${[[70, 60, "#b3263e"], [250, 120, "#f6d27a"], [96, 130, "#8fa68a"], [262, 50, "#bca6da"], [180, 70, "#b3263e"], [60, 110, "#f6d27a"]].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="6" height="3" fill="${c}" transform="rotate(${x % 60} ${x} ${y})"/>`).join("")}</g>`,

  dance: (p) => `
    <defs>${gradient(`${p}n`, [[0, "#2c2750"], [0.7, "#4a3a6b"], [1, "#6b4e7a"]])}${softFilter}</defs>
    <rect width="${W}" height="${H}" fill="url(#${p}n)"/>
    ${star(40, 74, 1.4)}${star(280, 90, 1.2)}${star(220, 60, 1)}${star(90, 100, 1)}
    ${fairyLights(-10, 20, 170, 26, 30, 8)}${fairyLights(150, 26, 330, 18, 28, 8)}
    <ellipse cx="160" cy="226" rx="120" ry="16" fill="#ffe3b0" opacity=".14"/>
    ${glow(160, 170, 70, "#ffd9a0", 0.18)}
    <rect x="0" y="${GROUND}" width="${W}" height="${H - GROUND}" fill="#3a2e55"/>
    <g class="sway">
      ${stand("a", 106, GROUND, 0.6, { outfit: "kurta", arms: { l: [20, -60], r: [150, -12] }, eyes: "happy", mouth: "grin", tilt: 6 })}
      ${stand("k", 186, GROUND, 0.6, { outfit: "lehenga", arms: { l: [150, -12], r: [60, 10] }, eyes: "closed", mouth: "grin", tilt: -10 })}
      <path d="M148 210 q-8 -6 -14 2 M232 206 q8 -8 16 0" stroke="#e7cf9a" stroke-width="1.4" fill="none" opacity=".7"/>
    </g>
    ${note(60, 120, 1, "#e7cf9a")}${note(262, 140, 0.9, "#f2b8c6")}${note(230, 96, 0.7, "#e7cf9a")}`,

  old: (p) => `
    <defs>${gradient(`${p}s`, [[0, "#c9b4e0"], [0.5, "#f6c7b6"], [1, "#ffe3c4"]])}${softFilter}</defs>
    <rect width="${W}" height="${H}" fill="url(#${p}s)"/>
    <circle cx="232" cy="176" r="34" fill="#ffd29a" opacity=".9"/>${glow(232, 176, 70, "#ffd9a8", 0.45)}
    <path d="M0 190 C80 176 200 186 320 178 L320 240 L0 240Z" fill="#b7a07f" opacity=".55"/>
    ${tree(54, GROUND, 1.05, "#8fa68a", "#7a9474")}
    <rect x="0" y="${GROUND - 14}" width="${W}" height="${H - GROUND + 14}" fill="#9db48f"/>
    ${bench(170, GROUND + 2, 0.9, "#8a5c3e")}
    ${stand("a", 140, GROUND + 4, 0.52, { pose: "sit", age: 1, outfit: "sweater", arms: { l: 8, r: [34, 0] }, eyes: "happy", tilt: 7 })}
    ${stand("k", 196, GROUND + 4, 0.52, { pose: "sit", age: 1, outfit: "sweater", arms: { l: [34, 0], r: 8 }, eyes: "happy", tilt: -8 })}
    <g class="leaves"><path d="M96 70 q6 -4 10 2 q-6 4 -10 -2" fill="#d9a05b"/><path d="M130 50 q6 -4 10 2 q-6 4 -10 -2" fill="#c9774f"/><path d="M70 40 q6 -4 10 2 q-6 4 -10 -2" fill="#e0b45e"/></g>
    <path d="M256 70 q6 -5 12 0 q6 -5 12 0" stroke="#6b5468" stroke-width="1.4" fill="none"/><path d="M280 54 q4 -4 9 0 q4 -4 9 0" stroke="#6b5468" stroke-width="1.2" fill="none"/>
    ${heart(170, 130, 6, "#d6455d", "float-heart")}`,
};

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const cards = c.cards || [];
  const hasPhoto = (id) => { if (!id) return false; try { return !!ctx.photoUrl(id); } catch { return false; } };

  const track = h("div.fut-track", { role: "region", "aria-roledescription": "carousel", "aria-label": c.title, tabindex: "0" });
  cards.forEach((card, i) => {
    const art = (ART[card.art] || ART.sunday)(`fa${i}`);
    track.append(
      h("article.fut-card", { "aria-roledescription": "slide", "aria-label": `${i + 1} of ${cards.length}: ${card.label}`, style: { "--tilt": `${i % 2 ? 0.8 : -0.8}deg` } },
        // an approved imagined picture (see docs/ai-couple-images.md) replaces the drawing
        hasPhoto(card.photo)
          ? h("div.fut-art.fut-photo", {}, ctx.photo(card.photo, { sizes: "(min-width: 700px) 420px, 86vw", alt: `${card.label} — an imagined picture of a moment that hasn’t happened yet` }))
          : h("div.fut-art", { html: `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(card.label)} — an illustration of a moment that hasn’t happened yet">${art}</svg>` }),
        h("div.fut-text", {},
          h("div.fut-meta", {},
            h("span.k-chip", { text: ctx.ui.imagined || "imagined" }),
            h("span.fut-n", { text: `${String(i + 1).padStart(2, "0")} / ${String(cards.length).padStart(2, "0")}` })),
          h("h3.fut-label", { text: card.label }),
          h("p.fut-cap", { text: card.text }))));
  });

  const prev = h("button.fut-arrow", { type: "button", "aria-label": "Previous", html: "&#8592;" });
  const next = h("button.fut-arrow", { type: "button", "aria-label": "Next", html: "&#8594;" });
  const dots = h("div.fut-dots", { "aria-hidden": "true" }, ...cards.map(() => h("i")));
  const end = h("p.fut-end.k-hand", { text: c.end });

  const wrap = h("div.fut", {},
    h("header.fut-head.rise", {},
      h("span.k-eyebrow", { text: c.eyebrow }),
      h("h2.k-title.fut-title", { text: c.title })),
    track,
    h("nav.fut-nav", { "aria-label": "Postcards" }, prev, dots, next),
    end);
  el.append(wrap);

  let active = -1;
  const seen = new Set();
  const step = () => track.querySelector(".fut-card")?.getBoundingClientRect().width + 14 || 300;
  const setActive = (i) => {
    if (i === active) return;
    active = i;
    [...track.children].forEach((n, k) => n.classList.toggle("active", k === i));
    [...dots.children].forEach((n, k) => n.classList.toggle("on", k === i));
    prev.disabled = i === 0;
    next.disabled = i === cards.length - 1;
    if (seen.size && !seen.has(i)) ctx.sfx("paper");
    seen.add(i);
    if (i === cards.length - 1 || seen.size >= cards.length) {
      if (!end.classList.contains("in") && getComputedStyle(end).display === "none") ctx.toast(c.end, "", 4200);
      end.classList.add("in");
      ctx.done();
    }
  };
  const go = (i) => track.scrollTo({ left: Math.max(0, Math.min(cards.length - 1, i)) * step(), behavior: ctx.reduced ? "auto" : "smooth" });
  let raf = 0;
  track.addEventListener("scroll", () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => setActive(Math.round(track.scrollLeft / step())));
  }, { passive: true, signal });
  prev.addEventListener("click", () => go(active - 1), { signal });
  next.addEventListener("click", () => go(active + 1), { signal });
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(active + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(active - 1); }
  }, { signal });

  setActive(0);
  await wait(80);
  wrap.querySelector(".fut-head").classList.add("in");
  return () => cancelAnimationFrame(raf);
}
