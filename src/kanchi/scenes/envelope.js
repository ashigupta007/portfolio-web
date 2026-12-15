/**
 * 02 · The birthday envelope. Break the wax seal → the flap swings open →
 * a card slides out and comes forward → turn it over for the softer half.
 */
import { tap } from "../core/gesture.js";
import { esc, h, wait } from "../core/ui.js";
import css from "./envelope.css?inline";

export { css };

const seal = (cls, id) => `<svg class="${cls}" viewBox="0 0 120 120" aria-hidden="true">
  <defs><radialGradient id="wax-${id}" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#c2384f"/><stop offset=".55" stop-color="#8f1d34"/><stop offset="1" stop-color="#5c0f21"/></radialGradient></defs>
  <path d="M60 6 C72 4 78 14 88 14 C100 16 104 28 110 36 C118 46 112 56 114 66 C116 80 104 86 100 96 C94 108 80 106 70 112 C58 118 50 108 40 108 C26 108 22 96 14 88 C4 78 12 66 8 56 C4 42 16 36 20 26 C26 12 40 16 48 10 C52 7 56 6 60 6Z" fill="url(#wax-${id})"/>
  <circle cx="60" cy="60" r="34" fill="none" stroke="#5c0f21" stroke-width="2.5" opacity=".55"/>
  <circle cx="60" cy="60" r="29" fill="none" stroke="#e7a3ae" stroke-width="1" opacity=".35"/>
  <text x="60" y="74" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-style="italic" font-size="40" fill="#5c0f21" opacity=".85">K</text>
  <text x="61" y="73" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-style="italic" font-size="40" fill="#e98c9b" opacity=".35">K</text>
  <path d="M36 32 C44 24 56 22 64 24" stroke="#fff" stroke-width="3" fill="none" opacity=".22" stroke-linecap="round"/>
</svg>`;

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const inner = h("div.scene-inner.envl");
  inner.innerHTML = `
    <div class="envl-head rise"><span class="k-eyebrow">${esc(c.eyebrow)}</span></div>
    <div class="env" aria-label="A sealed envelope">
      <div class="env-back"></div>
      <div class="env-card" aria-live="polite">
        <div class="env-card-in">
          <div class="face front paper">
            <span class="corner">♡</span>
            <p class="msg">${esc(c.front)}</p>
            <span class="turn k-hand">${esc(c.flipHint)} ↻</span>
          </div>
          <div class="face back paper lined">
            <p class="k-hand msg2">${esc(c.back)}</p>
            <p class="k-hand sign">${esc(c.sign)}</p>
          </div>
        </div>
      </div>
      <div class="env-pocket"></div>
      <div class="env-flap"><div class="flap-face"></div></div>
      <div class="env-stamp" aria-hidden="true">
        <div class="stamp"><svg viewBox="0 0 40 46"><rect x="3" y="3" width="34" height="40" fill="#f6e3c8"/><path d="M20 32 C9 25 12 14 20 19 C28 14 31 25 20 32Z" fill="#b3263e"/><text x="20" y="41" text-anchor="middle" font-size="5" font-family="ui-sans-serif" fill="#6e1e2f">29</text></svg></div>
        <svg class="postmark" viewBox="0 0 90 50"><circle cx="25" cy="25" r="21" fill="none" stroke="#6e1e2f" stroke-width="1.4"/><text x="25" y="22" text-anchor="middle" font-size="7.5" font-family="ui-sans-serif" fill="#6e1e2f" letter-spacing=".5">29 · XII</text><text x="25" y="32" text-anchor="middle" font-size="7.5" font-family="ui-sans-serif" fill="#6e1e2f">2026</text><path d="M48 15 q8 -5 16 0 t16 0 M48 25 q8 -5 16 0 t16 0 M48 35 q8 -5 16 0 t16 0" stroke="#6e1e2f" stroke-width="1.2" fill="none"/></svg>
      </div>
      <div class="env-address k-hand">for Kanchi</div>
      <button type="button" class="env-seal" aria-label="${esc(c.hint)}" data-noegg>
        ${seal("half l", "l")}${seal("half r", "r")}
      </button>
    </div>
    <p class="envl-hint k-hand">${esc(c.hint)}</p>`;
  el.append(inner);

  const env = inner.querySelector(".env");
  const sealBtn = inner.querySelector(".env-seal");
  const card = inner.querySelector(".env-card");
  const cardIn = inner.querySelector(".env-card-in");
  const hint = inner.querySelector(".envl-hint");
  const ease = "cubic-bezier(.16,1,.3,1)";

  await wait(100);
  inner.querySelector(".envl-head").classList.add("in");

  let opened = false;
  tap(sealBtn, async () => {
    if (opened) return;
    opened = true;
    hint.classList.add("gone");
    sealBtn.animate([{ transform: "translate(-50%,-50%) rotate(0)" }, { transform: "translate(-50%,-50%) rotate(-6deg)" }, { transform: "translate(-50%,-50%) rotate(5deg)" }, { transform: "translate(-50%,-50%) rotate(0)" }], { duration: 320 });
    await wait(300);
    ctx.sfx("crack");
    ctx.haptic([18, 30, 10]);
    sealBtn.classList.add("broken");
    sealBtn.querySelector(".l").animate([{ transform: "none" }, { transform: "translate(-34px, 160px) rotate(-70deg)", opacity: 0 }], { duration: 1000, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" });
    sealBtn.querySelector(".r").animate([{ transform: "none" }, { transform: "translate(30px, 170px) rotate(60deg)", opacity: 0 }], { duration: 1050, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" });
    await wait(350);
    ctx.sfx("paper");
    env.classList.add("open");
    await wait(800);
    ctx.sfx("slide");
    env.classList.add("lift");
    await wait(1000);

    // bring the card forward, centred in the scene
    const r = card.getBoundingClientRect();
    const host = inner.getBoundingClientRect();
    const scale = Math.min(1.14, (host.width * 0.96) / r.width);
    const dx = host.left + host.width / 2 - (r.left + r.width / 2);
    const dy = host.top + host.height * 0.48 - (r.top + r.height / 2);
    env.classList.add("out");
    card.animate([{ transform: getComputedStyle(card).transform }, { transform: `translate(${dx}px, ${dy}px) scale(${scale})` }], { duration: 1000, easing: ease, fill: "forwards" });
    await wait(900);
    card.classList.add("ready");
    ctx.later(() => card.querySelector(".turn").classList.add("in"), 900);
  }, { signal });

  let flipped = false;
  tap(card, () => {
    if (!card.classList.contains("ready")) return;
    flipped = !flipped;
    ctx.sfx("pageturn");
    cardIn.classList.toggle("flipped", flipped);
    if (flipped) ctx.later(() => ctx.done(), 900);
  }, { signal });
  card.setAttribute("aria-label", c.flipHint);
}
