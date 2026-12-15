/**
 * 17 · Our Love Wrapped. A year-in-review told as full-screen story cards:
 * tap the right side (or swipe) to go on, the left side to go back. Every
 * "statistic" is obviously, proudly made up — no fake counts of real things.
 */
import { swipe } from "../core/gesture.js";
import { h, heartBurst } from "../core/ui.js";
import css from "./wrapped.css?inline";

export { css };

const THEMES = {
  intro: { bg: "#4a1422", fg: "#fbeee6", accent: "#f4d6d6", tone: "light" },
  name: { bg: "#b3263e", fg: "#fff3ec", accent: "#ffd9d2", tone: "light" },
  error: { bg: "#bca6da", fg: "#2a1d40", accent: "#6b2e8f", tone: "dark" },
  stamp: { bg: "#8fa68a", fg: "#1f2a1d", accent: "#7a1830", tone: "dark" },
  sub: { bg: "#e7cf9a", fg: "#4a1422", accent: "#b3263e", tone: "dark" },
  chart: { bg: "#f4d6d6", fg: "#4a1422", accent: "#b3263e", tone: "dark" },
  overflow: { bg: "#1d1b3a", fg: "#fff3d6", accent: "#e7cf9a", tone: "light" },
  loop: { bg: "#c98b8f", fg: "#2e1418", accent: "#fff3ec", tone: "dark" },
  finale: { bg: "#2b0c16", fg: "#fbeee6", accent: "#e7cf9a", tone: "light" },
};

function decor(kind) {
  switch (kind) {
    case "intro":
      return `<svg class="wr-rings" viewBox="0 0 400 400" aria-hidden="true">${[180, 140, 100, 60].map((r, i) => `<circle cx="200" cy="200" r="${r}" fill="none" stroke="currentColor" stroke-width="${i % 2 ? 1 : 18}" stroke-dasharray="${i % 2 ? "2 8" : "120 40"}" opacity="${0.25 + i * 0.12}"/>`).join("")}</svg>`;
    case "name":
      return `<div class="wr-hearts" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<i style="--i:${i};left:${4 + ((i * 41) % 88)}%;top:${8 + ((i * 29) % 78)}%;scale:${0.7 + (i % 3) * 0.35}"></i>`).join("")}</div>`;
    case "overflow":
      return `<div class="wr-stars" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;top:${(i * 53) % 100}%;--d:${(i % 5) * 0.6}s"></i>`).join("")}</div>`;
    case "finale":
      return `<svg class="wr-glow" viewBox="0 0 400 400" aria-hidden="true"><defs><radialGradient id="wrg"><stop offset="0" stop-color="#e7cf9a" stop-opacity=".55"/><stop offset="1" stop-color="#e7cf9a" stop-opacity="0"/></radialGradient></defs><circle cx="200" cy="200" r="200" fill="url(#wrg)"/></svg>`;
    default:
      return "";
  }
}

/** h() assigns style via Object.assign, which ignores custom properties. */
function vars(node, map) {
  for (const [k, v] of Object.entries(map)) node.style.setProperty(k, String(v));
  return node;
}

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const cards = c.cards || [];
  const wrap = h("div.wr");
  const segs = h("div.wr-segs", { "aria-hidden": "true" }, ...cards.map(() => h("i", {}, h("b"))));
  const deck = h("div.wr-deck", { "aria-live": "polite" });
  const prevBtn = h("button.wr-hit.prev", { type: "button", "aria-label": c.prev });
  const nextBtn = h("button.wr-hit.next", { type: "button", "aria-label": c.next });
  wrap.append(deck, segs, prevBtn, nextBtn);
  el.append(wrap);

  let cur = -1;
  let busy = false;
  // The shared top bar picks its ink from data-tone; follow each card's background.
  const topBar = document.querySelector(".kv-top");

  function build(card, i) {
    const th = THEMES[card.kind] || THEMES.intro;
    const node = vars(h(`section.wr-card.k-${card.kind}`), { "--bg": th.bg, "--fg": th.fg, "--ac": th.accent });
    node.innerHTML = decor(card.kind);
    const body = h("div.wr-body");
    body.append(h("span.wr-eyebrow", { text: card.eyebrow || "" }));
    const big = h("h2.wr-big", { html: card.big });
    body.append(big);

    if (card.kind === "error") {
      body.append(h("div.wr-meter", {}, h("b"), h("span.wr-pct", { text: "0%" })));
    }
    if (card.kind === "stamp") {
      body.append(h("div.wr-stamp", { text: card.stamp, "aria-hidden": "true" }));
    }
    if (card.kind === "sub") {
      body.append(h("div.wr-switch", { "aria-hidden": "true" }, h("i")));
    }
    if (card.kind === "chart") {
      const widths = [100, 74, 90, 66];
      body.append(h("div.wr-bars", {}, ...(card.bars || []).map((label, k) =>
        vars(h("div.wr-bar", {}, h("span", { text: label })), { "--w": `${widths[k % widths.length]}%`, "--k": k }))));
    }
    if (card.kind === "loop") {
      body.append(h("div.wr-player", { "aria-hidden": "true" },
        h("div.wr-eq", {}, ...Array.from({ length: 5 }, (_, k) => vars(h("i"), { "--k": k }))),
        h("span.wr-repeat", { html: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>` }),
        h("div.wr-track", {}, h("b"))));
    }
    if (card.reveal) body.append(h("div.wr-reveal", { text: card.reveal }));
    body.append(h("p.wr-small", { text: card.small || "" }));
    if (card.kind === "intro") body.append(h("span.wr-tap", { text: c.tapHint }));
    if (card.kind === "finale") {
      const again = h("button.k-btn.small.wr-again", { type: "button", text: c.replay });
      again.addEventListener("click", (e) => { e.stopPropagation(); go(0); }, { signal });
      body.append(again);
    }
    node.append(body);
    return node;
  }

  function play(node, card) {
    const items = node.querySelectorAll(".wr-eyebrow, .wr-big, .wr-small, .wr-tap, .wr-meter, .wr-switch, .wr-bars, .wr-player, .wr-again");
    items.forEach((n, k) => n.animate(
      [{ opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "none" }],
      { duration: ctx.reduced ? 1 : 800, delay: ctx.reduced ? 0 : 140 + k * 160, easing: "cubic-bezier(.16,1,.3,1)", fill: "both" },
    ));
    const later = (fn, ms) => ctx.later(() => { if (node.isConnected) fn(); }, ctx.reduced ? 0 : ms);
    switch (card.kind) {
      case "name":
        later(() => { node.querySelector(".wr-reveal").classList.add("in"); ctx.sfx("chime"); }, 1100);
        break;
      case "error": {
        const pct = node.querySelector(".wr-pct");
        const bar = node.querySelector(".wr-meter b");
        const steps = ["12%", "48%", "97%", "100%", "180%", "999%", "∞%", "ERR"];
        steps.forEach((s, k) => later(() => {
          pct.textContent = s;
          bar.style.width = `${Math.min(100, [12, 48, 97, 100, 100, 100, 100, 100][k])}%`;
          if (k >= 4) node.querySelector(".wr-meter").classList.add("over");
          if (k === steps.length - 1) { node.querySelector(".wr-big").classList.add("glitch"); ctx.sfx("pop"); }
        }, 700 + k * 260));
        break;
      }
      case "stamp":
        later(() => { node.querySelector(".wr-stamp").classList.add("in"); ctx.sfx("thud"); ctx.haptic(18); }, 1000);
        break;
      case "sub":
        later(() => node.querySelector(".wr-switch").classList.add("try"), 1300);
        break;
      case "chart":
        later(() => node.querySelector(".wr-bars").classList.add("in"), 600);
        break;
      case "overflow": {
        const big = node.querySelector(".wr-big");
        const target = 99999999;
        let t0 = 0;
        const stop = ctx.loop((t) => {
          if (!node.isConnected) return stop();
          if (!t0) t0 = t;
          const k = Math.min(1, (t - t0) / 1600);
          const v = Math.floor(target * (1 - (1 - k) ** 3));
          big.textContent = k < 1 ? v.toLocaleString("en-IN") : card.big;
          if (k >= 1) stop();
        });
        if (ctx.reduced) big.textContent = card.big;
        break;
      }
      case "finale": {
        later(() => {
          const r = node.getBoundingClientRect();
          heartBurst(ctx.stage, r.left + r.width / 2, r.top + r.height * 0.45, 9, "#e7cf9a");
          ctx.sfx("sparkle");
        }, 900);
        break;
      }
    }
  }

  function go(i, origin) {
    if (busy || i < 0 || i >= cards.length || i === cur) return;
    busy = true;
    const forward = i > cur;
    const card = cards[i];
    const node = build(card, i);
    const old = deck.lastElementChild;
    deck.append(node);
    const r = wrap.getBoundingClientRect();
    const ox = origin ? origin.x - r.left : forward ? r.width * 0.85 : r.width * 0.15;
    const oy = origin ? origin.y - r.top : r.height * 0.5;
    const anim = ctx.reduced
      ? node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: "both" })
      : node.animate([{ clipPath: `circle(0px at ${ox}px ${oy}px)` }, { clipPath: `circle(${Math.hypot(r.width, r.height) * 1.05}px at ${ox}px ${oy}px)` }], { duration: 720, easing: "cubic-bezier(.65,0,.35,1)", fill: "both" });
    anim.finished.then(() => { old?.remove(); busy = false; }, () => { busy = false; });
    cur = i;
    const th = THEMES[card.kind] || THEMES.intro;
    wrap.style.setProperty("--seg", th.fg);
    if (topBar) topBar.dataset.tone = th.tone;
    [...segs.children].forEach((s, k) => {
      s.classList.toggle("done", k < i);
      s.classList.toggle("now", k === i);
    });
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === cards.length - 1;
    play(node, card);
    ctx.sfx(forward ? "whoosh" : "slide");
    if (i === cards.length - 1) ctx.done();
  }

  prevBtn.addEventListener("click", (e) => go(cur - 1, { x: e.clientX, y: e.clientY }), { signal });
  nextBtn.addEventListener("click", (e) => go(cur + 1, e.clientX ? { x: e.clientX, y: e.clientY } : null), { signal });
  swipe(wrap, (dir) => go(cur + dir), { signal });
  addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") go(cur - 1);
    if (e.key === " " || (e.key === "ArrowRight" && cur < cards.length - 1)) { e.preventDefault(); go(cur + 1); }
  }, { signal });

  go(0);
  // No tone restore on cleanup: main sets the next scene's tone before tearing this one down.
}
