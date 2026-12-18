/**
 * The experience behind the /kanchi gate: a lazy chunk of the portfolio build,
 * mounted by gate.js after sign-in. This code is public and holds nothing
 * personal: every word, photo and song comes from /kanchi/app/data.json,
 * which the server answers only for a signed-in session (from the encrypted
 * vault in production, straight from private/ under `npm run dev`).
 */
import * as audio from "./core/audio.js";
import { flushReplies, sendReply } from "./core/replies.js";
import { store } from "./core/store.js";
import { h, haptic, heartBurst, photo, photoUrl, preloadPhoto, reducedMotion, setPhotos } from "./core/ui.js";
import { SCENES } from "./scenes/index.js";
import baseCss from "./styles/base.css?inline";

const ICONS = {
  book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v15H5.5A1.5 1.5 0 0 1 4 17.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v15h5.5c.8 0 1.5-.7 1.5-1.5z"/><path d="M16.5 8.2c-.6-.7-1.6-.5-1.6.4 0 .9 1.6 1.9 1.6 1.9s1.6-1 1.6-1.9c0-.9-1-1.1-1.6-.4z" fill="currentColor" stroke="none"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/><path d="M3 3l18 18"/></svg>`,
};

function injectCss(id, css) {
  if (!css || document.getElementById(`kv-css-${id}`)) return;
  document.head.append(h("style", { id: `kv-css-${id}` }, css));
}

/** Items may carry `approved: false` (real-world commitments Ashish must OK). */
function makeApproved(preview) {
  return (items = []) =>
    items
      .filter((it) => preview || typeof it !== "object" || it.approved !== false)
      .map((it) => (typeof it === "object" ? { ...it, pending: it.approved === false } : it));
}

async function loadData() {
  const res = await fetch("/kanchi/app/data.json", { credentials: "same-origin" });
  if (!res.ok) throw Object.assign(new Error(`data.json ${res.status}`), { status: res.status });
  return res.json();
}

export async function mount(root, session = {}) {
  const { content, photos, media } = await loadData();
  setPhotos(photos);
  // anything she sent while offline (or before mail was set up) goes now
  flushReplies();
  injectCss("base", baseCss);
  document.body.classList.add("kv-body");
  const preview = session.role === "preview";
  const approved = makeApproved(preview);
  const env = { content, session, preview, approved, media };
  const list = SCENES.filter((s) => preview || !s.when || s.when(env));
  const T = content.ui;

  /* ---------------------------------------------------------- shell */
  const stage = h("main.kv-stage", { id: "kv-stage" });
  const progress = h("div.kv-progress", { role: "progressbar", "aria-label": T.progressLabel, "aria-valuemin": 0, "aria-valuemax": list.length }, h("i"));
  const count = h("span.kv-count", { "aria-hidden": "true" });
  const bookBtn = h("button.kv-icon-btn", { type: "button", "aria-label": T.chapters, html: ICONS.book }, count);
  const soundBtn = h("button.kv-icon-btn", { type: "button" });
  const top = h("div.kv-top", {}, bookBtn, progress, preview ? h("span.k-chip", { text: "preview" }) : null, soundBtn);
  const nextBtn = h("button.k-btn", { type: "button" });
  const next = h("div.kv-next", {}, nextBtn);
  const toastEl = h("div.kv-toast", { role: "status", "aria-live": "polite" });
  const sheet = h("div.sheet", { role: "dialog", "aria-modal": "true", "aria-label": T.chapters, tabindex: "-1" });
  const drawer = h("div.kv-drawer", { "aria-hidden": "true" }, h("div.scrim"), sheet);
  const shell = h("div.kv-shell", {}, stage, top, next, toastEl, drawer);
  root.replaceChildren(shell);

  /* ---------------------------------------------------------- sound */
  const renderSound = () => {
    const on = audio.soundOn();
    soundBtn.innerHTML = on ? ICONS.soundOn : ICONS.soundOff;
    soundBtn.setAttribute("aria-label", on ? T.soundOff : T.soundOn);
    soundBtn.setAttribute("aria-pressed", String(on));
  };
  renderSound();
  store.subscribe(renderSound);
  soundBtn.addEventListener("click", () => {
    audio.unlock();
    audio.setSound(!audio.soundOn());
    renderSound();
  });
  // the first touch anywhere is the gesture browsers need before any sound
  addEventListener("pointerdown", () => audio.unlock(), { once: true, capture: true });
  addEventListener("keydown", () => audio.unlock(), { once: true, capture: true });

  /* ---------------------------------------------------------- toast */
  let toastTimer = 0;
  function toast(text, eyebrow = "", ms = 3600) {
    toastEl.replaceChildren(...(eyebrow ? [h("span.k-eyebrow", { text: eyebrow })] : []), text);
    toastEl.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("on"), ms);
  }

  const eggTotal = Object.keys(content.eggs || {}).length;
  function egg(id, at) {
    const fresh = store.addEgg(id);
    const text = content.eggs?.[id];
    if (fresh && text) {
      toast(text, T.secretFound.replace("{n}", store.get().eggs.length).replace("{total}", eggTotal), 5200);
      audio.sfx("sparkle");
      haptic([10, 40, 10]);
    }
    if (at) heartBurst(stage, at.x, at.y, 6);
    return fresh;
  }

  /* -------------------------------------------------------- stage */
  let current = -1;
  let active = null; // { el, ac, cleanup, timers }
  let busy = false;
  let fallbackTimer = 0;

  function setProgress(i) {
    const done = new Set(store.get().done);
    const pct = (list.filter((s) => done.has(s.id)).length / list.length) * 100;
    progress.firstElementChild.style.width = `${Math.max(pct, ((i + 1) / list.length) * 100 * 0.35)}%`;
    progress.setAttribute("aria-valuenow", String(i + 1));
    count.textContent = String(i + 1).padStart(2, "0");
  }

  function showNext({ label, quiet = false } = {}) {
    nextBtn.textContent = label || (current === list.length - 1 ? "" : T.next);
    if (current >= list.length - 1) return;
    next.classList.toggle("quiet", quiet);
    next.classList.add("on");
  }
  const hideNext = () => next.classList.remove("on", "quiet");
  nextBtn.addEventListener("click", () => {
    audio.sfx("tap");
    go(current + 1);
  });

  async function actCard(actId, palette) {
    const a = content.acts?.[actId];
    if (!a) return;
    const card = h("div.kv-actcard.scene", { "data-palette": palette, role: "status" },
      h("div.k-stack.scene-inner", {},
        h("span.k-eyebrow", { text: a.eyebrow }),
        h("h2.k-title", { html: a.title }),
        a.line ? h("p.k-sub", { text: a.line }) : null,
        h("button.k-link", { type: "button", text: T.tapToContinue })));
    card.style.zIndex = 35;
    stage.append(card);
    card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, fill: "both" });
    [...card.querySelectorAll(".k-eyebrow, .k-title, .k-sub")].forEach((el, i) =>
      el.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 1100, delay: 300 + i * 450, easing: "cubic-bezier(.16,1,.3,1)", fill: "both" }));
    await new Promise((resolve) => {
      const t = setTimeout(resolve, reducedMotion() ? 1800 : a.line ? 5200 : 3400);
      card.addEventListener("click", () => { clearTimeout(t); resolve(); }, { once: true });
    });
    return card;
  }

  async function go(i, { fromPop = false } = {}) {
    if (busy || i < 0 || i >= list.length || i === current) return;
    busy = true;
    const meta = list[i];
    const prevMeta = list[current];
    const modPromise = meta.load();
    hideNext();
    clearTimeout(fallbackTimer);

    let card = null;
    if (prevMeta && meta.act !== prevMeta.act && i > current) {
      teardown();
      card = await actCard(meta.act, meta.palette);
    }
    const mod = await modPromise;
    injectCss(meta.id, mod.css);

    const el = h("section.scene.entering", {
      "data-palette": meta.palette,
      "data-scene": meta.id,
      "aria-label": content.scenes[meta.id]?.title || meta.id,
    });
    const ac = new AbortController();
    const timers = new Set();
    const resizers = new Set();
    const ro = new ResizeObserver(() => resizers.forEach((fn) => fn(el.getBoundingClientRect())));
    ro.observe(el);
    const index = i;
    const ctx = {
      id: meta.id,
      c: content.scenes[meta.id] || {},
      ui: T,
      meta: content.meta,
      content,
      session,
      preview,
      approved,
      media,
      signal: ac.signal,
      reduced: reducedMotion(),
      state: store.scene(meta.id),
      audio,
      sfx: audio.sfx,
      haptic,
      photo,
      photoUrl,
      preloadPhoto,
      toast,
      stage,
      egg: (id, at) => egg(id, at),
      reply: (kind, data) => sendReply(kind, data),
      later(fn, ms) { const t = setTimeout(() => { timers.delete(t); if (!ac.signal.aborted) fn(); }, ms); timers.add(t); return t; },
      loop(fn) {
        let id = 0, last = performance.now(), stopped = false;
        const step = (t) => {
          if (stopped || ac.signal.aborted) return;
          fn(t, Math.min(64, t - last));
          last = t;
          if (!stopped) id = requestAnimationFrame(step); // fn may have called stop()
        };
        id = requestAnimationFrame(step);
        const stop = () => { stopped = true; cancelAnimationFrame(id); };
        ac.signal.addEventListener("abort", stop);
        return stop;
      },
      onResize(fn) { resizers.add(fn); },
      done(opts) { if (current === index) { store.markDone(meta.id); setProgress(index); showNext(opts); } },
      next() { if (current === index) go(index + 1); },
      goto(i) { go(i); },
      openChapters() { openDrawer(); },
      setTone(t) { if (current === index) top.dataset.tone = next.dataset.tone = t; },
      isActive: () => current === index && !ac.signal.aborted,
    };

    const prev = active;
    active = { el, ac, timers, ro, cleanup: null };
    current = i;
    stage.append(el);
    top.dataset.tone = next.dataset.tone = meta.tone || "dark";
    if (card) card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: "both" }).finished.then(() => card.remove());
    if (prev) leave(prev);

    try {
      active.cleanup = (await mod.default(el, ctx)) || null;
    } catch (err) {
      console.error("[kanchi] scene failed", meta.id, err);
      ctx.done({ label: T.next });
    }
    el.addEventListener("animationend", () => el.classList.remove("entering"), { once: true });

    if (store.get().done.includes(meta.id)) showNext({ quiet: true });
    if (meta.track) audio.play(meta.track);
    store.markSeen(meta.id);
    store.setAt(i);
    setProgress(i);
    if (!fromPop) history.pushState({ kv: i }, "", `#${meta.id}`);
    // never trap her: a quiet way forward appears after a while regardless
    fallbackTimer = setTimeout(() => { if (current === i && !next.classList.contains("on")) showNext({ quiet: true, label: T.skipAhead }); }, 45000);
    list[i + 1]?.load();
    busy = false;
  }

  function leave(s) {
    s.ac.abort();
    s.timers.forEach(clearTimeout);
    s.ro.disconnect();
    try { s.cleanup?.(); } catch (err) { console.error(err); }
    s.el.classList.remove("entering");
    s.el.classList.add("leaving");
    setTimeout(() => s.el.remove(), 600);
  }
  function teardown() {
    if (active) leave(active);
    active = null;
  }

  addEventListener("popstate", (e) => {
    const i = e.state?.kv;
    if (typeof i === "number") go(i, { fromPop: true });
  });
  addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" && next.classList.contains("on") && !drawer.classList.contains("open")) go(current + 1);
  });

  /* -------------------------------------------------------- drawer */
  function renderDrawer() {
    const s = store.get();
    const seen = new Set(s.seen);
    const done = new Set(s.done);
    const acts = [...new Set(list.map((x) => x.act))];
    sheet.replaceChildren(
      h("div.grab"),
      h("span.k-eyebrow", { text: T.chaptersEyebrow }),
      h("h2", { text: T.chaptersTitle }),
      ...acts.map((actId) =>
        h("section.kv-act", {},
          h("h3.k-eyebrow", { text: content.acts?.[actId]?.short || actId }),
          h("ol.kv-list", {}, ...list.map((m, i) => {
            if (m.act !== actId) return null;
            const known = seen.has(m.id) || preview;
            const b = h("button", { type: "button", disabled: !known, cls: i === current ? "here" : "" },
              h("span.n", { text: String(i + 1).padStart(2, "0") }),
              h("span", { text: known ? content.scenes[m.id]?.title || m.id : T.notYet }),
              h("span.tick", { text: done.has(m.id) ? "♥" : "" }));
            b.addEventListener("click", () => { closeDrawer(); go(i); });
            return h("li", {}, b);
          })))),
      h("div.foot", {},
        h("span.k-hand", { text: T.secretsCount.replace("{n}", s.eggs.length).replace("{total}", eggTotal) }),
        h("div", { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
          (() => { const b = h("button.k-btn.small.ghost", { type: "button", text: T.replay }); b.onclick = () => { closeDrawer(); go(0); }; return b; })(),
          (() => {
            const b = h("button.k-btn.small.ghost", { type: "button", text: T.signOut });
            b.onclick = async () => {
              await fetch("/api/kanchi/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => {});
              location.replace("/kanchi");
            };
            return b;
          })())),
    );
  }
  function openDrawer() {
    renderDrawer();
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    sheet.focus();
  }
  function closeDrawer() {
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    bookBtn.focus();
  }
  bookBtn.addEventListener("click", openDrawer);
  drawer.querySelector(".scrim").addEventListener("click", closeDrawer);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.classList.contains("open")) closeDrawer(); });

  /* -------------------------------------------- tap him for a kiss (egg) */
  stage.addEventListener("click", (e) => {
    const him = e.target.closest?.(".char.ashish");
    if (!him || e.target.closest("[data-noegg], button")) return;
    audio.sfx("kiss");
    heartBurst(stage, e.clientX, e.clientY, 5);
    egg("blowkiss");
  });

  /* ---------------------------------------------------------- start */
  const s = store.get();
  const start = Math.min(Math.max(0, s.at || 0), list.length - 1);
  const hashIdx = list.findIndex((m) => `#${m.id}` === location.hash);
  history.replaceState({ kv: start }, "", location.pathname + location.search);
  await go(hashIdx >= 0 && (preview || s.seen.includes(list[hashIdx].id)) ? hashIdx : start, { fromPop: true });
  history.replaceState({ kv: current }, "", `#${list[current].id}`);
  if (start > 0 && s.seen.length > 1) toast(T.welcomeBack, "", 3200);
  if (preview) console.info("[kanchi] preview mode: pending items are outlined; hidden from Kanchi until approved.");

  // warm the next few photos on idle so later scenes open instantly
  (window.requestIdleCallback || setTimeout)(() => {
    for (const id of content.preloadPhotos || []) preloadPhoto(id, 480);
  });
  return { go, list };
}

