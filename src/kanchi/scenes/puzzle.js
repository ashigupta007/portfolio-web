/**
 * 16 · Put us back together. A twelve-piece photo puzzle: tap one piece,
 * tap another, they swap. Pieces that land home settle and lock, so it only
 * ever gets easier. "Solve it for me" finishes it. The board takes the
 * photo's own shape: 3 across × 4 down for a portrait, 4 × 3 for a wide one.
 */
import { photoInfo, h, wait } from "../core/ui.js";
import css from "./puzzle.css?inline";

export { css };

const N = 12;
const PHOTO = "us-puzzle";

function derangement() {
  const a = [...Array(N).keys()];
  do {
    for (let i = N - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
  } while (a.some((v, i) => v === i));
  return a;
}

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const info = photoInfo(PHOTO);
  const url = ctx.photoUrl(PHOTO, 960);
  const wide = info.w > info.h;
  const COLS = wide ? 4 : 3;
  const ROWS = N / COLS;

  const eyebrow = h("span.k-eyebrow", { text: c.eyebrow });
  const title = h("h2.k-title.pz-title", { text: c.title });
  const hint = h("p.k-sub.pz-hint", { text: c.hint });
  const head = h("header.pz-head", {}, eyebrow, title, hint);

  const board = h("div.pz-board", { role: "group", "aria-label": c.title });
  board.style.setProperty("--img", `url("${info.lqip}")`);
  board.style.setProperty("--cols", COLS);
  board.style.setProperty("--rows", ROWS);
  board.style.setProperty("--ar", `${info.w} / ${info.h}`);
  const frame = h(`div.pz-frame${wide ? ".wide" : ""}`, {}, board);
  const counter = h("span.pz-count.k-hand", { "aria-live": "polite" });
  const solveBtn = h("button.k-link.pz-solve", { type: "button", text: c.solveForMe });
  const foot = h("div.pz-foot", {}, counter, solveBtn);
  const after = h("div.pz-after", {},
    h("p.k-body.pz-msg", { text: c.solved }),
    h("p.k-sub.pz-msg2", { text: c.solvedSub }),
    h("button.k-link.pz-again", { type: "button", text: c.reshuffle }));
  const inner = h("div.scene-inner.pz", {}, head, frame, foot, after);
  el.classList.add("scroll");
  el.append(inner);
  solveBtn.disabled = true;

  // swap the blurred placeholder for the real photo once it's decoded
  const img = new Image();
  img.src = url;
  img.decode?.().then(() => board.style.setProperty("--img", `url("${url}")`), () => board.style.setProperty("--img", `url("${url}")`));

  const whole = h("img.pz-whole", { src: url, alt: info.alt, "aria-hidden": "true", draggable: "false" });
  board.append(whole);
  const tiles = [];
  for (let id = 0; id < N; id++) {
    const t = h("button.pz-tile", { type: "button", "data-id": id },
      h("span.pz-face", { "aria-hidden": "true", style: { backgroundPosition: `${(id % COLS) * (100 / (COLS - 1))}% ${Math.floor(id / COLS) * (100 / (ROWS - 1))}%` } }));
    tiles.push(t);
    board.append(t);
  }

  let slots = [];
  let selected = null;
  let solved = false;
  let auto = false;

  const place = (instant = false) => {
    slots.forEach((id, slot) => {
      const t = tiles[id];
      if (instant) t.style.transition = "none";
      t.style.setProperty("--x", `${(slot % COLS) * 100}%`);
      t.style.setProperty("--y", `${Math.floor(slot / COLS) * 100}%`);
      const home = id === slot;
      t.classList.toggle("home", home);
      t.disabled = home || solved;
      t.setAttribute("aria-label", `Piece ${id + 1}${home ? ", in place" : ""}`);
      if (instant) { void t.offsetWidth; t.style.transition = ""; }
    });
    const n = slots.filter((id, i) => id === i).length;
    counter.textContent = c.home.replace("{n}", n);
  };

  function select(t) {
    selected?.classList.remove("lifted");
    selected = t;
    t?.classList.add("lifted");
  }

  async function swap(a, b) {
    // a, b are slot indices
    [slots[a], slots[b]] = [slots[b], slots[a]];
    ctx.sfx("slide");
    place();
    const landed = [a, b].filter((s) => slots[s] === s);
    if (landed.length) {
      await wait(auto ? 120 : 340);
      landed.forEach((s) => {
        const t = tiles[slots[s]];
        t.animate([{ transform: `translate(${t.style.getPropertyValue("--x")}, ${t.style.getPropertyValue("--y")}) scale(1.06)` }, { transform: `translate(${t.style.getPropertyValue("--x")}, ${t.style.getPropertyValue("--y")}) scale(1)` }], { duration: 380, easing: "cubic-bezier(.34,1.56,.64,1)" });
      });
      ctx.sfx("heart");
      ctx.haptic(10);
    }
    if (slots.every((id, i) => id === i)) finish();
  }

  board.addEventListener("click", (e) => {
    const t = e.target.closest(".pz-tile");
    if (!t || solved || auto || t.disabled) return;
    if (!selected) { select(t); ctx.sfx("tap"); return; }
    if (selected === t) { select(null); return; }
    const a = slots.indexOf(Number(selected.dataset.id));
    const b = slots.indexOf(Number(t.dataset.id));
    select(null);
    swap(a, b);
  }, { signal });

  solveBtn.addEventListener("click", async () => {
    if (solved || auto) return;
    auto = true;
    select(null);
    solveBtn.disabled = true;
    for (let i = 0; i < N && ctx.isActive(); i++) {
      if (slots[i] === i) continue;
      const j = slots.indexOf(i);
      await swap(i, j);
      await wait(ctx.reduced ? 40 : 160);
    }
    auto = false;
  }, { signal });

  async function finish(instant = false) {
    if (solved) return;
    solved = true;
    ctx.state.set("solved", true);
    place();
    solveBtn.hidden = true;
    if (!instant) {
      await wait(420);
      ctx.sfx("success");
      ctx.haptic([10, 40, 16]);
    }
    inner.classList.add("solved");
    eyebrow.textContent = c.solvedEyebrow;
    hint.textContent = "";
    if (!instant) {
      after.querySelectorAll("p, button").forEach((n, i) => n.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 900, delay: 700 + i * 320, easing: "cubic-bezier(.16,1,.3,1)", fill: "both" }));
    }
    ctx.done();
  }

  after.querySelector(".pz-again").addEventListener("click", () => {
    solved = false;
    inner.classList.remove("solved");
    eyebrow.textContent = c.eyebrow;
    hint.textContent = c.hint;
    solveBtn.hidden = false;
    solveBtn.disabled = false;
    slots = derangement();
    place();
    ctx.sfx("paper");
  }, { signal });

  if (ctx.state.get("solved")) {
    slots = [...Array(N).keys()];
    place(true);
    finish(true);
  } else {
    slots = [...Array(N).keys()];
    place(true);
    await wait(ctx.reduced ? 50 : 700);
    if (!ctx.isActive()) return;
    slots = derangement();
    place();
    solveBtn.disabled = false;
    ctx.sfx("paper");
  }
}
