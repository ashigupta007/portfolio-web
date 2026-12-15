/**
 * 07 · Kiss delivery service. A tiny Ashish blows a kiss, it's folded into a
 * paper plane and flown across a little map to the pin marked "You". The
 * tracker narrates; a lipstick stamp lands on arrival and a receipt prints.
 * Every repeat order gets a new round of statuses (round three is bulk).
 */
import { ashish } from "../art/characters.js";
import { esc, h, heartBurst, wait } from "../core/ui.js";
import css from "./kiss.css?inline";

export { css };

const ROUTE = "M70 150 C112 64 168 196 214 128 S 266 58 292 86";
const NS = "http://www.w3.org/2000/svg";

const PLANE = `<g class="ks-planebody">
  <path d="M-15 -9 L16 0 L-15 9 L-8 0Z" fill="#fffaf3" stroke="#c9b9ab" stroke-width=".8" stroke-linejoin="round"/>
  <path d="M-8 0 L16 0 L-11 5Z" fill="#efe4d8"/>
  <path d="M-3 -7 C-6.5 -12 -12 -9 -8.5 -5.5 L-3 -1.2 L2.5 -5.5 C6 -9 .5 -12 -3 -7Z" fill="#c23a58" transform="translate(-1 0) scale(.85)"/>
</g>`;

const LIPS = `<g class="ks-lips">
  <path d="M-30 0 C-22 -13 -10 -17 0 -8 C10 -17 22 -13 30 0 C16 3 -16 3 -30 0Z" fill="#b3263e"/>
  <path d="M-30 0 C-16 4 16 4 30 0 C20 17 -20 17 -30 0Z" fill="#a11f38"/>
  <path d="M-22 -3 C-12 -1 12 -1 22 -3" stroke="#7d1428" stroke-width="1.4" fill="none" opacity=".7"/>
  <path d="M-14 -8 l1 4 M-6 -9 l.5 5 M6 -9 l-.5 5 M14 -8 l-1 4 M-12 6 l1 5 M0 7 v6 M12 6 l-1 5" stroke="#d9566f" stroke-width="1" opacity=".55"/>
</g>`;

function mapSvg(c) {
  const trees = [[34, 52], [52, 40], [150, 36], [248, 168], [270, 186], [126, 182], [318, 150]]
    .map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="9" fill="#b9c9ad"/><circle cx="-4" cy="-3" r="5" fill="#cad8bf"/><rect x="-1" y="7" width="2" height="5" fill="#9c8a73"/></g>`).join("");
  return `<svg class="ks-svg" viewBox="0 0 340 210" role="img" aria-label="A little map: Ashish on one side, a pin marked ${esc(c.pin || "You")} on the other, and the route a paper-plane kiss flies between them">
    <rect width="340" height="210" rx="14" fill="#f8efe3"/>
    <g stroke="#ecdcc8" stroke-width="1">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 40 + 10} 0 V210"/>`).join("")}${Array.from({ length: 5 }, (_, i) => `<path d="M0 ${i * 44 + 16} H340"/>`).join("")}</g>
    <path d="M-10 108 C40 96 70 120 110 100 S 180 60 210 30 S 260 -10 280 -20" stroke="#cfe0e6" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M0 186 C70 176 150 200 240 190 S 320 160 350 170" stroke="#eadcc6" stroke-width="7" fill="none"/>
    ${trees}
    <path class="ks-route" d="${ROUTE}" stroke="#c9a9a1" stroke-width="2.2" fill="none" stroke-dasharray="2 7" stroke-linecap="round"/>
    <path class="ks-trail" d="${ROUTE}" stroke="#d6455d" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <g class="ks-from">${ashish({ x: 24, y: 92, s: 0.34, arms: "wave", eyes: "happy", mouth: "grin" })}</g>
    <text x="45" y="178" class="ks-label" text-anchor="middle">${esc(c.from || "")}</text>
    <g class="ks-pin" transform="translate(296 86)">
      <circle class="ks-ripple" r="10" fill="none" stroke="#d6455d" stroke-width="2" opacity="0"/>
      <ellipse cx="0" cy="2" rx="9" ry="3" fill="#3a2328" opacity=".15"/>
      <g class="ks-pinbody"><path d="M0 0 C-10 -12 -14 -18 -14 -25 A14 14 0 0 1 14 -25 C14 -18 10 -12 0 0Z" fill="#b3263e"/>
      <path d="M0 -19 C-8 -24 -5 -31 0 -27.5 C5 -31 8 -24 0 -19Z" fill="#fff4ef"/></g>
    </g>
    <text x="296" y="106" class="ks-label" text-anchor="middle">${esc(c.pin || "")}</text>
    <g class="ks-stamp" transform="translate(262 150) rotate(-14)" opacity="0">${LIPS}</g>
    <g class="ks-fleet"></g>
  </svg>`;
}

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const rounds = c.rounds?.length ? c.rounds : [["…", "…", "…", "…"]];
  const map = h("div.ks-map", { html: mapSvg(c) });
  const svgEl = map.querySelector("svg");
  const route = svgEl.querySelector(".ks-route");
  const trail = svgEl.querySelector(".ks-trail");
  const fleet = svgEl.querySelector(".ks-fleet");
  const from = svgEl.querySelector(".ks-from");
  const total = route.getTotalLength();
  trail.style.strokeDasharray = `${total}`;
  trail.style.strokeDashoffset = `${total}`;

  const nodes = Array.from({ length: 4 }, () => h("span.ks-node"));
  const track = h("div.ks-track", { "aria-hidden": "true" }, h("span.ks-line", {}, h("span.ks-linefill")), ...nodes);
  const status = h("p.ks-status", { role: "status", "aria-live": "polite" });
  const tracker = h("div.ks-tracker", {}, track, status);
  const receipt = h("div.ks-receipt", { hidden: true });
  const bottom = h("div.ks-bottom", {}, tracker, receipt);
  const btn = h("button.k-btn.ks-btn", { type: "button", text: c.button });
  el.append(h("div.scene-inner.ks", {},
    h("header.ks-head", {}, h("span.k-eyebrow", { text: c.eyebrow }), h("h2.k-title", { text: c.title })),
    map, bottom, h("div.ks-actions", {}, btn)));

  let orders = ctx.state.get("orders", 0);
  const T = (n) => (ctx.reduced ? Math.min(n, 300) : n);
  let firstDone = false;

  function setStep(i, text) {
    nodes.forEach((n, k) => { n.classList.toggle("on", k <= i); n.classList.toggle("now", k === i); });
    track.querySelector(".ks-linefill").style.transform = `scaleX(${Math.max(0, i) / 3})`;
    status.classList.remove("in");
    void status.offsetWidth;
    status.textContent = text;
    status.classList.add("in");
  }

  function setFrom(o) {
    from.innerHTML = ashish({ x: 24, y: 92, s: 0.34, ...o });
  }

  function plane(delay, scale = 1) {
    const g = document.createElementNS(NS, "g");
    g.innerHTML = PLANE;
    g.setAttribute("opacity", "0");
    fleet.append(g);
    return { g, delay, scale };
  }

  function fly(planes, dur, onProgress) {
    return new Promise((res) => {
      const t0 = performance.now();
      const stop = ctx.loop((t) => {
        let lead = 0;
        let doneAll = true;
        for (const p of planes) {
          const k = Math.max(0, Math.min(1, (t - t0 - p.delay) / dur));
          if (k < 1) doneAll = false;
          const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
          const L = e * total;
          const a = route.getPointAtLength(L);
          const b = route.getPointAtLength(Math.min(total, L + 1));
          const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
          const bob = Math.sin(k * Math.PI * 3) * 3;
          p.g.setAttribute("transform", `translate(${a.x} ${a.y + bob}) rotate(${ang}) scale(${p.scale * (k > 0.92 ? 1 - (k - 0.92) * 8 : 1)})`);
          p.g.setAttribute("opacity", k > 0 && k < 1 ? "1" : "0");
          lead = Math.max(lead, e);
        }
        trail.style.strokeDashoffset = String(total * (1 - lead));
        onProgress?.(lead);
        if (doneAll) { stop(); res(); }
      });
      signal.addEventListener("abort", () => { stop(); res(); }, { once: true });
    });
  }

  async function order() {
    btn.disabled = true;
    const r = orders % rounds.length;
    const steps = rounds[r];
    orders += 1;
    ctx.state.set("orders", orders);
    receipt.classList.remove("in");
    await wait(receipt.hidden ? 0 : 250);
    receipt.hidden = true;
    tracker.hidden = false;
    svgEl.querySelector(".ks-stamp").setAttribute("opacity", "0");
    trail.style.strokeDashoffset = `${total}`;

    // 1 · preparing: he blows the kiss
    setStep(0, steps[0]);
    ctx.sfx("tap");
    setFrom({ arms: "kiss", eyes: "closed", mouth: "kiss", blush: true });
    await wait(T(1100));
    if (signal.aborted) return;
    ctx.sfx("kiss");
    setFrom({ arms: "wave", eyes: "happy", mouth: "grin" });

    // 2 · on its way (round three ships in bulk)
    setStep(1, steps[1]);
    ctx.sfx("whoosh");
    const planes = r === 2 ? [plane(0), plane(260, 0.8), plane(520, 0.9)] : [plane(0)];
    let extras = false;
    let stopExtras = null;
    const dur = T(r === 1 ? 1900 : 2700);
    await fly(planes, dur, (k) => {
      if (!extras && k > 0.45) {
        extras = true;
        setStep(2, steps[2]);
        ctx.sfx("sparkle");
        if (r !== 2) {
          // the extras catch up with the plane
          const p2 = plane(0, 0.62);
          const p3 = plane(0, 0.5);
          const t0 = performance.now();
          const off = (k2, back) => Math.max(0, k2 - back);
          stopExtras = ctx.loop((t) => {
            const lead = Number(trail.style.strokeDashoffset);
            const e = 1 - lead / total;
            [[p2, 0.07], [p3, 0.13]].forEach(([p, back]) => {
              const L = off(e, back) * total;
              const a = route.getPointAtLength(L);
              const s = Math.min(1, (t - t0) / 300) * p.scale;
              p.g.setAttribute("transform", `translate(${a.x} ${a.y - 6}) scale(${s})`);
              p.g.setAttribute("opacity", e < 0.985 ? "1" : "0");
            });
          });
        }
      }
    });
    stopExtras?.();
    if (signal.aborted) return;
    fleet.replaceChildren();

    // 3 · delivered: the pin bounces, the stamp lands, the receipt prints
    setStep(3, steps[3]);
    const pin = svgEl.querySelector(".ks-pinbody");
    pin.animate([{ transform: "translateY(0)" }, { transform: "translateY(-7px)" }, { transform: "translateY(0)" }, { transform: "translateY(-3px)" }, { transform: "translateY(0)" }], { duration: 650, easing: "ease-out" });
    svgEl.querySelector(".ks-ripple").animate([{ opacity: 0.9, transform: "scale(.6)" }, { opacity: 0, transform: "scale(3.2)" }], { duration: 900, easing: "ease-out" });
    const stamp = svgEl.querySelector(".ks-stamp");
    stamp.setAttribute("opacity", "1");
    stamp.querySelector(".ks-lips").animate([
      { transform: "scale(2.4)", opacity: 0 },
      { transform: "scale(.92)", opacity: 1, offset: 0.7 },
      { transform: "scale(1)", opacity: 1 },
    ], { duration: T(420), easing: "cubic-bezier(.5,0,.75,0)", fill: "both" });
    ctx.sfx("kiss");
    ctx.haptic([10, 30, 18]);
    const mr = svgEl.getBoundingClientRect();
    heartBurst(ctx.stage, mr.left + mr.width * 0.86, mr.top + mr.height * 0.38, 6);
    await wait(T(1300));
    if (signal.aborted) return;
    printReceipt(r);
    btn.textContent = c.again;
    btn.disabled = false;
    if (!firstDone) {
      firstDone = true;
      ctx.done({ label: "Kiss received" });
    }
  }

  function printReceipt(r) {
    const now = new Date();
    const time = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const lines = String(c.receipt || "").split(" · ").filter(Boolean);
    receipt.replaceChildren(
      h("div.ks-rhead", {}, h("strong", { text: c.receiptTitle || "" }), h("span", { text: `#${String(orders).padStart(4, "0")} · ${time}` })),
      h("p.ks-ritem", { text: (c.items || [])[r] || "" }),
      h("ul", {}, ...lines.map((l) => h("li", { text: l }))),
    );
    tracker.hidden = true;
    receipt.hidden = false;
    void receipt.offsetWidth;
    receipt.classList.add("in");
    ctx.sfx("paper");
  }

  btn.addEventListener("click", () => order(), { signal });
}
