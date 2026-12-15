/**
 * 27 · A letter for another day. A little tin, ribboned and padlocked. The
 * letter inside is never in this bundle: it lives on the server and only
 * comes down from /api/kanchi/capsule once its date has arrived (preview
 * sessions can read it early, clearly marked). Anything unexpected — no
 * date, no letter, offline — falls back to the sealed tin, never an error.
 */
import { star } from "../art/scenery.js";
import { fmtDate, h, wait } from "../core/ui.js";
import css from "./capsule.css?inline";

export { css };

const DAY = 86400000;

const tin = `<svg class="cp-tin" viewBox="0 0 240 210" aria-hidden="true">
  <defs>
    <linearGradient id="cp-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9d8bc7"/><stop offset="1" stop-color="#7d6aa9"/></linearGradient>
    <linearGradient id="cp-lid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b4a5da"/><stop offset="1" stop-color="#9886c4"/></linearGradient>
  </defs>
  ${star(28, 40, 2.4, "#fff6d8", "tw")}${star(214, 30, 2, "#fff6d8", "tw slow")}${star(206, 120, 1.6, "#fff6d8", "tw")}${star(20, 140, 1.4, "#fff6d8", "tw slow")}
  <ellipse cx="120" cy="196" rx="92" ry="9" fill="#33274a" opacity=".16"/>
  <g class="cp-letter-in"><rect x="76" y="78" width="88" height="62" rx="3" fill="#fffaf3" stroke="#e6d9c6"/><path d="M76 80 L120 112 L164 80" stroke="#e6d9c6" fill="none"/><path d="M114 104 C110 98 104 102 108 106 L114 112 L120 106 C124 102 118 98 114 104Z" fill="#d6455d"/></g>
  <g class="cp-body">
    <rect x="30" y="92" width="180" height="100" rx="12" fill="url(#cp-body)"/>
    <rect x="30" y="102" width="180" height="5" fill="#6c5996" opacity=".5"/>
    ${[[56, 140], [92, 168], [166, 150], [190, 124], [70, 116]].map(([x, y]) => star(x, y, 1.6, "#e9dcff", "")).join("")}
    <rect class="cp-ribbon-v" x="112" y="92" width="16" height="100" fill="#e8a7b5"/>
  </g>
  <g class="cp-lid">
    <rect x="22" y="72" width="196" height="28" rx="9" fill="url(#cp-lid)"/>
    <rect x="22" y="94" width="196" height="6" rx="3" fill="#7d6aa9" opacity=".45"/>
    <rect class="cp-ribbon-v" x="112" y="72" width="16" height="28" fill="#f0b7c3"/>
    <g class="cp-bow"><path d="M120 72 C100 50 86 62 96 72 C102 78 112 76 120 72Z M120 72 C140 50 154 62 144 72 C138 78 128 76 120 72Z" fill="#e8a7b5"/><path d="M120 72 L108 92 M120 72 L132 92" stroke="#e8a7b5" stroke-width="6" stroke-linecap="round"/><circle cx="120" cy="72" r="6" fill="#d98a9c"/></g>
  </g>
  <g class="cp-lock">
    <path d="M108 132 V122 C108 110 132 110 132 122 V132" stroke="#c9a35b" stroke-width="6" fill="none"/>
    <rect x="100" y="130" width="40" height="32" rx="6" fill="#e3c37a"/>
    <rect x="100" y="130" width="40" height="6" rx="3" fill="#f0d79a"/>
    <circle cx="120" cy="144" r="4" fill="#7a5a2a"/><rect x="118.5" y="146" width="3" height="8" rx="1.5" fill="#7a5a2a"/>
  </g>
  <g class="cp-glow"><circle cx="120" cy="90" r="60" fill="#fff1c9" opacity=".55" filter="url(#cp-soft)"/></g>
  <filter id="cp-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
</svg>`;

const fill = (s, o) => String(s || "").replace(/\{(\w+)\}/g, (_, k) => (o[k] ?? ""));

async function fetchCapsule(signal) {
  try {
    const r = await fetch("/api/kanchi/capsule", { credentials: "same-origin", cache: "no-store", signal });
    if (!r.ok) return null;
    const ct = r.headers.get("content-type") || "";
    if (!ct.includes("json")) return null;
    return await r.json();
  } catch {
    return null;
  }
}

export default async function mount(el, ctx) {
  const { c, signal } = ctx;

  const chip = h("span.k-chip.cp-chip");
  const stage = h("button.cp-stage", { type: "button", html: tin, "aria-label": c.title });
  const line = h("p.cp-line");
  const sub = h("p.cp-sub");
  const days = h("span.k-chip.cp-days");
  const info = h("div.cp-info", { "aria-live": "polite" }, line, sub, days);
  const wrap = h("div.cp.loading", {},
    h("header.cp-head.rise", {}, h("span.k-eyebrow", { text: c.eyebrow }), h("h2.k-title.cp-title", { text: c.title }), chip),
    stage,
    info);
  el.append(wrap);
  await wait(60);
  wrap.querySelector(".cp-head").classList.add("in");

  const data = await fetchCapsule(signal);
  if (signal.aborted) return;
  wrap.classList.remove("loading");

  const unlockAt = Number(data?.unlockAt) || Number(ctx.session?.capsule?.unlockAt) || 0;
  const dateText = unlockAt ? fmtDate(unlockAt) : "";

  /* ------------------------------------------------------------- sealed */
  const sealed = () => {
    wrap.classList.add("sealed");
    stage.setAttribute("aria-label", `${c.title} — sealed`);
    if (unlockAt) {
      line.textContent = fill(c.sealedLine, { date: dateText });
      const d = new Date(unlockAt);
      const isBirthday = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", month: "numeric", day: "numeric" }).format(d) === "29/12";
      sub.textContent = `${isBirthday && c.birthdayNote ? `${c.birthdayNote} ` : ""}${c.sealedSub || ""}`;
      const n = Math.ceil((unlockAt - Date.now()) / DAY);
      if (n > 1) days.textContent = fill(c.daysLeft, { n: n.toLocaleString("en-IN") });
      else if (n === 1) days.textContent = c.oneDay || "";
      else days.remove();
    } else {
      line.textContent = c.noDate;
      sub.remove();
      days.remove();
    }
    stage.addEventListener("click", () => {
      stage.classList.remove("jiggle");
      void stage.offsetWidth;
      stage.classList.add("jiggle");
      ctx.sfx("thud");
      ctx.haptic([12, 30, 12]);
      ctx.toast(c.tapLocked, "", 2600);
    }, { signal });
    // nothing to do but look: let the words land first, then offer the way on
    ctx.later(() => ctx.done(), ctx.reduced ? 0 : 900);
  };

  /* --------------------------------------------------------------- open */
  const renderLetter = (letter, openedAt) => {
    const meta = [letter.written ? `${c.written} ${letter.written}` : "", `${c.opened} ${fmtDate(openedAt)}`].filter(Boolean).join(" · ");
    const paper = h("article.cp-paper.paper", { "aria-label": letter.title || c.title },
      letter.title ? h("h3.cp-ltitle", { text: letter.title }) : null,
      ...(Array.isArray(letter.body) ? letter.body : [String(letter.body || "")]).map((p) => h("p.cp-p", { text: String(p) })),
      letter.sign ? h("p.cp-lsign", { text: letter.sign }) : null,
      h("p.cp-meta", { text: meta }));
    const scroller = h("div.cp-scroll", { tabindex: "0" }, paper);
    wrap.append(scroller);
    scroller.addEventListener("scroll", () => scroller.classList.toggle("moved", scroller.scrollTop > 8), { passive: true, signal });
    requestAnimationFrame(() => paper.classList.add("in"));
  };

  const openable = (letter) => {
    wrap.classList.add("openable");
    if (data.previewEarly && unlockAt) chip.textContent = fill(c.previewChip, { date: dateText });
    else chip.remove();
    const already = ctx.state.get("openedAt", 0);
    if (already) {
      wrap.classList.add("opened", "instant");
      renderLetter(letter, already);
      ctx.done();
      return;
    }
    line.textContent = c.openHint;
    sub.remove();
    days.remove();
    stage.setAttribute("aria-label", c.openHint);
    let opening = false;
    stage.addEventListener("click", async () => {
      if (opening) return;
      opening = true;
      const openedAt = Date.now();
      ctx.state.set("openedAt", openedAt);
      ctx.sfx("paper");
      ctx.haptic(10);
      wrap.classList.add("opening");
      await wait(ctx.reduced ? 0 : 1500);
      if (signal.aborted) return;
      ctx.sfx("chime");
      wrap.classList.add("opened");
      renderLetter(letter, openedAt);
      ctx.done();
    }, { signal });
  };

  if (data?.ok && data.sealed === false && data.letter && typeof data.letter === "object") openable(data.letter);
  else sealed();
}
