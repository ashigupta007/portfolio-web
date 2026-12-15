/**
 * 08 · Catch the hearts. A 25-second canvas game: hearts drift down, a little
 * wicker basket follows her finger (or the arrow keys). Every few catches a
 * note appears. Golden hearts count triple. There is no way to lose.
 */
import { h } from "../core/ui.js";
import css from "./hearts.css?inline";

export { css };

const GAME_MS = 25000;
const COLORS = ["#c23a58", "#d6455d", "#ef8b9b", "#a11f38", "#f2a7b5"];
const DISPLAY = '"Fraunces", "Iowan Old Style", Georgia, serif';

function heartPath(g, s) {
  // a heart centred on 0,0 spanning roughly ±s
  g.beginPath();
  g.moveTo(0, s * 0.62);
  g.bezierCurveTo(-s * 1.25, -s * 0.12, -s * 0.55, -s * 1.05, 0, -s * 0.42);
  g.bezierCurveTo(s * 0.55, -s * 1.05, s * 1.25, -s * 0.12, 0, s * 0.62);
  g.closePath();
}

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  const every = Number(c.every) || 5;
  const messages = c.messages || [];

  const canvas = h("canvas.ht-canvas", { "aria-hidden": "true" });
  const count = h("span.ht-count", { text: "0" });
  const hud = h("div.ht-hud", { "aria-hidden": "true" }, h("span.ht-score", { html: '<svg viewBox="-12 -12 24 24"><path d="M0 7 C-14 -3 -7 -13 0 -5.5 C7 -13 14 -3 0 7Z" fill="#c23a58"/></svg>' }, count), h("span.ht-time", {}, h("span.ht-timefill")));
  const note = h("p.ht-note", { role: "status", "aria-live": "polite" });
  const startBtn = h("button.k-btn.ht-start", { type: "button", text: c.start });
  const intro = h("div.ht-card.ht-intro", {}, h("p.k-body", { text: c.intro }), startBtn);
  const endText = h("p.ht-endtext");
  const againBtn = h("button.k-btn.ht-again", { type: "button", text: c.again });
  const end = h("div.ht-card.ht-end", { hidden: true }, endText, againBtn);
  const play = h("div.ht-play", { tabindex: "0", "aria-label": c.title }, canvas, hud, note, intro, end);
  el.append(h("div.scene-inner.ht", {},
    h("header.ht-head", {}, h("span.k-eyebrow", { text: c.eyebrow }), h("h2.k-title", { text: c.title })),
    play));

  const g = canvas.getContext("2d");
  let W = 0;
  let H = 0;
  let dpr = 1;
  const basket = { x: 0, tx: 0, w: 84, h: 46, squash: 0 };
  let hearts = [];
  let pops = [];
  let caught = 0;
  let pile = 0;
  let mode = "idle"; // idle | play | over
  let t0 = 0;
  let spawnAt = 0;
  let lastSfx = 0;
  let noteTimer = 0;
  let games = 0;
  const keys = { left: false, right: false };

  function size() {
    const r = play.getBoundingClientRect();
    if (!r.width || !r.height) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    basket.w = Math.max(70, Math.min(104, W * 0.24));
    basket.h = basket.w * 0.55;
    if (!basket.x) basket.x = basket.tx = W / 2;
    basket.x = Math.min(Math.max(basket.x, basket.w / 2), W - basket.w / 2);
  }
  size();
  ctx.onResize(size);

  const groundY = () => H - 14;

  function spawn(now) {
    const elapsed = now - t0;
    const gold = Math.random() < 0.07;
    const s = gold ? 15 : 10 + Math.random() * 7;
    hearts.push({
      x: s + Math.random() * (W - s * 2),
      y: -s * 2,
      s,
      vy: (ctx.reduced ? 90 : 120) + Math.random() * 60 + elapsed / 400,
      sway: Math.random() * Math.PI * 2,
      swayAmp: ctx.reduced ? 0 : 10 + Math.random() * 16,
      rot: (Math.random() - 0.5) * 0.5,
      color: gold ? "#e0b24f" : COLORS[(Math.random() * COLORS.length) | 0],
      gold,
      age: 0,
    });
  }

  function showNote(text) {
    note.textContent = text;
    note.classList.remove("on");
    void note.offsetWidth;
    note.classList.add("on");
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => note.classList.remove("on"), 2800);
  }

  function catchHeart(hh, now) {
    const before = caught;
    caught += hh.gold ? 3 : 1;
    pile = Math.min(9, pile + 1);
    count.textContent = String(caught);
    count.parentElement.animate([{ transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" });
    basket.squash = 1;
    pops.push({ x: hh.x, y: groundY() - basket.h - 8, text: hh.gold ? "+3" : "+1", life: 0, gold: hh.gold });
    if (now - lastSfx > 90) { ctx.sfx(hh.gold ? "sparkle" : "heart"); lastSfx = now; }
    ctx.haptic(hh.gold ? [8, 20, 8] : 6);
    const crossed = Math.floor(caught / every);
    if (crossed > Math.floor(before / every)) {
      const m = messages[Math.min(crossed, messages.length) - 1];
      if (m && crossed <= messages.length) showNote(m);
    }
  }

  function drawHeart(x, y, s, rot, color, glow) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    if (glow) { g.shadowColor = "rgba(240, 190, 90, .9)"; g.shadowBlur = 14; }
    heartPath(g, s);
    g.fillStyle = color;
    g.fill();
    g.shadowBlur = 0;
    g.globalAlpha = 0.35;
    g.beginPath();
    g.ellipse(-s * 0.42, -s * 0.38, s * 0.22, s * 0.13, -0.6, 0, Math.PI * 2);
    g.fillStyle = "#fff";
    g.fill();
    g.restore();
  }

  function drawBasket() {
    const { x, w } = basket;
    const sq = basket.squash;
    const hgt = basket.h * (1 - sq * 0.12);
    const top = groundY() - hgt;
    const bw = w * 0.76;
    g.save();
    // shadow
    g.fillStyle = "rgba(58,35,40,.12)";
    g.beginPath(); g.ellipse(x, groundY() + 4, w * 0.48, 5, 0, 0, Math.PI * 2); g.fill();
    // handle (behind)
    g.strokeStyle = "#a87a48"; g.lineWidth = 5; g.lineCap = "round";
    g.beginPath(); g.ellipse(x, top + 2, w * 0.42, hgt * 0.85, 0, Math.PI, 0); g.stroke();
    // little pile of caught hearts peeking out
    for (let i = 0; i < pile; i++) {
      const px = x + ((i % 5) - 2) * w * 0.15 + (i > 4 ? w * 0.07 : 0);
      const py = top - (i > 4 ? 9 : 3);
      drawHeart(px, py, 8, ((i * 37) % 10) / 20 - 0.25, COLORS[i % COLORS.length], false);
    }
    // body
    g.beginPath();
    g.moveTo(x - w / 2, top);
    g.lineTo(x + w / 2, top);
    g.lineTo(x + bw / 2, groundY());
    g.lineTo(x - bw / 2, groundY());
    g.closePath();
    g.fillStyle = "#cf9f68";
    g.fill();
    g.save();
    g.clip();
    g.strokeStyle = "rgba(140, 95, 50, .45)";
    g.lineWidth = 1.4;
    for (let yy = top + 7; yy < groundY(); yy += 7) { g.beginPath(); g.moveTo(x - w / 2, yy); g.lineTo(x + w / 2, yy); g.stroke(); }
    g.strokeStyle = "rgba(255, 236, 200, .35)";
    for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(x + (k * w) / 8, top); g.lineTo(x + (k * bw) / 8, groundY()); g.stroke(); }
    g.restore();
    // rim
    g.fillStyle = "#b5854f";
    g.beginPath();
    g.roundRect(x - w / 2 - 3, top - 4, w + 6, 8, 4);
    g.fill();
    // ribbon bow
    g.fillStyle = "#c23a58";
    const rx = x + w * 0.3;
    const ry = top + hgt * 0.42;
    g.beginPath(); g.ellipse(rx - 7, ry, 7, 4.5, -0.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(rx + 7, ry, 7, 4.5, 0.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#9d2340";
    g.beginPath(); g.arc(rx, ry, 3.2, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function frame(now, dt) {
    if (!W) return;
    const s = dt / 1000;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    if (keys.left) basket.tx -= 420 * s;
    if (keys.right) basket.tx += 420 * s;
    basket.tx = Math.min(Math.max(basket.tx, basket.w / 2), W - basket.w / 2);
    basket.x += (basket.tx - basket.x) * Math.min(1, s * 22);
    basket.squash = Math.max(0, basket.squash - s * 6);

    if (mode === "play") {
      const elapsed = now - t0;
      const left = Math.max(0, 1 - elapsed / GAME_MS);
      hud.querySelector(".ht-timefill").style.transform = `scaleX(${left})`;
      if (now >= spawnAt && elapsed < GAME_MS) {
        spawn(now);
        spawnAt = now + Math.max(330, 700 - elapsed / 60) * (0.7 + Math.random() * 0.6);
      }
      if (elapsed >= GAME_MS && (hearts.length === 0 || elapsed > GAME_MS + 1200)) finish();
    } else if (mode !== "play" && hearts.length < 4 && Math.random() < s * 1.2) {
      spawn(now);
      hearts[hearts.length - 1].vy = 50;
    }

    const mouthY = groundY() - basket.h;
    hearts = hearts.filter((hh) => {
      hh.age += s;
      hh.y += hh.vy * s;
      const x = hh.x + Math.sin(hh.sway + hh.age * 2.2) * hh.swayAmp;
      if (mode === "play" && hh.y + hh.s * 0.6 >= mouthY && hh.y - hh.s < mouthY + 14 && Math.abs(x - basket.x) < basket.w / 2 + hh.s * 0.4) {
        catchHeart({ ...hh, x }, now);
        return false;
      }
      if (hh.y - hh.s > H) return false;
      drawHeart(x, hh.y, hh.s, hh.rot + Math.sin(hh.age * 3) * 0.12, hh.color, hh.gold);
      return true;
    });

    drawBasket();

    pops = pops.filter((p) => {
      p.life += s;
      g.globalAlpha = Math.max(0, 1 - p.life / 0.8);
      g.fillStyle = p.gold ? "#b8862b" : "#9d2340";
      g.font = `italic 600 ${p.gold ? 20 : 17}px ${DISPLAY}`;
      g.textAlign = "center";
      g.fillText(p.text, p.x, p.y - p.life * 46);
      g.globalAlpha = 1;
      return p.life < 0.8;
    });
  }
  ctx.loop(frame);

  function begin() {
    ctx.audio.unlock?.();
    games += 1;
    mode = "play";
    caught = 0;
    pile = 0;
    count.textContent = "0";
    hearts = [];
    pops = [];
    t0 = performance.now();
    spawnAt = t0 + 400;
    intro.hidden = true;
    end.hidden = true;
    play.classList.add("playing");
    play.focus({ preventScroll: true });
    ctx.sfx("pop");
  }

  function finish() {
    mode = "over";
    play.classList.remove("playing");
    note.classList.remove("on");
    const best = Math.max(caught, ctx.state.get("best", 0));
    ctx.state.set("best", best);
    endText.replaceChildren(...String(c.end || "").split("{n}").flatMap((part, i) => (i ? [h("strong", { text: String(caught) }), part] : [part])));
    end.hidden = false;
    end.animate([{ opacity: 0, transform: "translate(-50%, calc(-50% + 12px)) scale(.98)" }, { opacity: 1, transform: "translate(-50%, -50%)" }], { duration: 600, easing: "cubic-bezier(.16,1,.3,1)" });
    ctx.sfx("success");
    if (games === 1) ctx.done();
  }

  startBtn.addEventListener("click", begin, { signal });
  againBtn.addEventListener("click", begin, { signal });

  const aim = (e) => {
    const r = play.getBoundingClientRect();
    basket.tx = e.clientX - r.left;
  };
  play.addEventListener("pointerdown", (e) => { if (mode === "play") { aim(e); play.setPointerCapture?.(e.pointerId); } }, { signal });
  play.addEventListener("pointermove", (e) => { if (mode === "play" && (e.pointerType === "mouse" || e.buttons || e.pressure)) aim(e); }, { signal });
  play.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { keys.left = true; e.preventDefault(); }
    if (e.key === "ArrowRight") { keys.right = true; e.preventDefault(); }
  }, { signal });
  play.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft") keys.left = false;
    if (e.key === "ArrowRight") keys.right = false;
  }, { signal });

  return () => clearTimeout(noteTimer);
}
