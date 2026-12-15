/**
 * 11 · The instant camera. Press the shutter: a flash, the motor whirrs, a
 * print inches out of the slot. Pull it free and it develops in your hand —
 * tap it to shake it along — then a handwritten line appears in the margin.
 * Every print joins a little collection. Five frames, then the film runs out.
 */
import { tap } from "../core/gesture.js";
import { h, wait } from "../core/ui.js";
import css from "./camera.css?inline";

export { css };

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

// viewBox 300 × 230. The slot (y≈206) is where prints come out.
const VB_W = 300, VB_H = 230, SLOT_Y = 206, BODY_TOP = 40;

const CAMERA = `<svg class="cam-svg" viewBox="0 0 ${VB_W} ${VB_H}" aria-hidden="true">
  <defs>
    <linearGradient id="camBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdf8ee"/><stop offset=".6" stop-color="#f3e9d8"/><stop offset="1" stop-color="#e4d5bc"/></linearGradient>
    <radialGradient id="camGlass" cx=".38" cy=".34" r=".72"><stop offset="0" stop-color="#5d5873"/><stop offset=".45" stop-color="#26223a"/><stop offset="1" stop-color="#0d0b13"/></radialGradient>
    <linearGradient id="camFlash" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fffdf4"/><stop offset="1" stop-color="#ece2c9"/></linearGradient>
  </defs>
  <path d="M46 42 L63 17 Q65 14 69 14 H149 Q153 14 155 17 L171 42 Z" fill="#ece1cd"/>
  <rect x="10" y="40" width="280" height="176" rx="28" fill="url(#camBody)"/>
  <rect x="11" y="41" width="278" height="174" rx="27" fill="none" stroke="#d8c8ac" stroke-width="2"/>
  <path d="M10 102 H290 V113 H10Z" fill="#c98b8f"/>
  <path d="M10 113 H290 V119 H10Z" fill="#8fa68a"/>
  <g>
    <rect x="28" y="56" width="66" height="32" rx="7" fill="#2f2a2d"/>
    <rect x="32" y="60" width="58" height="24" rx="4" fill="url(#camFlash)"/>
    <path d="M39 60 V84 M47 60 V84 M55 60 V84 M63 60 V84 M71 60 V84 M79 60 V84 M87 60 V84" stroke="#ddd0b4" stroke-width="1"/>
    <rect class="cam-glow" x="32" y="60" width="58" height="24" rx="4" fill="#fff" opacity="0"/>
  </g>
  <rect x="218" y="56" width="44" height="30" rx="7" fill="#2f2a2d"/>
  <rect x="223" y="61" width="34" height="20" rx="4" fill="#3d3b4d"/>
  <path d="M227 65 L237 65 L229 73Z" fill="#fff" opacity=".22"/>
  <circle cx="150" cy="136" r="66" fill="#efe5d3" stroke="#d6c6ab" stroke-width="3"/>
  <circle cx="150" cy="136" r="55" fill="#f8f1e4" stroke="#e1d3bb" stroke-width="1.5"/>
  <circle cx="150" cy="136" r="46" fill="#2b2629"/>
  <circle cx="150" cy="136" r="35" fill="url(#camGlass)"/>
  <circle class="cam-iris" cx="150" cy="136" r="16" fill="#08070b"/>
  <ellipse cx="136" cy="121" rx="10" ry="5.5" fill="#fff" opacity=".3" transform="rotate(-32 136 121)"/>
  <circle cx="166" cy="152" r="3" fill="#fff" opacity=".16"/>
  <g class="cam-btn"><rect x="228" y="26" width="38" height="17" rx="7" fill="#b3263e"/><rect x="232" y="27" width="30" height="5" rx="2.5" fill="#fff" opacity=".22"/></g>
  <text x="150" y="194" text-anchor="middle" class="cam-brand">K · instant</text>
  <rect x="44" y="${SLOT_Y - 4}" width="212" height="8" rx="4" fill="#3a2f2f"/>
</svg>`;

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const shots = c.shots || [];
  shots.slice(0, 2).forEach((s) => ctx.preloadPhoto(s.photo, 640));

  const inner = h("div.scene-inner.cam");
  const head = h("header.cam-head", {}, h("span.k-eyebrow", { text: c.eyebrow }), h("p.k-sub", { text: c.intro }));
  const rig = h("div.cam-rig");
  const body = h("div.cam-body", { html: CAMERA });
  const topBtn = h("button.cam-top", { type: "button", "aria-label": c.shutter });
  rig.append(body, topBtn);
  const hint = h("p.cam-hint.k-hand", { "aria-live": "polite" });
  const shutter = h("button.k-btn.cam-shutter", { type: "button" }, h("span.dot", { "aria-hidden": "true" }), h("span.lbl", { text: c.shutter }));
  const shelf = h("div.cam-shelf", { role: "list", "aria-label": c.collection });
  inner.append(head, rig, hint, shutter, shelf);
  const flash = h("div.cam-flash", { "aria-hidden": "true" });
  el.append(inner, flash);

  let n = 0;          // frames used
  let busy = false;
  let held = null;    // { print, idx }
  const thumbs = [];

  const geom = () => {
    const cw = rig.clientWidth;
    const k = cw / VB_W;
    return { cw, rh: rig.clientHeight, slot: SLOT_Y * k, bodyTop: BODY_TOP * k };
  };

  function makePrint(shot) {
    const img = ctx.photo(shot.photo, { sizes: "(max-width: 600px) 60vw, 240px", position: shot.position || "50% 30%" });
    return h("figure.cam-print", { "aria-label": c.shake },
      h("div.ph", {}, img, h("div.chem", { "aria-hidden": "true" })),
      h("figcaption.k-hand", {}, h("span.ink", { text: shot.note })));
  }

  /** place a print at its "held" spot, centred over the camera */
  function seat(print) {
    rig.append(print);
    print.style.top = `${Math.max(4, (geom().rh - print.offsetHeight) / 2)}px`;
  }

  function develop(print) {
    return new Promise((resolve) => {
      const total = ctx.reduced ? 500 : 4600;
      let p = 0, boost = 0;
      const shake = () => {
        if (print.classList.contains("developed")) return;
        boost = 1000;
        ctx.sfx("slide");
        ctx.haptic(8);
        if (!ctx.reduced) print.animate(
          [{ translate: "0 0", rotate: "0deg" }, { translate: "7px 0", rotate: "4deg" }, { translate: "-7px 0", rotate: "-4deg" }, { translate: "4px 0", rotate: "2deg" }, { translate: "0 0", rotate: "0deg" }],
          { duration: 420, easing: "ease-in-out" },
        );
      };
      tap(print, shake, { signal });
      frames(signal, (_t, dt) => {
        p = Math.min(1, p + (dt * (boost > 0 ? 3.4 : 1)) / total);
        boost = Math.max(0, boost - dt);
        print.style.setProperty("--dev", p.toFixed(3));
        if (p >= 1) { print.classList.add("developed"); resolve(); return false; }
      });
    });
  }

  function addThumb(idx) {
    const shot = shots[idx];
    const t = h("button.cam-thumb", { type: "button", role: "listitem", "aria-label": shot.note },
      h("span.tph", {}, ctx.photo(shot.photo, { sizes: "64px", alt: "", position: shot.position || "50% 30%" })));
    t.style.setProperty("--r", `${[-6, 4, -2, 6, -4][idx % 5]}deg`);
    shelf.append(t);
    thumbs[idx] = t;
    t.addEventListener("click", () => view(idx), { signal });
    return t;
  }

  /** fly the held print down into its spot on the shelf */
  async function putAway() {
    if (!held) return;
    const { print, idx } = held;
    held = null;
    const t = thumbs[idx] || addThumb(idx);
    print.style.transformOrigin = "50% 50%";
    const a = print.getBoundingClientRect();
    const b = t.getBoundingClientRect();
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const k = b.width / a.width;
    body.classList.remove("dim");
    thumbs.forEach((x) => x?.classList.remove("on"));
    if (!ctx.reduced) {
      ctx.sfx("whoosh");
      await print.animate(
        [{ transform: "rotate(-2.5deg)" }, { transform: `translate(${dx}px, ${dy}px) scale(${k}) rotate(7deg)`, opacity: 0.5 }],
        { duration: 600, easing: "cubic-bezier(.55,0,.35,1)", fill: "forwards" },
      ).finished.catch(() => {});
      t.animate([{ translate: "0 -8px" }, { translate: "0 0" }], { duration: 320, easing: "cubic-bezier(.34,1.56,.64,1)" });
    }
    print.remove();
  }

  /** look at an earlier print again */
  async function view(idx) {
    if (busy || held?.idx === idx) return;
    busy = true;
    if (held) await putAway();
    const print = makePrint(shots[idx]);
    print.classList.add("held", "developed", "captioned");
    print.style.setProperty("--dev", "1");
    seat(print);
    body.classList.add("dim");
    thumbs[idx]?.classList.add("on");
    ctx.sfx("paper");
    if (!ctx.reduced) print.animate([{ opacity: 0, translate: "0 14px" }, { opacity: 1, translate: "0 0" }], { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" });
    held = { print, idx };
    tap(print, () => { if (!busy && held?.print === print) putAway(); }, { signal });
    busy = false;
  }

  async function shoot() {
    if (busy || n >= shots.length) return;
    busy = true;
    shutter.disabled = true;
    hint.textContent = "";
    if (held) await putAway();

    const idx = n++;
    const shot = shots[idx];
    if (shots[idx + 1]) ctx.preloadPhoto(shots[idx + 1].photo, 640);

    // click — flash — whirr
    rig.querySelector(".cam-btn")?.animate([{ transform: "none" }, { transform: "translateY(3px)" }, { transform: "none" }], { duration: 180 });
    if (!ctx.reduced) body.animate([{ transform: "none" }, { transform: "translateY(2px) scale(.992)" }, { transform: "none" }], { duration: 240, easing: "ease-out" });
    ctx.sfx("shutter");
    ctx.haptic([12, 30, 8]);
    if (!ctx.reduced) {
      flash.animate([{ opacity: 0 }, { opacity: 0.9, offset: 0.1 }, { opacity: 0 }], { duration: 620, easing: "ease-out" });
      rig.querySelector(".cam-glow")?.animate([{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 0 }], { duration: 800 });
    }
    await wait(ctx.reduced ? 100 : 480);

    const print = makePrint(shot);
    print.classList.add("ejecting");
    seat(print);
    const { slot, bodyTop } = geom();
    const top = parseFloat(print.style.top);
    const H = print.offsetHeight;
    const s = Math.min(0.56, (slot - bodyTop - 6) / H);
    // translateY at which `shown` (0…1) of the print has come out of the slot
    const T = (shown) => slot - (1 - shown) * s * H - top;
    const at = (shown) => `translateY(${T(shown)}px) scale(${s})`;
    const free = `translateY(${T(1) + 3}px) scale(${s})`;

    if (!ctx.reduced) {
      ctx.sfx("slide");
      ctx.sfx("slide", 0.5);
      await print.animate(
        [
          { transform: at(0) },
          { transform: at(0.3), offset: 0.35 },
          { transform: at(0.33), offset: 0.48 },
          { transform: at(0.62), offset: 0.85 },
          { transform: at(0.66) },
        ],
        { duration: 1500, easing: "linear", fill: "forwards" },
      ).finished.catch(() => {});
      await wait(260);
      ctx.sfx("paper");
      await print.animate([{ transform: at(0.66) }, { transform: free }], { duration: 260, easing: "cubic-bezier(.5,0,.75,0)", fill: "forwards" }).finished.catch(() => {});
    }
    // …and hold it up to look at it
    print.classList.remove("ejecting");
    print.classList.add("held");
    body.classList.add("dim");
    print.getAnimations().forEach((a) => a.cancel());
    if (!ctx.reduced) print.animate([{ transform: free }, { transform: "rotate(-2.5deg)" }], { duration: 700, easing: "cubic-bezier(.34,1.3,.64,1)" });
    held = { print, idx };

    hint.textContent = c.developing;
    await develop(print);
    hint.textContent = "";
    print.classList.add("captioned");
    ctx.sfx("chime");
    addThumb(idx).classList.add("on");
    tap(print, () => { if (!busy && held?.print === print) putAway(); }, { signal });
    await wait(ctx.reduced ? 100 : 900);
    busy = false;

    if (n >= shots.length) {
      shutter.hidden = true;
      hint.textContent = c.out;
      hint.classList.add("out");
      ctx.done();
    } else {
      shutter.disabled = false;
      shutter.querySelector(".lbl").textContent = c.again || c.shutter;
      if (n >= 3) ctx.done({ quiet: true });
    }
  }

  shutter.addEventListener("click", shoot, { signal });
  topBtn.addEventListener("click", shoot, { signal });

  if (!ctx.reduced) {
    rig.animate([{ opacity: 0, transform: "translateY(18px) rotate(-2deg)" }, { opacity: 1, transform: "none" }], { duration: 900, easing: "cubic-bezier(.16,1,.3,1)" });
  }
}
