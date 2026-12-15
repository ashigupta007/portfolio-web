/**
 * 10 · Our little scrapbook. A physical book: drag a page with your finger
 * and it follows, lifting around the spine; let go past halfway and it turns.
 * Arrows (and the keyboard) do the same thing. Real photos only, captions
 * about feelings — never invented events.
 *
 * Secrets: the suspicious heart (tap it five times) and the note hidden on
 * the back of a polaroid (hold the photo, or tap its folded corner).
 */
import { tap } from "../core/gesture.js";
import { h, heartBurst } from "../core/ui.js";
import css from "./scrapbook.css?inline";

export { css };

const FLOWER = `<svg viewBox="0 0 60 90" aria-hidden="true"><path d="M30 88 C29 66 31 46 30 30" stroke="#7d8f62" stroke-width="1.6" fill="none"/>
  <path d="M30 60 C20 54 16 58 14 62 C20 64 26 63 30 60Z M30 50 C40 44 45 47 46 52 C40 54 34 53 30 50Z" fill="#8fa070" opacity=".85"/>
  <g fill="#d99aa6" opacity=".9"><ellipse cx="30" cy="16" rx="6" ry="11"/><ellipse cx="30" cy="16" rx="6" ry="11" transform="rotate(72 30 26)"/><ellipse cx="30" cy="16" rx="6" ry="11" transform="rotate(144 30 26)"/><ellipse cx="30" cy="16" rx="6" ry="11" transform="rotate(216 30 26)"/><ellipse cx="30" cy="16" rx="6" ry="11" transform="rotate(288 30 26)"/></g>
  <circle cx="30" cy="26" r="4.5" fill="#e8c26e"/></svg>`;

const DOODLES = {
  hearts: `<svg viewBox="0 0 90 60" aria-hidden="true"><g fill="none" stroke="#b3263e" stroke-width="2" stroke-linecap="round"><path d="M20 30 C8 20 14 8 22 16 C30 8 36 20 20 30Z"/><path d="M58 44 C50 37 54 29 60 34 C66 29 70 37 58 44Z"/><path d="M74 14 C70 10 72 6 75 9 C78 6 80 10 74 14Z"/></g></svg>`,
  stars: `<svg viewBox="0 0 90 60" aria-hidden="true"><g fill="none" stroke="#c9a35b" stroke-width="1.8" stroke-linecap="round"><path d="M18 12 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z"/><path d="M62 30 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2z"/><path d="M80 8 l1.5 3.5 l3.5 1.5 l-3.5 1.5 l-1.5 3.5 l-1.5 -3.5 l-3.5 -1.5 l3.5 -1.5z"/></g></svg>`,
  arrow: `<svg viewBox="0 0 80 50" aria-hidden="true"><path d="M6 40 C24 10 50 6 70 20" stroke="#6e1e2f" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M62 12 L71 20 L60 24" stroke="#6e1e2f" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`,
};

const HEART = `<svg viewBox="-14 -14 28 28" aria-hidden="true"><path d="M0 7 C-13 -2 -7 -12 0 -5 C7 -12 13 -2 0 7Z" fill="none" stroke="#b3263e" stroke-width="2.2" stroke-linejoin="round"/><path class="fill" d="M0 7 C-13 -2 -7 -12 0 -5 C7 -12 13 -2 0 7Z" fill="#b3263e"/></svg>`;

function polaroid(ctx, id, { caption = "", back = "", cls = "", tape = true, position, tapeTone } = {}) {
  const ph = ctx.photo(id, { sizes: "(max-width: 600px) 70vw, 300px", position });
  const front = h("div.pol-face.pol-front", {}, h("div.ph", {}, ph), caption ? h("figcaption.k-hand", { text: caption }) : null);
  const fig = h(`figure.sb-pol${cls ? "." + cls.split(" ").join(".") : ""}`, {}, front);
  if (tape) fig.append(h("span.tape", { "aria-hidden": "true", style: tapeTone ? { "--tape": tapeTone } : {} }));
  if (back) {
    fig.classList.add("has-back");
    fig.append(h("div.pol-face.pol-back", { "aria-hidden": "true" }, h("p.k-hand", { text: back })));
    fig.append(h("button.pol-corner", { type: "button", "aria-label": "Turn this photo over" }));
  }
  return fig;
}

function renderPage(ctx, p, i) {
  const c = ctx.c;
  const page = h("article.sb-page", { "data-i": i, "aria-roledescription": "page" });
  const paper = h("div.sb-paper");
  page.append(paper, h("div.sb-shade", { "aria-hidden": "true" }));
  if (p.kind === "cover") {
    paper.classList.add("cover");
    paper.append(
      h("div.cover-band", { "aria-hidden": "true" }),
      h("div.cover-label", {},
        h("span.k-eyebrow", { text: c.coverEyebrow || c.eyebrow }),
        h("h2.cover-title", { text: c.coverTitle }),
        h("p.cover-sub", { text: c.coverSub })),
      h("div.cover-flower", { html: FLOWER }),
      h("button.cover-open.k-hand", { type: "button", text: `${c.coverHint} →` }));
    return page;
  }
  const n = h("span.sb-num", { text: String(i).padStart(2, "0"), "aria-hidden": "true" });
  paper.append(n);
  if (p.kind === "single") {
    paper.append(
      polaroid(ctx, p.photo, { caption: p.caption, back: p.back, cls: "main", position: "50% 30%" }),
      h("div.sb-doodle.d1", { html: DOODLES[p.doodle] || DOODLES.hearts }),
      h("p.sb-note.k-hand", { text: p.note }));
    if (p.small) paper.append(polaroid(ctx, p.small, { cls: "small", tape: true, tapeTone: "rgba(143,166,138,.6)", position: "50% 55%" }));
  } else if (p.kind === "booth") {
    const strip = h("div.sb-strip", { role: "img", "aria-label": p.alt || p.note },
      ...p.photos.map((id) => h("div.frame", {}, ctx.photo(id, { sizes: "40vw", alt: "" }))));
    paper.append(
      h("span.tape.t-strip", { "aria-hidden": "true" }), strip,
      h("div.sb-tag.k-hand", { text: p.side }),
      h("p.sb-note.k-hand.right", { text: p.note }),
      h("div.sb-doodle.d2", { html: DOODLES.stars }));
  } else if (p.kind === "hands") {
    const note = h("button.sb-fold", { type: "button", "aria-expanded": "false" },
      h("span.fold-front.k-hand", { text: p.folded }),
      h("span.fold-inner.k-hand", { text: p.foldedText }));
    tap(note, () => {
      const open = note.getAttribute("aria-expanded") !== "true";
      note.setAttribute("aria-expanded", String(open));
      ctx.sfx("paper");
    }, { signal: ctx.signal });
    paper.append(
      polaroid(ctx, p.photo, { caption: p.caption, cls: "main tall", position: "50% 58%", tapeTone: "rgba(201,163,91,.55)" }),
      h("div.sb-pressed", { html: FLOWER, "aria-hidden": "true" }),
      h("p.sb-note.k-hand", { text: p.note }),
      note);
  } else if (p.kind === "pair") {
    const heart = h("button.sb-heart", { type: "button", "aria-label": "A small suspicious heart", "data-noegg": "", html: HEART });
    let taps = 0;
    tap(heart, (e) => {
      taps++;
      ctx.sfx("heart");
      heart.style.setProperty("--k", String(Math.min(taps, 5)));
      heart.classList.toggle("full", taps >= 5);
      if (taps === 5) {
        const r = heart.getBoundingClientRect();
        ctx.egg("heart", { x: r.left + r.width / 2, y: r.top + r.height / 2 });
      } else if (taps > 5) {
        heartBurst(ctx.stage, e.clientX || 0, e.clientY || 0, 3);
      }
    }, { signal: ctx.signal });
    paper.append(
      polaroid(ctx, p.photos[0], { caption: p.captions[0], cls: "left", position: "50% 22%" }),
      polaroid(ctx, p.photos[1], { caption: p.captions[1], cls: "right", position: "50% 40%", tapeTone: "rgba(188,166,218,.6)" }),
      h("div.sb-doodle.d3", { html: DOODLES.arrow }),
      h("p.sb-note.k-hand", { text: p.note }),
      heart);
  } else if (p.kind === "empty") {
    paper.append(
      h("div.sb-empty", { "aria-hidden": "true" }, h("span", { text: "?" }), h("span", { text: "?" }), h("span", { text: "?" })),
      h("p.sb-note.k-hand.big", { text: p.note }),
      h("p.sb-sub", { text: p.sub }));
  }
  return page;
}

export default function mount(el, ctx) {
  const { c, signal } = ctx;
  const pages = [{ kind: "cover" }, ...c.pages];
  const inner = h("div.scene-inner.sb");
  const book = h("div.sb-book", { role: "region", "aria-label": c.title, tabindex: "0" });
  const leaves = pages.map((p, i) => renderPage(ctx, p, i));
  leaves.forEach((l, i) => { l.style.zIndex = String(pages.length - i); book.append(l); });
  const prevBtn = h("button.sb-arrow", { type: "button", "aria-label": c.prev, html: "&#8249;" });
  const nextBtn = h("button.sb-arrow", { type: "button", "aria-label": c.next, html: "&#8250;" });
  const label = h("span.sb-label", { "aria-live": "polite" });
  const nav = h("div.sb-nav", {}, prevBtn, label, nextBtn);
  const hint = h("p.sb-hint", { text: c.swipeHint });
  inner.append(book, nav, hint);
  el.append(inner);

  let cur = 0;
  let turns = 0;
  let animating = false;
  const angle = new Array(pages.length).fill(0);

  const apply = (i) => {
    const a = angle[i];
    const leaf = leaves[i];
    leaf.style.transform = `rotateY(${a}deg)`;
    leaf.style.setProperty("--turn", String(Math.min(1, -a / 120)));
    leaf.style.visibility = a <= -179 ? "hidden" : "visible";
  };
  const render = () => {
    leaves.forEach((leaf, i) => {
      leaf.inert = i !== cur;
      leaf.setAttribute("aria-hidden", String(i !== cur));
      leaf.style.display = i < cur - 1 || i > cur + 1 ? "none" : "";
      apply(i);
    });
    prevBtn.disabled = cur === 0 || animating;
    nextBtn.disabled = cur === pages.length - 1 || animating;
    label.textContent = cur === 0 ? c.eyebrow : c.pageOf.replace("{n}", cur).replace("{total}", pages.length - 1);
  };

  function tween(i, to, ms) {
    const from = angle[i];
    const dur = ctx.reduced ? 1 : ms * Math.min(1, Math.abs(to - from) / 180 + 0.25);
    return new Promise((resolve) => {
      const t0 = performance.now();
      const step = (t) => {
        if (signal.aborted) return resolve();
        const k = Math.min(1, (t - t0) / dur);
        const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
        angle[i] = from + (to - from) * e;
        apply(i);
        if (k < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  async function turn(dir) {
    if (animating) return;
    if (dir > 0 && cur < pages.length - 1) {
      animating = true;
      leaves[cur + 1].style.display = "";
      ctx.sfx("pageturn");
      await tween(cur, -180, 820);
      cur++;
      turns++;
    } else if (dir < 0 && cur > 0) {
      animating = true;
      leaves[cur - 1].style.display = "";
      ctx.sfx("pageturn");
      await tween(cur - 1, 0, 820);
      cur--;
    } else return;
    animating = false;
    hint.classList.add("gone");
    render();
    if (cur === pages.length - 1 || turns >= 4) ctx.done();
  }

  prevBtn.addEventListener("click", () => turn(-1), { signal });
  nextBtn.addEventListener("click", () => turn(1), { signal });
  book.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); e.stopPropagation(); turn(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); turn(-1); }
  }, { signal });
  leaves[0].querySelector(".cover-open").addEventListener("click", () => turn(1), { signal });

  // drag a page with a finger — it follows, then settles
  let drag = null;
  let lastDragEnd = 0;
  book.addEventListener("pointerdown", (e) => {
    if (animating || e.button > 0) return;
    drag = { x0: e.clientX, y0: e.clientY, id: e.pointerId, on: false, leaf: -1, w: book.clientWidth, lx: e.clientX, lt: performance.now(), v: 0 };
  }, { signal });
  book.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    const t = performance.now();
    drag.v = (e.clientX - drag.lx) / Math.max(1, t - drag.lt);
    drag.lx = e.clientX;
    drag.lt = t;
    if (!drag.on) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      const fwd = dx < 0;
      if (fwd && cur >= pages.length - 1) return;
      if (!fwd && cur === 0) return;
      drag.on = true;
      drag.fwd = fwd;
      drag.leaf = fwd ? cur : cur - 1;
      leaves[fwd ? cur + 1 : cur - 1].style.display = "";
      book.setPointerCapture(e.pointerId);
      ctx.sfx("slide");
    }
    const k = Math.max(0, Math.min(1, Math.abs(dx) / (drag.w * 1.05)));
    angle[drag.leaf] = drag.fwd ? -180 * k : -180 + 180 * k;
    apply(drag.leaf);
  }, { signal });
  const endDrag = async (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.on) return;
    lastDragEnd = performance.now();
    animating = true;
    const a = angle[d.leaf];
    if (d.fwd) {
      const go = a < -70 || d.v < -0.45;
      if (go) ctx.sfx("pageturn");
      await tween(d.leaf, go ? -180 : 0, 620);
      if (go) { cur++; turns++; }
    } else {
      const go = a > -110 || d.v > 0.45;
      if (go) ctx.sfx("pageturn");
      await tween(d.leaf, go ? 0 : -180, 620);
      if (go) cur--;
    }
    animating = false;
    hint.classList.add("gone");
    render();
    if (cur === pages.length - 1 || turns >= 4) ctx.done();
  };
  book.addEventListener("pointerup", endDrag, { signal });
  book.addEventListener("pointercancel", endDrag, { signal });
  book.addEventListener("click", (e) => {
    if (performance.now() - lastDragEnd < 350) { e.stopPropagation(); e.preventDefault(); }
  }, { capture: true, signal });

  // polaroid backs: hold the photo or tap its folded corner
  book.querySelectorAll(".sb-pol.has-back").forEach((pol) => {
    const flip = () => {
      const on = !pol.classList.contains("flipped");
      pol.classList.toggle("flipped", on);
      ctx.sfx("paper");
      if (on) {
        const r = pol.getBoundingClientRect();
        ctx.egg("polaroid", { x: r.left + r.width / 2, y: r.top + r.height / 3 });
      }
    };
    pol.querySelector(".pol-corner").addEventListener("click", (e) => { e.stopPropagation(); flip(); }, { signal });
    pol.querySelector(".pol-back").addEventListener("click", flip, { signal });
    // long-press without capturing the pointer, so dragging the page still works
    let timer = 0;
    let start = null;
    const front = pol.querySelector(".pol-front");
    front.addEventListener("pointerdown", (e) => {
      start = { x: e.clientX, y: e.clientY };
      clearTimeout(timer);
      timer = setTimeout(() => { start = null; flip(); ctx.haptic(10); }, 650);
    }, { signal });
    front.addEventListener("pointermove", (e) => {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) { clearTimeout(timer); start = null; }
    }, { signal });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => front.addEventListener(ev, () => { clearTimeout(timer); start = null; }, { signal }));
    front.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
    signal.addEventListener("abort", () => clearTimeout(timer));
  });

  render();
  book.animate([{ opacity: 0, transform: "translateY(24px) rotate(-2deg)" }, { opacity: 1, transform: "none" }], { duration: 900, easing: "cubic-bezier(.16,1,.3,1)" });
  return () => {};
}

