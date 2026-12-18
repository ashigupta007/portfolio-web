/**
 * 29 · The final birthday letter. The night fades to lamplight, an envelope
 * opens, and the letter settles onto ruled paper paragraph by paragraph as
 * she reads. It ends on a photograph and one line — with a way to replay,
 * revisit, save a little strip of photos (listed in the private content),
 * or write back: her letter goes to Ashish (see core/replies.js), and a
 * draft is kept on her phone until she sends it.
 */
import { tap } from "../core/gesture.js";
import { esc, h, wait } from "../core/ui.js";
import css from "./letter.css?inline";

export { css };

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  el.classList.add("scroll");
  const night = h("div.lt-night", { "aria-hidden": "true" });
  const intro = h("div.lt-intro", {
    html: `<span class="k-eyebrow">${esc(c.eyebrow)}</span>
      <button type="button" class="lt-env" aria-label="${esc(c.openHint)}" data-noegg>
        <span class="lt-env-back"></span>
        <span class="lt-env-paper"></span>
        <span class="lt-env-front"></span>
        <span class="lt-env-flap"></span>
        <svg class="lt-env-seal" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="24" fill="#8f1d34"/><circle cx="30" cy="30" r="18" fill="none" stroke="#5c0f21" stroke-width="2" opacity=".6"/><path d="M30 39 C18 31 22 20 30 25 C38 20 42 31 30 39Z" fill="#5c0f21" opacity=".75"/></svg>
      </button>
      <span class="k-hand lt-hint">${esc(c.openHint)}</span>`,
  });

  const paras = c.body.map((p) => `<p class="lt-p">${esc(p)}</p>`).join("");
  const sheet = h("article.lt-sheet.paper.lined", {
    html: `<p class="lt-sal">${esc(c.salutation)}</p>${paras}
      <p class="lt-close">${esc(c.closing)}</p>
      <button type="button" class="lt-sign" data-noegg aria-label="${esc(c.sign)}">${esc(c.sign)}
        <svg viewBox="0 0 200 30" aria-hidden="true"><path d="M4 18 C40 30 70 4 104 14 C130 22 150 26 196 8" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>
      </button>`,
  });
  const skip = h("button.k-link.lt-skip", { type: "button", text: c.skipInk });
  const letterWrap = h("div.lt-letter", {}, sheet, skip);

  const end = h("section.lt-end", {});
  const endPhoto = ctx.photo(c.endPhoto, { sizes: "(min-width: 700px) 620px, 100vw", position: "50% 55%", cls: "lt-end-photo" });
  const endText = h("div.lt-end-text", {
    html: `<h2 class="lt-end-line">${c.endLine}</h2><p class="k-sub">${esc(c.endSub)}</p>`,
  });
  const wb = c.writeBack;
  const actions = h("div.lt-actions", {},
    wb ? h("button.k-btn", { type: "button", "data-a": "write", text: wb.button }) : null,
    c.keepsakePhotos?.length ? h(wb ? "button.k-btn.ghost" : "button.k-btn", { type: "button", "data-a": "keep", text: c.keepsake }) : null,
    h("button.k-btn.ghost", { type: "button", "data-a": "fav", text: c.favourites }),
    h("button.k-link", { type: "button", "data-a": "replay", text: c.replay }));
  endText.append(actions);
  end.append(endPhoto, h("div.lt-end-shade"), endText);

  const reply = wb ? writeBack(wb) : null;
  const col = h("div.lt-col", {}, intro, letterWrap, end, reply?.el);
  el.append(night, col);
  await wait(120);
  intro.classList.add("in");

  let opened = false;
  const envBtn = intro.querySelector(".lt-env");
  async function open() {
    if (opened) return;
    opened = true;
    ctx.sfx("crack");
    ctx.haptic(14);
    envBtn.classList.add("open");
    await wait(700);
    ctx.sfx("paper");
    envBtn.classList.add("rise");
    night.classList.add("gone");
    ctx.setTone("dark");
    await wait(1100);
    intro.classList.add("done");
    el.classList.add("reading");
    letterWrap.classList.add("in");
    observe();
  }
  tap(envBtn, open, { signal });

  // paragraphs settle in as they scroll into view
  let io = null;
  function observe() {
    const items = [...sheet.querySelectorAll(".lt-sal, .lt-p, .lt-close, .lt-sign")];
    if (ctx.reduced) { items.forEach((n) => n.classList.add("in")); return; }
    let queue = Promise.resolve();
    io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        queue = queue.then(() => { e.target.classList.add("in"); return wait(e.target.classList.contains("lt-p") ? 650 : 300); });
      }
    }, { root: el, rootMargin: "0px 0px -12% 0px", threshold: 0.2 });
    items.forEach((n) => io.observe(n));
  }
  skip.addEventListener("click", () => {
    sheet.querySelectorAll(".lt-sal, .lt-p, .lt-close, .lt-sign").forEach((n) => n.classList.add("in", "now"));
    skip.remove();
  }, { signal });

  sheet.querySelector(".lt-sign").addEventListener("click", (e) => {
    ctx.sfx("kiss");
    ctx.egg("signature", { x: e.clientX, y: e.clientY });
  }, { signal });

  // the ending
  let ended = false;
  const endIo = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || ended) return;
    ended = true;
    end.classList.add("in");
    ctx.sfx("chime");
    ctx.done();
  }, { root: el, threshold: 0.45 });
  endIo.observe(end);

  // the top bar follows whatever is beneath it: lamplit paper, then the dark photograph
  let toneRaf = 0;
  el.addEventListener("scroll", () => {
    if (!opened || toneRaf) return;
    toneRaf = requestAnimationFrame(() => {
      toneRaf = 0;
      const onReply = reply && !reply.el.hidden && reply.el.getBoundingClientRect().top < 72;
      ctx.setTone(!onReply && end.getBoundingClientRect().top < 72 ? "light" : "dark");
    });
  }, { passive: true, signal });

  actions.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.a === "replay") ctx.goto(0);
    if (b.dataset.a === "fav") ctx.openChapters();
    if (b.dataset.a === "write") reply?.open();
    if (b.dataset.a === "keep") {
      b.disabled = true;
      try {
        await keepsake();
        ctx.toast(c.keepsakeDone, "", 3200);
      } finally {
        b.disabled = false;
      }
    }
  }, { signal });

  /** Her letter back: a sheet of ruled paper under the ending, opened by its button. */
  function writeBack(t) {
    const DRAFT = "kv.draft.v1";
    const sec = h("section.lt-reply", {
      "aria-labelledby": "lt-reply-title",
      html: `<div class="lt-reply-sheet paper lined">
          <h2 id="lt-reply-title" class="lt-reply-title">${esc(t.title)}</h2>
          <p class="lt-reply-sub">${esc(t.sub)}</p>
          <label class="sr-only" for="lt-reply-text">${esc(t.title)}</label>
          <textarea id="lt-reply-text" class="lt-reply-text" maxlength="4000" rows="7" placeholder="${esc(t.placeholder)}"></textarea>
          <div class="lt-reply-foot">
            <span class="lt-reply-note">${esc(t.note)}</span>
            <button type="button" class="k-btn lt-reply-send">${esc(t.send)}</button>
          </div>
          <p class="lt-reply-status" role="status" aria-live="polite"></p>
        </div>`,
    });
    sec.hidden = true;
    const sheetEl = sec.querySelector(".lt-reply-sheet");
    const ta = sec.querySelector("textarea");
    const send = sec.querySelector(".lt-reply-send");
    const status = sec.querySelector(".lt-reply-status");
    try { ta.value = localStorage.getItem(DRAFT) || ""; } catch { /* private mode */ }
    let saveT = 0;
    ta.addEventListener("input", () => {
      status.textContent = "";
      clearTimeout(saveT);
      saveT = setTimeout(() => { try { localStorage.setItem(DRAFT, ta.value); } catch { /* private mode */ } }, 400);
    }, { signal });
    send.addEventListener("click", async () => {
      const text = ta.value.trim();
      if (!text) { status.textContent = t.empty; ta.focus(); return; }
      send.disabled = true;
      status.textContent = t.sending;
      // queued on her phone first, so it is never lost even if it can't go yet
      const sent = await ctx.reply("letter", { text });
      clearTimeout(saveT);
      try { localStorage.removeItem(DRAFT); } catch { /* private mode */ }
      ta.value = "";
      send.disabled = false;
      status.textContent = sent ? t.sent : t.queued;
      ctx.sfx("paper");
      ctx.haptic(12);
      sheetEl.classList.remove("sent");
      void sheetEl.offsetWidth;
      sheetEl.classList.add("sent");
    }, { signal });
    return {
      el: sec,
      open() {
        sec.hidden = false;
        requestAnimationFrame(() => {
          // scroll only the letter: scrollIntoView would also shift the fixed frame around it
          const top = sec.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop;
          el.scrollTo({ top, behavior: ctx.reduced ? "auto" : "smooth" });
          setTimeout(() => ta.focus({ preventScroll: true }), ctx.reduced ? 0 : 600);
        });
      },
    };
  }

  async function keepsake() {
    const ids = c.keepsakePhotos;
    const imgs = await Promise.all(ids.map((id) => new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = ctx.photoUrl(id, 960);
    })));
    await document.fonts?.load?.("48px Caveat");
    const W = 1000, FW = 900, FH = 600, PAD = 50, GAP = 26, FOOT = 190;
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = PAD + ids.length * FH + (ids.length - 1) * GAP + FOOT;
    const g = cv.getContext("2d");
    g.fillStyle = "#fbf6ee";
    g.fillRect(0, 0, cv.width, cv.height);
    imgs.forEach((im, k) => {
      const y = PAD + k * (FH + GAP);
      const s = Math.max(FW / im.width, FH / im.height);
      const sw = FW / s, sh = FH / s;
      g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, PAD, y, FW, FH);
    });
    g.fillStyle = "#6e1e2f";
    g.textAlign = "center";
    g.font = "56px Caveat, cursive";
    g.fillText(c.keepsakeCaption, W / 2, cv.height - FOOT / 2 + 10);
    const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
    const url = URL.createObjectURL(blob);
    const a = h("a", { href: url, download: "us-29-12-2026.png" });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  return () => { io?.disconnect(); endIo.disconnect(); };
}
