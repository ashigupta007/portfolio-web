/**
 * 14 · The love wheel. A heavy, gold-rimmed wheel she can flick with a finger
 * (or spin with the button). Brass pegs clack against a little leather
 * flapper as it slows; every slice is a win. After a few spins the wheel
 * owns up: there was always more than one prize — here are all of them.
 */
import { h, heartBurst } from "../core/ui.js";
import css from "./wheel.css?inline";

export { css };

const NS = "http://www.w3.org/2000/svg";
const R = 136;                       // slice radius (viewBox units)
const INK = { "#b3263e": "#fff4ea", "#f4d6d6": "#8a1d33", "#c9a35b": "#3f2410", "#fffaf2": "#8a1d33" };

const rad = (d) => (d * Math.PI) / 180;
const pt = (r, deg) => [r * Math.cos(rad(deg)), r * Math.sin(rad(deg))];
const mod = (a, n) => ((a % n) + n) % n;

/** rAF loop that can stop itself from inside (return false) and dies with the scene. */
function frames(signal, fn) {
  let id = 0, alive = true, last = performance.now();
  const step = (t) => {
    if (!alive || signal.aborted) return;
    const dt = Math.min(64, t - last);
    last = t;
    if (fn(t, dt) === false) { alive = false; return; }
    id = requestAnimationFrame(step);
  };
  id = requestAnimationFrame(step);
  const stop = () => { alive = false; cancelAnimationFrame(id); };
  signal.addEventListener("abort", stop, { once: true });
  return stop;
}

function wheelSvg(slices) {
  const n = slices.length, step = 360 / n;
  const wedges = slices.map((s, i) => {
    const a0 = i * step - 90 - step / 2, a1 = a0 + step;
    const [x0, y0] = pt(R, a0), [x1, y1] = pt(R, a1);
    const mid = i * step - 90;
    const ink = INK[s.color] || "#3b2a26";
    return `<path d="M0 0 L${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z" fill="${s.color}"/>
      <text class="wl-label" transform="rotate(${mid}) translate(${R - 14} 0)" text-anchor="end" dominant-baseline="central" fill="${ink}">${s.label}</text>`;
  }).join("");
  const dividers = slices.map((_, i) => {
    const [x, y] = pt(R, i * step - 90 - step / 2);
    return `<line x1="0" y1="0" x2="${x.toFixed(2)}" y2="${y.toFixed(2)}"/>`;
  }).join("");
  const studs = Array.from({ length: n * 2 }, (_, i) => {
    const [x, y] = pt(144, i * (step / 2) - 90 - step / 2);
    return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${i % 2 ? 3 : 4.4}"/>`;
  }).join("");
  return `<svg class="wl-svg" viewBox="-160 -176 320 336" aria-hidden="true">
    <defs>
      <linearGradient id="wlGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1d796"/><stop offset=".45" stop-color="#c9a35b"/><stop offset=".75" stop-color="#e8c983"/><stop offset="1" stop-color="#9b7535"/></linearGradient>
      <radialGradient id="wlSheen" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <radialGradient id="wlHub" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#d0465d"/><stop offset="1" stop-color="#7c1427"/></radialGradient>
    </defs>
    <ellipse cx="0" cy="158" rx="118" ry="7" fill="#7a2a37" opacity=".14"/>
    <g class="wl-rot">
      <circle r="152" fill="url(#wlGold)"/>
      <circle r="139" fill="#6e1a2a"/>
      ${wedges}
      <g stroke="#d9b56a" stroke-width="1.6" opacity=".9">${dividers}</g>
      <circle r="${R}" fill="none" stroke="rgba(110,26,42,.35)" stroke-width="1"/>
      <g fill="#fff7e4" stroke="#9b7535" stroke-width="1">${studs}</g>
      <circle r="34" fill="url(#wlGold)"/>
      <circle r="26" fill="url(#wlHub)"/>
      <path d="M0 8 C-12 0 -9 -11 0 -5 C9 -11 12 0 0 8Z" fill="#ffe6e6" opacity=".92"/>
    </g>
    <circle r="152" fill="url(#wlSheen)" pointer-events="none"/>
    <g class="wl-flap">
      <path d="M0 -150 C-11 -150 -14 -160 -12 -167 C-9 -175 9 -175 12 -167 C14 -160 11 -150 0 -150 Z M0 -150 L-7 -158 L0 -128 L7 -158 Z" fill="#8a1d33"/>
      <path d="M-9 -158 C-6 -136 6 -136 9 -158 Z" fill="#8a1d33"/>
      <circle cx="0" cy="-164" r="4.2" fill="url(#wlGold)" stroke="#6e1a2a" stroke-width="1"/>
    </g>
  </svg>`;
}

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const slices = c.slices || [];
  const n = slices.length;
  const step = 360 / n;

  const inner = h("div.scene-inner.wl");
  const head = h("header.wl-head", {}, h("span.k-eyebrow", { text: c.eyebrow }), h("p.k-sub", { text: c.intro }));
  const disc = h("div.wl-disc", { html: wheelSvg(slices) });
  const card = h("div.wl-card", { role: "status", "aria-live": "polite" });
  const stage = h("div.wl-stage", {}, disc, card);
  const spinBtn = h("button.k-btn.wl-spin", { type: "button", text: c.spin });
  inner.append(head, stage, spinBtn);
  el.append(inner);

  const rot = disc.querySelector(".wl-rot");
  const flap = disc.querySelector(".wl-flap");
  const svg = disc.querySelector("svg");

  let theta = 0;          // degrees, clockwise
  let spinning = false;
  let spins = 0;
  let flapA = 0;
  let lastPeg = Math.floor(theta / (step / 2));
  let lastTick = 0;
  const won = new Set();

  const render = () => {
    rot.setAttribute("transform", `rotate(${theta.toFixed(2)})`);
    flap.setAttribute("transform", `rotate(${flapA.toFixed(2)} 0 -164)`);
  };
  render();

  // pegs clack against the flapper
  function pegs(speed) {
    const p = Math.floor((theta + step / 4) / (step / 2));
    if (p !== lastPeg) {
      const dirn = Math.sign(p - lastPeg) || 1;
      lastPeg = p;
      flapA = -dirn * Math.min(26, 8 + speed * 22);
      const now = performance.now();
      if (now - lastTick > 55) { ctx.sfx("tick"); lastTick = now; if (speed < 0.25) ctx.haptic(4); }
    }
  }

  // the flapper always springs home
  ctx.loop((_t, dt) => {
    if (Math.abs(flapA) > 0.05) { flapA *= Math.pow(0.82, dt / 16); render(); }
  });

  const indexAt = (th) => Math.round(mod(-th, 360) / step) % n;

  function hideCard() {
    if (!card.classList.contains("on")) return;
    card.classList.remove("on");
    disc.classList.remove("dim");
  }

  function showResult(i) {
    const s = slices[i];
    won.add(i);
    card.replaceChildren(
      h("span.k-eyebrow", { text: c.result }),
      h("p.wl-prize", { text: s.label }),
      h("p.wl-text", { text: s.text }));
    card.style.setProperty("--tone", s.color);
    card.classList.remove("twist");
    card.classList.add("on");
    disc.classList.add("dim");
    ctx.sfx("chime");
    ctx.haptic([10, 40, 10]);
    const r = disc.getBoundingClientRect();
    const hr = el.getBoundingClientRect();
    if (!ctx.reduced) heartBurst(el, r.left - hr.left + r.width / 2, r.top - hr.top + r.width * 0.08, 5);
  }

  function showTwist() {
    card.replaceChildren(
      h("span.k-eyebrow", { text: c.twistTitle }),
      h("p.wl-text.wl-twist", { text: c.twist }),
      h("button.k-btn.small.wl-all", { type: "button", text: c.showAll, on: { click: showAll } }));
    card.classList.add("on", "twist");
    disc.classList.add("dim");
    ctx.sfx("sparkle");
    ctx.done();
  }

  function showAll() {
    const list = h("ul.wl-list", {}, ...slices.map((s, i) => h("li", { style: `--tone:${s.color};--r:${[-1.5, 1, -0.5, 1.5][i % 4]}deg` },
      h("span.wl-chip", { text: s.label }), h("span.wl-li", { text: s.text }))));
    const back = h("button.k-btn.small", { type: "button", text: c.allClose || c.spinAgain });
    const sheet = h("div.wl-sheet", { role: "dialog", "aria-modal": "true", "aria-label": c.showAll },
      h("div.wl-sheet-in", {}, h("h2.wl-sheet-h.k-hand", { text: c.allTitle || c.twistTitle }), list, h("div.wl-sheet-foot", {}, back)));
    el.append(sheet);
    slices.forEach((_, i) => won.add(i));
    ctx.sfx("pageturn");
    if (!ctx.reduced) sheet.animate([{ opacity: 0, translate: "0 24px" }, { opacity: 1, translate: "0 0" }], { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" });
    back.addEventListener("click", async () => {
      if (!ctx.reduced) await sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: "forwards" }).finished.catch(() => {});
      sheet.remove();
      hideCard();
      spinBtn.focus({ preventScroll: true });
    }, { signal });
    back.focus({ preventScroll: true });
  }

  /**
   * Spin with an initial angular velocity w0 (deg/ms, sign = direction).
   * The distance is nudged so it lands mid-slice, preferring a prize she
   * hasn't won yet, and eased so it starts at exactly the flick's speed.
   */
  function spin(w0) {
    if (spinning) return;
    spinning = true;
    spinBtn.disabled = true;
    hideCard();
    const dirn = Math.sign(w0) || 1;
    const speed = Math.min(2.2, Math.max(0.55, Math.abs(w0)));
    let D = Math.min(2160, Math.max(900, speed * 1150));
    // choose where to stop
    const fresh = slices.map((_, i) => i).filter((i) => !won.has(i));
    const pool = fresh.length ? fresh : slices.map((_, i) => i);
    const land = (th) => indexAt(th);
    let best = null;
    for (let k = -3; k <= 10; k++) {
      // candidate: the centre of each slice passing the pointer near the natural stop
      const natural = theta + dirn * D;
      const base = Math.round(natural / step) * step + dirn * k * step;
      const i = land(base);
      if (!pool.includes(i)) continue;
      const dist = Math.abs(base - theta);
      if (dist < 720) continue;
      if (!best || Math.abs(dist - D) < Math.abs(best.dist - D)) best = { base, dist };
    }
    const jitter = (Math.random() - 0.5) * step * 0.5;
    const target = (best ? best.base : theta + dirn * D) + jitter;
    D = Math.abs(target - theta);
    const T = ctx.reduced ? 500 : Math.min(4600, Math.max(2600, (3 * D) / speed));
    const from = theta;
    const t0 = performance.now();
    ctx.sfx("whoosh");
    frames(signal, (t) => {
      const u = Math.min(1, (t - t0) / T);
      const e = 1 - Math.pow(1 - u, 3);
      const prev = theta;
      theta = from + (target - from) * e;
      const v = Math.abs(theta - prev) / 16;
      if (!ctx.reduced) pegs(v);
      render();
      if (u >= 1) {
        spinning = false;
        spins++;
        const i = indexAt(theta);
        showResult(i);
        spinBtn.textContent = c.spinAgain;
        if (spins === 1) ctx.done({ quiet: true });
        if (spins === (c.twistAfter || 3)) {
          spinBtn.disabled = true;
          ctx.later(() => { showTwist(); spinBtn.disabled = false; }, ctx.reduced ? 300 : 2600);
        } else {
          spinBtn.disabled = false;
        }
        return false;
      }
    });
  }

  spinBtn.addEventListener("click", () => spin(1 + Math.random() * 0.5), { signal });

  /* -------------------------------------------- flick it with a finger */
  let drag = null;
  const angleOf = (e) => {
    const r = svg.getBoundingClientRect();
    // centre of the wheel in screen space (viewBox centre is 0,0 at y-offset 176 of 336)
    const cx = r.left + r.width / 2;
    const cy = r.top + (r.height * 176) / 336;
    return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
  };
  disc.addEventListener("pointerdown", (e) => {
    if (spinning || e.button > 0) return;
    hideCard();
    drag = { a: angleOf(e), samples: [[performance.now(), theta]], id: e.pointerId };
    disc.setPointerCapture(e.pointerId);
    disc.classList.add("grab");
  }, { signal });
  disc.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const a = angleOf(e);
    let d = a - drag.a;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    drag.a = a;
    theta += d;
    pegs(Math.abs(d) / 16);
    render();
    const now = performance.now();
    drag.samples.push([now, theta]);
    while (drag.samples.length > 2 && now - drag.samples[0][0] > 90) drag.samples.shift();
  }, { signal });
  const release = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const s = drag.samples;
    drag = null;
    disc.classList.remove("grab");
    const [t0, a0] = s[0], [t1, a1] = s[s.length - 1];
    const w = t1 > t0 ? (a1 - a0) / (t1 - t0) : 0;
    if (Math.abs(w) > 0.18) spin(w);
    else if (performance.now() - t1 > 200 || Math.abs(a1 - a0) < 2) {
      // a tap on the wheel just nudges it — the button does the real spinning
      if (Math.abs(a1 - a0) < 2 && !spinning) spin(0.9 + Math.random() * 0.4);
    }
  };
  disc.addEventListener("pointerup", release, { signal });
  disc.addEventListener("pointercancel", (e) => { if (drag && e.pointerId === drag.id) { drag = null; disc.classList.remove("grab"); } }, { signal });

  if (!ctx.reduced) {
    disc.animate([{ opacity: 0, rotate: "-30deg", scale: ".92" }, { opacity: 1, rotate: "0deg", scale: "1" }], { duration: 1100, easing: "cubic-bezier(.16,1,.3,1)" });
  }
}
