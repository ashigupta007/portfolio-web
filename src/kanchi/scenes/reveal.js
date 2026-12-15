/**
 * 03 · The birthday girl. A velvet curtain, a tap, and her — full screen,
 * editorial, slow Ken-Burns settle, type rising over a warm gradient. The
 * one big confetti moment of the whole experience lives here.
 */
import { tap } from "../core/gesture.js";
import { confetti, esc, h, wait } from "../core/ui.js";
import css from "./reveal.css?inline";

export { css };

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const frame = h("div.rv-frame");
  const pic = ctx.photo(c.photo, { sizes: "(min-width: 700px) 60vh, 100vw", eager: true, position: "42% 24%", cls: "rv-photo" });
  const shade = h("div.rv-shade");
  const text = h("div.rv-text", {
    html: `<span class="k-eyebrow">${esc(c.eyebrow)}</span>
      <h1 class="rv-head">${c.headline}</h1>
      <p class="rv-line">${esc(c.line)}</p>
      <p class="rv-cap k-hand">${esc(c.caption)}</p>`,
  });
  const curtain = h("button.rv-curtain", { type: "button", "aria-label": c.tapHint || "Tap to reveal", "data-noegg": "" },
    h("span.cur.l"), h("span.cur.r"),
    h("span.rv-tap", {}, h("span.k-hand", { text: c.tapHint || "tap to reveal" }), h("span.rv-spark", { "aria-hidden": "true", text: "✦" })));
  frame.append(pic, shade, text, curtain);
  el.append(frame);

  let shown = false;
  async function reveal() {
    if (shown) return;
    shown = true;
    ctx.sfx("whoosh");
    ctx.haptic(14);
    curtain.classList.add("open");
    frame.classList.add("on");
    await wait(1200);
    text.querySelectorAll(".k-eyebrow, .rv-head, .rv-line").forEach((n, i) =>
      n.animate([{ opacity: 0, transform: "translateY(18px)", filter: "blur(6px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }],
        { duration: 1400, delay: i * 520, easing: "cubic-bezier(.16,1,.3,1)", fill: "both" }));
    await wait(900);
    ctx.sfx("sparkle");
    confetti(el, { count: 80, duration: 5200 });
    ctx.later(() => text.querySelector(".rv-cap").classList.add("in"), 2600);
    ctx.later(() => { curtain.remove(); ctx.done(); }, 2200);
  }
  tap(curtain, reveal, { signal });
}
