/**
 * 20 · Love coupons. A stapled booklet: lift the cover, and inside is a strip
 * of perforated coupons. Pull one off along its perforation (or press Redeem)
 * and it gets rubber-stamped with the day she used it. Only coupons Ashish has
 * approved reach her; in preview the rest are outlined as pending.
 */
import { drag } from "../core/gesture.js";
import { esc, fmtDate, h } from "../core/ui.js";
import css from "./coupons.css?inline";

export { css };

const ICONS = {
  blanket: '<rect x="6" y="13" width="36" height="24" rx="4" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M6 20.5h36M6 27h10M32 27h10" stroke="currentColor" stroke-width="2" opacity=".45"/><path d="M24 34c-5.5-3.6-6.4-6.6-4.8-8.3 1.4-1.4 3.7-1.1 4.8.7 1.1-1.8 3.4-2.1 4.8-.7 1.6 1.7.7 4.7-4.8 8.3z" fill="currentColor"/>',
  cup: '<path d="M11 18h21v12a8 8 0 0 1-8 8h-5a8 8 0 0 1-8-8z" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M32 21h3a4 4 0 0 1 0 8h-3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M18 13c-2-2 2-4 0-6M25 13c-2-2 2-4 0-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity=".6"/><path d="M7 41h30" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  popcorn: '<path d="M13 20h22l-3 20H16z" fill="#fff" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M19 20l1 20M24 20v20M29 20l-1 20" stroke="currentColor" stroke-width="2" opacity=".4"/><g fill="#fff" stroke="currentColor" stroke-width="1.8"><circle cx="16" cy="17" r="4"/><circle cx="22" cy="13" r="4.5"/><circle cx="28.5" cy="15" r="4"/><circle cx="33" cy="19" r="3.3"/></g>',
  plate: '<circle cx="21" cy="26" r="14" fill="#fff" stroke="currentColor" stroke-width="2"/><circle cx="21" cy="26" r="9.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".35"/><path d="M15.5 25c0-4 4-6.5 7.5-4.5s5.5 1 5.5 4.5-3 6.5-7.5 5.5-5.5-2.5-5.5-5.5z" fill="#fffdf6" stroke="currentColor" stroke-width="1.4"/><circle cx="22" cy="25.5" r="3" fill="#f2b632" stroke="currentColor" stroke-width="1.2"/><path d="M41 12v28M38 12v7a3 3 0 0 0 6 0v-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  car: '<path d="M5 31v-4.5c0-2 1.2-3.2 3.2-3.6L14 21.5l4.5-6.5h11.5l5.5 6.5h4c2 0 3.5 1.5 3.5 3.5V31z" fill="#fff" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M19.5 17.5 16.5 21.5h19l-4.2-4z" fill="currentColor" opacity=".22"/><circle cx="14" cy="31.5" r="4.2" fill="currentColor"/><circle cx="34" cy="31.5" r="4.2" fill="currentColor"/><circle cx="14" cy="31.5" r="1.5" fill="#fff"/><circle cx="34" cy="31.5" r="1.5" fill="#fff"/><path d="M3 40h42" stroke="currentColor" stroke-width="2" stroke-dasharray="5 5" stroke-linecap="round" opacity=".6"/>',
  calendar: '<rect x="8" y="11" width="32" height="29" rx="4" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M8 19h32" stroke="currentColor" stroke-width="2"/><path d="M16 8v6M32 8v6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M24 35.5c-5.5-3.6-6.4-6.6-4.8-8.3 1.4-1.4 3.7-1.1 4.8.7 1.1-1.8 3.4-2.1 4.8-.7 1.6 1.7.7 4.7-4.8 8.3z" fill="currentColor"/>',
  heart: '<path d="M24 41C10 32 8 24 11 19c3-5 10-5 13 1 3-6 10-6 13-1 3 5 1 13-13 22z" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M24 34c-6-4-7-7.5-5.6-9.4 1.5-2 4.4-1.6 5.6.6 1.2-2.2 4.1-2.6 5.6-.6 1.4 1.9.4 5.4-5.6 9.4z" fill="currentColor"/><path d="M40 8v6M37 11h6M8 7v4M6 9h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  arms: '<path d="M24 32c-5.5-3.6-6.4-6.6-4.8-8.3 1.4-1.4 3.7-1.1 4.8.7 1.1-1.8 3.4-2.1 4.8-.7 1.6 1.7.7 4.7-4.8 8.3z" fill="currentColor"/><path d="M7 31c0-10 6.5-18 14-18M41 31c0-10-6.5-18-14-18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M7 31c2.5 6 9 9 17 9s14.5-3 17-9" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" opacity=".5"/>',
};
const icon = (k) => `<svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[k] || ICONS.heart}</svg>`;

const TONES = [
  ["#f6dada", "#7a1830"], ["#f1e3cb", "#6b3e1f"], ["#e9e0f2", "#4b3470"], ["#fbebc4", "#7f5208"],
  ["#dfe7d6", "#3f5a3a"], ["#f9e1d4", "#a3402a"], ["#ece4f4", "#6b4e93"], ["#f6d7dc", "#8c1d35"],
];

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const items = ctx.approved(c.items || []);
  const redeemed = { ...(ctx.state.get("redeemed", {}) || {}) };
  const coverSeen = ctx.state.get("cover", false);
  el.classList.add("scroll");

  const root = h("div.cp", { html: `
    <div class="cp-book">
      <button class="cp-cover" type="button" aria-label="${esc(c.coverTap)}">
        <span class="cp-pages" aria-hidden="true"><i></i><i></i></span>
        <span class="cp-front">
          <span class="cp-staples" aria-hidden="true"><i></i><i></i></span>
          <span class="cp-eyebrow">${esc(c.eyebrow)}</span>
          <span class="cp-title">${c.coverTitle}</span>
          <span class="cp-rule" aria-hidden="true"><svg viewBox="0 0 24 22"><path d="M12 20.5C3 14.6 1.5 9.6 3.2 6.2 5 2.6 9.6 2.4 12 5.8c2.4-3.4 7-3.2 8.8.4 1.7 3.4.2 8.4-8.8 14.3z"/></svg></span>
          <span class="cp-sub">${esc(c.coverSub)}</span>
        </span>
      </button>
      <span class="cp-tap" aria-hidden="true">${esc(c.coverTap)} <svg viewBox="0 0 40 24" width="30" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M37 4C27 3 18 8 14 19"/><path d="M20 15l-6 4-1-7"/></svg></span>
      <div class="cp-inside" hidden>
        <div class="cp-binding"><span class="cp-staples" aria-hidden="true"><i></i><i></i></span><span class="cp-btitle">${c.coverTitle}</span></div>
        <p class="cp-hint" tabindex="-1">${esc(c.hint)}</p>
        ${c.copyNote ? `<p class="cp-copynote k-hand">${esc(c.copyNote)}</p>` : ""}
        <ol class="cp-strip"></ol>
      </div>
    </div>` });
  el.append(root);

  const cover = root.querySelector(".cp-cover");
  const inside = root.querySelector(".cp-inside");
  const strip = root.querySelector(".cp-strip");
  if (items.some((it) => it.pending)) strip.classList.add("has-pending");

  /* ------------------------------------------------------------ coupons */
  items.forEach((it, i) => {
    const [tone, ink] = TONES[i % TONES.length];
    const li = h("li.cp-coupon");
    li.style.setProperty("--tone", tone);
    li.style.setProperty("--ink", ink);
    if (it.pending) li.classList.add("needs-approval");
    const no = String(i + 1).padStart(2, "0");
    li.innerHTML = `
      <div class="cp-stub" aria-hidden="true"><span class="no">${esc(c.stub)} ${no}</span><span class="valid">${esc(c.valid || "")}</span></div>
      <div class="cp-perf" aria-hidden="true"></div>
      <div class="cp-body">
        <span class="cp-kind">${esc(c.kind || "")} · ${no}</span>
        <div class="cp-row"><span class="cp-ico">${icon(it.icon)}</span>
          <div class="cp-copy"><h3>${esc(it.title)}</h3><p>${esc(it.note || "")}</p><p class="cp-show">${esc(c.showMe)}</p></div></div>
        <div class="cp-foot">
          <button class="cp-redeem" type="button">${esc(c.redeem)}</button>
          <span class="cp-stamp"><b>${esc(c.redeemed)}</b><i></i></span>
          <button class="cp-undo" type="button">${esc(c.undo)}</button>
        </div>
      </div>`;
    strip.append(li);
    const body = li.querySelector(".cp-body");
    const setState = (on, date) => {
      li.classList.toggle("is-redeemed", on);
      li.querySelector(".cp-stamp i").textContent = on ? fmtDate(date, { day: "numeric", month: "short", year: "numeric" }) : "";
      li.querySelector(".cp-redeem").setAttribute("aria-label", `${c.redeem}: ${it.title}`);
      li.querySelector(".cp-undo").setAttribute("aria-label", `${c.undo}: ${it.title}`);
    };
    setState(!!redeemed[it.id], redeemed[it.id]);

    function redeem() {
      if (li.classList.contains("is-redeemed") || li.classList.contains("tearing")) return;
      const now = Date.now();
      redeemed[it.id] = now;
      ctx.state.set("redeemed", { ...redeemed });
      ctx.reply("coupon", { title: it.title, note: it.note || "" });
      ctx.sfx("paper");
      ctx.haptic([12, 40, 20]);
      li.classList.add("tearing");
      body.style.transform = "";
      const settle = () => {
        li.classList.remove("tearing");
        setState(true, now);
        li.classList.add("stamping");
        ctx.sfx("thud");
        ctx.later(() => li.classList.remove("stamping"), 700);
        li.querySelector(".cp-undo").focus({ preventScroll: true });
      };
      if (ctx.reduced) settle();
      else ctx.later(settle, 520);
    }
    function undo() {
      delete redeemed[it.id];
      ctx.state.set("redeemed", { ...redeemed });
      ctx.reply("unredeem", { title: it.title });
      ctx.sfx("slide");
      setState(false);
      li.querySelector(".cp-redeem").focus({ preventScroll: true });
    }
    li.querySelector(".cp-redeem").addEventListener("click", redeem, { signal });
    li.querySelector(".cp-undo").addEventListener("click", undo, { signal });
    // keep taps on the buttons from starting a tear (the drag captures the pointer, which would eat the click)
    li.querySelectorAll(".cp-foot button").forEach((b) => b.addEventListener("pointerdown", (e) => e.stopPropagation(), { signal }));

    // pull the coupon off along its perforation
    let pulled = 0;
    let warned = false;
    drag(body, {
      signal,
      axis: "x",
      onStart: () => { pulled = 0; warned = false; body.classList.add("held"); },
      onMove: ({ dx, e }) => {
        if (li.classList.contains("is-redeemed") || li.classList.contains("tearing")) return;
        pulled = Math.max(0, dx);
        const k = Math.min(1, pulled / 130);
        body.style.transform = `translateX(${pulled * 0.5}px) rotate(${k * 3}deg)`;
        li.style.setProperty("--tear", k.toFixed(3));
        if (k >= 1 && !warned) { warned = true; ctx.haptic(10); }
      },
      onEnd: ({ dx, vx }) => {
        body.classList.remove("held");
        li.style.removeProperty("--tear");
        if (li.classList.contains("is-redeemed")) return;
        if (dx > 130 || (dx > 50 && vx > 0.7)) redeem();
        else body.style.transform = "";
      },
    });
  });

  /* -------------------------------------------------------------- cover */
  let isOpen = false;
  function open(instant = false) {
    if (isOpen) return;
    isOpen = true;
    ctx.state.set("cover", true);
    const show = () => {
      root.classList.add("open");
      inside.hidden = false;
      if (instant || ctx.reduced) cover.hidden = true;
      root.querySelector(".cp-tap").hidden = true;
      if (!instant && !ctx.reduced) {
        [...strip.children].forEach((n, i) => n.animate(
          [{ opacity: 0, transform: "translateY(-26px) rotate(-1.5deg)" }, { opacity: 1, transform: "none" }],
          { duration: 620, delay: 80 + i * 90, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" },
        ));
        inside.querySelector(".cp-binding").animate([{ transform: "translateY(-12px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 500, easing: "cubic-bezier(.16,1,.3,1)" });
      }
      if (!instant) inside.querySelector(".cp-hint").focus({ preventScroll: true });
      ctx.done();
    };
    if (instant || ctx.reduced) return show();
    ctx.sfx("pageturn");
    ctx.haptic(10);
    // the cover lifts away over the coupons it was covering
    const top = cover.offsetTop;
    cover.style.position = "absolute";
    cover.style.top = `${top}px`;
    cover.style.zIndex = "5";
    cover.classList.add("lifting");
    cover.querySelector(".cp-front").animate(
      [{ transform: "perspective(1100px) rotateX(0)" }, { transform: "perspective(1100px) rotateX(-82deg) translateY(-8px)", opacity: 0.85, offset: 0.75 }, { transform: "perspective(1100px) rotateX(-96deg) translateY(-16px)", opacity: 0 }],
      { duration: 720, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" },
    );
    ctx.later(show, 160);
    ctx.later(() => { cover.hidden = true; }, 760);
  }
  cover.addEventListener("click", () => open(), { signal });
  if (coverSeen) open(true);
}
