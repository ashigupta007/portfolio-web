/**
 * 05 · One flower at a time. Seven illustrated flowers grow on a little hill;
 * each tap plucks one into a kraft-paper bouquet and shows its tag. When the
 * bouquet is full, a tiny Ashish runs in and hands it over.
 */
import { ashish, svg } from "../art/characters.js";
import { esc, h, heartBurst, wait } from "../core/ui.js";
import css from "./bouquet.css?inline";

export { css };

const STEM = (d = "M30 130 C28 104 32 76 30 48") => `<path d="${d}" stroke="#5f8a57" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const LEAF = (x, y, flip = 1, c = "#6e9a63") =>
  `<path d="M${x} ${y} C${x - 12 * flip} ${y - 8} ${x - 18 * flip} ${y - 4} ${x - 20 * flip} ${y + 2} C${x - 12 * flip} ${y + 6} ${x - 4 * flip} ${y + 4} ${x} ${y}Z" fill="${c}"/>`;

const FLOWERS = {
  rose: () => `${STEM()}${LEAF(30, 94)}${LEAF(31, 76, -1)}
    <path d="M13 34 C11 19 22 13 30 15 C38 13 49 19 47 34 C45 47 37 51 30 51 C23 51 15 47 13 34Z" fill="#b3263e"/>
    <path d="M13 34 C17 44 23 48 30 48 C37 48 43 44 47 34 C44 42 38 45 30 45 C22 45 16 42 13 34Z" fill="#8a1c30" opacity=".55"/>
    <path d="M19 30 C21 21 28 19 32 21 C38 21 41 27 39 32 C37 38 29 38 25 34 C22 31 25 26 30 27" stroke="#7c1529" stroke-width="1.7" fill="none" stroke-linecap="round"/>
    <path d="M22 19 C26 15 34 15 38 19" stroke="#d4445e" stroke-width="1.5" fill="none" opacity=".8"/>`,
  lavender: () => `${STEM("M30 130 C30 100 30 70 30 30")}
    <path d="M30 118 C24 104 22 96 22 88" stroke="#6e9a63" stroke-width="2" fill="none"/><path d="M30 112 C36 100 38 92 38 84" stroke="#6e9a63" stroke-width="2" fill="none"/>
    ${Array.from({ length: 9 }, (_, i) => {
      const y = 22 + i * 6.2;
      const c = ["#9b7fc8", "#b9a3d6", "#8b6cbd"][i % 3];
      return `<ellipse cx="${25.5 + (i % 2) * 1.5}" cy="${y}" rx="4.2" ry="3.4" fill="${c}"/><ellipse cx="${34.5 - (i % 2) * 1.5}" cy="${y + 2.5}" rx="4.2" ry="3.4" fill="${c}"/>`;
    }).join("")}
    <ellipse cx="30" cy="16" rx="3.5" ry="4.5" fill="#b9a3d6"/>`,
  sage: () => `${STEM("M30 130 C26 100 36 66 30 22")}
    ${[[30, 112], [29, 96], [31, 80], [31, 64], [30, 48], [30, 34]].map(([x, y], i) => `
      <ellipse cx="${x - 10}" cy="${y}" rx="9" ry="6.5" fill="${i % 2 ? "#a9bba3" : "#8fa68a"}" transform="rotate(-20 ${x - 10} ${y})"/>
      <ellipse cx="${x + 10}" cy="${y - 3}" rx="9" ry="6.5" fill="${i % 2 ? "#8fa68a" : "#a9bba3"}" transform="rotate(20 ${x + 10} ${y - 3})"/>`).join("")}
    <ellipse cx="30" cy="20" rx="6" ry="7.5" fill="#b9c8b2"/>`,
  sunflower: () => `${STEM("M30 130 C27 100 33 74 30 50")}
    <path d="M30 100 C14 88 6 94 4 102 C14 108 24 106 30 100Z" fill="#6e9a63"/>
    <g transform="translate(30 32)">${Array.from({ length: 14 }, (_, i) => `<ellipse cx="0" cy="-14" rx="4.6" ry="10" fill="${i % 2 ? "#f2b632" : "#f6c84c"}" transform="rotate(${(360 / 14) * i})"/>`).join("")}
      <circle r="9.5" fill="#6b4226"/><circle r="6" fill="#55331d"/>
      ${[[-3, -3], [3, -2], [0, 3], [-4, 2], [4, 3]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#c9a35b"/>`).join("")}</g>`,
  tulip: () => `${STEM("M30 130 C30 100 30 70 30 44")}
    <path d="M30 128 C18 108 14 86 18 66 C24 82 28 104 30 128Z" fill="#6e9a63"/><path d="M30 128 C42 112 46 96 44 80 C38 92 33 110 30 128Z" fill="#7fa874"/>
    <path d="M17 26 C17 40 22 48 30 48 C38 48 43 40 43 26 C38 32 35 30 30 20 C25 30 22 32 17 26Z" fill="#ef9fb0"/>
    <path d="M24 46 C20 38 22 28 30 20 C34 30 34 40 30 48Z" fill="#e07a8f"/>
    <path d="M20 30 C22 38 26 44 30 46" stroke="#fff" stroke-width="1.2" fill="none" opacity=".5"/>`,
  daisy: () => `${STEM("M30 130 C31 104 28 78 30 48")}${LEAF(30, 104, 1, "#7fa874")}
    <g transform="translate(30 32)">${Array.from({ length: 13 }, (_, i) => `<ellipse cx="0" cy="-12" rx="3.8" ry="9" fill="#fffdf8" stroke="#e6ddd2" stroke-width=".8" transform="rotate(${(360 / 13) * i})"/>`).join("")}
      <circle r="6.5" fill="#f2c14e"/><circle cx="-1.5" cy="-1.5" r="2" fill="#f7d77e"/></g>`,
  forget: () => `${STEM("M30 130 C30 108 30 92 30 70")}
    <path d="M30 76 C24 64 18 56 14 44 M30 80 C36 66 42 58 46 46 M30 72 C30 60 30 48 30 36" stroke="#5f8a57" stroke-width="2" fill="none"/>
    ${[[14, 40], [22, 30], [30, 32], [38, 26], [46, 42], [26, 46], [36, 50], [18, 54]].map(([x, y], i) => `
      <g transform="translate(${x} ${y}) rotate(${i * 23})">${Array.from({ length: 5 }, (_, k) => `<circle cx="0" cy="-3.4" r="3" fill="${i % 3 ? "#7fa6d9" : "#93b6e6"}" transform="rotate(${k * 72})"/>`).join("")}<circle r="1.6" fill="#f2c14e"/></g>`).join("")}`,
};

const flowerSvg = (kind, label) =>
  `<svg viewBox="0 0 60 132" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>${(FLOWERS[kind] || FLOWERS.rose)()}</svg>`;

// where each picked flower sits in the wrap: [angle, x offset, anchor y]
const SLOTS = [[0, 0, 150], [-17, -8, 156], [17, 8, 155], [-31, -14, 168], [31, 14, 166], [-8, -4, 174], [9, 5, 172]];
const SCALE = 1.05;

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const flowers = c.flowers || [];
  const inner = h("div.scene-inner.bq");
  const hint = h("p.k-sub.bq-hint", { text: c.hint });
  const head = h("header.bq-head", {}, h("span.k-eyebrow", { text: c.eyebrow }), hint);
  const field = h("div.bq-field", { role: "group", "aria-label": c.hint });
  field.append(h("div.bq-hill", { "aria-hidden": "true" }));
  const rows = [flowers.slice(0, 4), flowers.slice(4)];
  rows.forEach((row, r) => {
    const rowEl = h(`div.bq-row.r${r}`);
    row.forEach((f, k) => {
      const i = r * 4 + k;
      const b = h("button.bq-flower", { type: "button", "aria-label": f.name, "data-i": i, html: flowerSvg(f.kind) });
      b.style.setProperty("--tilt", `${[-6, 4, -3, 7, -5, 3, -2][i % 7]}deg`);
      b.style.setProperty("--delay", `${i * 0.25}s`);
      rowEl.append(b);
    });
    field.append(rowEl);
  });

  const wrapSvg = `<svg class="bq-wrapsvg" viewBox="0 0 200 250" aria-hidden="true">
    <path d="M38 132 C24 110 16 90 22 70 C38 74 50 84 58 96 C58 76 64 60 78 50 C88 60 94 74 96 88 C98 70 104 56 118 48 C126 62 128 78 124 94 C134 82 148 72 166 70 C176 90 172 112 162 132 L100 238Z" fill="#f4ddd8"/>
    <path d="M46 132 C40 114 38 98 42 84 C54 90 62 98 68 110 C70 94 76 82 86 74 C96 86 100 100 100 112 C104 98 112 86 124 80 C130 94 130 108 126 120 C136 110 148 102 160 100 C164 112 160 124 154 134 L100 236Z" fill="#ecc9c3" opacity=".75"/>
    <g class="bq-stems"></g>
    <path d="M174 116 C150 134 120 142 86 143 L100 244 Z" fill="#c69f71"/>
    <path d="M26 116 C50 136 84 146 124 140 L101 244 Z" fill="#d8b58a"/>
    <path d="M26 116 C50 136 84 146 124 140" stroke="#ead0aa" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M60 150 L99 236 M92 150 L100 236" stroke="#c29a6c" stroke-width="1" opacity=".55"/>
    <g class="bq-bow" opacity="0">
      <path d="M100 196 C84 178 66 182 70 194 C74 206 92 202 100 196Z" fill="#9d2340"/>
      <path d="M100 196 C116 178 134 182 130 194 C126 206 108 202 100 196Z" fill="#9d2340"/>
      <path d="M97 198 L86 226 L94 223 L96 231 L102 199Z M103 198 L114 226 L106 223 L104 231 L98 199Z" fill="#8c1d35"/>
      <ellipse cx="100" cy="197" rx="7" ry="6" fill="#b02a47"/>
    </g>
  </svg>`;
  const wrap = h("div.bq-wrap", { html: wrapSvg });
  const tag = h("div.bq-tag", { role: "status", "aria-live": "polite" });
  const finale = h("div.bq-finale", {}, h("h2.k-title", { text: c.finale }), h("p.k-sub", { text: c.finaleSub }));
  const him = h("div.bq-him", { "aria-hidden": "true", html: svg(ashish({ arms: { l: [68, 12], r: 8 }, eyes: "happy", mouth: "grin", blush: true }), { pad: 4 }) });
  const lower = h("div.bq-lower", {}, tag, wrap, him);
  inner.append(head, finale, field, lower);
  el.append(inner);

  const stems = wrap.querySelector(".bq-stems");
  const picked = new Set();
  let tagTimer = 0;

  function showTag(f) {
    tag.replaceChildren(h("span.bq-hole", { "aria-hidden": "true" }), h("strong.k-hand", { text: f.name }), h("span.bq-note", { text: f.note }));
    tag.classList.remove("on");
    void tag.offsetWidth;
    tag.classList.add("on");
    clearTimeout(tagTimer);
    tagTimer = setTimeout(() => tag.classList.remove("on"), 6000);
  }

  async function pick(btn) {
    const i = Number(btn.dataset.i);
    if (picked.has(i)) return;
    picked.add(i);
    const f = flowers[i];
    ctx.sfx("pop");
    ctx.haptic(10);
    const slot = SLOTS[(picked.size - 1) % SLOTS.length];
    const from = btn.querySelector("svg").getBoundingClientRect();
    const wr = wrap.querySelector("svg").getBoundingClientRect();
    const k = wr.width / 200;
    // the flower's stem point (30,125 in its 60×132 box) flies to its slot in the wrap
    const m = Math.min(from.width / 60, from.height / 132);
    const ox = from.width / 2;
    const oy = (from.height - 132 * m) / 2 + 125 * m;
    const dx = wr.left + (100 + slot[1]) * k - (from.left + ox);
    const dy = wr.top + slot[2] * k - (from.top + oy);
    const scale = (SCALE * k) / m;
    const fly = h("div.bq-fly", { html: flowerSvg(f.kind), "aria-hidden": "true" });
    Object.assign(fly.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, transformOrigin: `${ox}px ${oy}px` });
    document.body.append(fly);
    btn.classList.add("picked");
    btn.disabled = true;
    showTag(f);
    await fly.animate([
      { transform: `rotate(${btn.style.getPropertyValue("--tilt") || "0deg"})` },
      { transform: `translate(${dx * 0.45}px, ${Math.min(dy * 0.3, 0) - 46}px) rotate(${slot[0] / 2}deg) scale(${(1 + scale) / 2})`, offset: 0.42 },
      { transform: `translate(${dx}px, ${dy}px) rotate(${slot[0]}deg) scale(${scale})` },
    ], { duration: ctx.reduced ? 1 : 820, easing: "cubic-bezier(.45,.05,.25,1)", fill: "forwards" }).finished.catch(() => {});
    if (signal.aborted) return;
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("transform", `translate(${100 + slot[1]} ${slot[2]}) rotate(${slot[0]}) scale(${SCALE}) translate(-30 -125)`);
    g.innerHTML = (FLOWERS[f.kind] || FLOWERS.rose)();
    stems.append(g);
    fly.remove();
    ctx.sfx("paper");
    wrap.animate([{ transform: "scale(1)" }, { transform: "scale(1.035, .985)" }, { transform: "scale(1)" }], { duration: 360, easing: "ease-out" });
    if (picked.size === flowers.length) ctx.later(finish, 2800);
  }
  field.querySelectorAll(".bq-flower").forEach((b) => b.addEventListener("click", () => pick(b), { signal }));

  async function finish() {
    tag.classList.remove("on");
    ctx.sfx("slide");
    wrap.querySelector(".bq-bow").animate([{ opacity: 0, transform: "scale(.2) rotate(-30deg)" }, { opacity: 1, transform: "none" }], { duration: 650, easing: "cubic-bezier(.34,1.56,.64,1)", fill: "forwards" });
    await wait(800);
    inner.classList.add("delivering");
    await wait(550);
    if (signal.aborted) return;
    // FLIP the wrap into his hand while he runs in
    const first = wrap.getBoundingClientRect();
    inner.classList.add("delivered");
    wrap.style.transform = "none";
    const last = wrap.getBoundingClientRect();
    wrap.style.transform = "";
    const sx = first.width / last.width;
    const ox = last.width * 0.5;
    const oy = last.height * 0.82;
    const tx = first.left - last.left - ox * (1 - sx);
    const ty = first.top - last.top - oy * (1 - sx);
    const from = `translate(${tx}px, ${ty}px) scale(${sx}) rotate(0deg)`;
    ctx.sfx("whoosh");
    wrap.animate([
      { transform: from },
      { transform: from, offset: 0.35 },
      { transform: "translate(0, -14px) scale(1) rotate(-24deg)", offset: 0.8 },
      { transform: "translate(0, 0) scale(1) rotate(-19deg)" },
    ], { duration: ctx.reduced ? 1 : 1500, easing: "cubic-bezier(.5,0,.2,1)" });
    await wait(1450);
    if (signal.aborted) return;
    const r = wrap.getBoundingClientRect();
    heartBurst(ctx.stage, r.left + r.width * 0.5, r.top + r.height * 0.25, 7);
    ctx.sfx("success");
    ctx.haptic([12, 40, 12]);
    finale.querySelectorAll("*").forEach((n, i) => n.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 900, delay: 150 + i * 380, easing: "cubic-bezier(.16,1,.3,1)", fill: "both" }));
    ctx.later(() => ctx.done(), 1300);
  }

  return () => {
    clearTimeout(tagTimer);
    document.querySelectorAll(".bq-fly").forEach((n) => n.remove());
  };
}
