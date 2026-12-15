/**
 * 19 · Our little radio. A walnut tabletop set tuned to Kanchi FM. The music
 * is the synthesised music box (no recordings needed); real songs or a voice
 * note appear on the dial only if files are actually supplied in media.json.
 *
 * Volume: the audio core exposes sound on/off and a "duck" level, not a free
 * volume, so the knob has three detents — off (sound off, site-wide, the same
 * switch as the ♫ button), soft (music ducked) and full. Leaving the radio
 * restores full level and hands the music back to the chapter's lullaby.
 */
import { drag } from "../core/gesture.js";
import { esc, h } from "../core/ui.js";
import css from "./radio.css?inline";

export { css };

// loop lengths of the music-box pieces, in seconds (beats × 60 / bpm, from core/audio.js)
const BOX = { lullaby: (48 * 60) / 74, dream: (48 * 60) / 62, night: (64 * 60) / 56, birthday: (30 * 60) / 104 };
const LOOPS = { lullaby: true, dream: true, night: true, birthday: false };
const BEAT = { lullaby: 60 / 74, dream: 60 / 62, night: 60 / 56, birthday: 60 / 104 };
const KNOB = { off: -135, soft: 0, full: 135 };

const fmt = (s) => {
  if (!Number.isFinite(s)) return "–:––";
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

const ICON = {
  prev: '<path d="M6 5v14"/><path d="M19 5 9 12l10 7z" fill="currentColor"/>',
  next: '<path d="M18 5v14"/><path d="M5 5l10 7-10 7z" fill="currentColor"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
  pause: '<rect x="7" y="5.5" width="3.6" height="13" rx="1" fill="currentColor"/><rect x="13.4" y="5.5" width="3.6" height="13" rx="1" fill="currentColor"/>',
};
const ico = (k) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
const NOTE = '<svg viewBox="0 0 16 20" aria-hidden="true"><path d="M6 15.5V3l8-2v11.5" fill="none" stroke="currentColor" stroke-width="1.8"/><ellipse cx="4" cy="15.5" rx="3.2" ry="2.5" fill="currentColor"/><ellipse cx="12" cy="12.5" rx="3.2" ry="2.5" fill="currentColor"/></svg>';

export default async function mount(el, ctx) {
  const { c, audio, signal } = ctx;
  el.classList.add("scroll");

  /* ---------------------------------------------------------- programme */
  const tracks = Object.keys(BOX).map((id) => ({ id, kind: "box", title: c.tracks?.[id]?.title || id, side: (c.tracks?.[id]?.side || "Side A").slice(-1), dur: BOX[id] }));
  // real recordings only when they exist — never a placeholder
  for (const [i, a] of (ctx.media?.audio || []).entries()) {
    if (!a?.src) continue;
    const voice = a.kind === "voice";
    tracks.push({ id: `m${i}`, kind: voice ? "voice" : "song", title: a.title || (voice ? c.voiceTitle : c.songTitle), side: "B", src: a.src, dur: NaN });
  }
  const counts = {};
  for (const t of tracks) { counts[t.side] = (counts[t.side] || 0) + 1; t.code = `${t.side}${counts[t.side]}`; }

  /* --------------------------------------------------------------- build */
  const stationPos = (i) => (tracks.length === 1 ? 50 : 12 + (i * 76) / (tracks.length - 1));
  const ticks = Array.from({ length: 41 }, (_, i) => `<i style="left:${2.5 + i * 2.375}%" class="${i % 5 ? "" : "big"}"></i>`).join("");
  const marks = tracks.map((t, i) => `<b style="left:${stationPos(i)}%">${esc(t.code)}</b>`).join("");

  const root = h("div.rd", { html: `
    <header class="rd-head">
      <span class="k-eyebrow">${esc(c.eyebrow)}</span>
      <h2 class="k-title">${esc(c.title)}</h2>
    </header>
    <div class="rd-set">
      <div class="rd-antenna" aria-hidden="true"><i class="rod"></i><i class="tip"></i><span class="waves"><i></i><i></i><i></i></span></div>
      <div class="rd-notes" aria-hidden="true">${NOTE}${NOTE}${NOTE}</div>
      <div class="rd-cab">
        <div class="rd-face">
          <div class="rd-dial" aria-hidden="true"><div class="scale">${ticks}</div><div class="marks">${marks}</div><i class="needle"></i><i class="glass"></i></div>
          <div class="rd-mid">
            <div class="rd-grille" aria-hidden="true"><span class="cone"></span><i class="slat"></i><i class="slat"></i><i class="slat"></i><svg class="badge" viewBox="0 0 24 22"><path d="M12 20.5C3 14.6 1.5 9.6 3.2 6.2 5 2.6 9.6 2.4 12 5.8c2.4-3.4 7-3.2 8.8.4 1.7 3.4.2 8.4-8.8 14.3z"/></svg></div>
            <div class="rd-side">
              <div class="rd-brand"><span class="name">${esc(c.station)}</span><span class="freq">${esc(c.frequency)}</span></div>
              <div class="rd-status"><i class="lamp"></i><span class="txt"></span></div>
              <div class="rd-knob-wrap">
                <div class="rd-knob" role="slider" tabindex="0" aria-label="${esc(c.volume)}" aria-valuemin="0" aria-valuemax="2"><i class="cap"></i></div>
                <span class="rd-level"></span>
              </div>
            </div>
          </div>
          <div class="rd-now" aria-live="polite">
            <div class="rd-title"><span class="code"></span><span class="t"></span></div>
            <div class="rd-bar"><i></i></div>
            <div class="rd-time"><span class="el">0:00</span><span class="du"></span></div>
          </div>
        </div>
        <div class="rd-keys">
          <button class="rd-key prev" type="button" aria-label="${esc(c.prev)}">${ico("prev")}</button>
          <button class="rd-key play" type="button"></button>
          <button class="rd-key next" type="button" aria-label="${esc(c.next)}">${ico("next")}</button>
        </div>
      </div>
      <div class="rd-feet" aria-hidden="true"><i></i><i></i></div>
    </div>
    <section class="rd-prog">
      <h3>${esc(c.programme)}</h3>
      <ol>${tracks.map((t, i) => `<li><button type="button" data-i="${i}"><span class="code">${esc(t.code)}</span><span class="t">${esc(t.title)}</span><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="d">${t.kind === "box" ? fmt(t.dur) : ""}</span></button></li>`).join("")}</ol>
      <p class="rd-note">${esc(c.note)}</p>
    </section>` });
  el.append(root);

  const $ = (s) => root.querySelector(s);
  const set = $(".rd-set");
  const needle = $(".needle");
  const playBtn = $(".rd-key.play");
  const knob = $(".rd-knob");
  const bar = $(".rd-bar i");
  const elT = $(".rd-time .el");
  const duT = $(".rd-time .du");
  const rows = [...root.querySelectorAll(".rd-prog button")];

  /* --------------------------------------------------------------- state */
  let cur = 0;
  let playing = false;
  let t0 = performance.now();
  let mediaEl = null;
  let level = audio.soundOn() ? "full" : "off";
  let interacted = false;
  let stoppedByHer = false;

  function render() {
    const t = tracks[cur];
    set.classList.toggle("playing", playing && level !== "off");
    set.style.setProperty("--beat", `${(BEAT[t.id] || 0.8).toFixed(3)}s`);
    needle.style.left = `${stationPos(cur)}%`;
    $(".rd-title .code").textContent = t.code;
    $(".rd-title .t").textContent = t.title;
    duT.textContent = fmt(t.dur);
    $(".rd-status .txt").textContent = playing && level !== "off" ? c.onAir : c.offAir;
    playBtn.innerHTML = ico(playing ? "pause" : "play");
    playBtn.setAttribute("aria-label", playing ? c.pause : c.play);
    playBtn.setAttribute("aria-pressed", String(playing));
    rows.forEach((r, i) => { r.classList.toggle("on", i === cur); r.setAttribute("aria-current", i === cur ? "true" : "false"); });
    const li = ["off", "soft", "full"].indexOf(level);
    knob.style.setProperty("--a", `${KNOB[level]}deg`);
    knob.setAttribute("aria-valuenow", String(li));
    knob.setAttribute("aria-valuetext", c.volumeLevels?.[li] || level);
    $(".rd-level").textContent = c.volumeLevels?.[li] || level;
  }

  function touch() {
    if (interacted) return;
    interacted = true;
    ctx.done();
  }

  function ensureSound() {
    audio.unlock();
    if (!audio.soundOn()) {
      audio.setSound(true);
      audio.duck(false);
      level = "full";
      ctx.toast(c.soundWasOff);
    }
  }

  function start() {
    const t = tracks[cur];
    ensureSound();
    if (t.kind === "box") {
      if (mediaEl) { const m = mediaEl; mediaEl = null; m.pause(); }
      audio.play(t.id, { ambient: false });
    } else {
      const el2 = audio.playMedia(t.src, {
        voice: t.kind === "voice",
        onEnd: () => {
          if (mediaEl !== el2) return;
          // after a recording, the radio drifts back to the lullaby
          mediaEl = null;
          cur = 0;
          audio.play("lullaby", { ambient: false });
          t0 = performance.now();
          render();
        },
      });
      mediaEl = el2;
      el2.addEventListener("loadedmetadata", () => { t.dur = el2.duration; render(); }, { once: true });
    }
    playing = true;
    t0 = performance.now();
    render();
  }

  function stop() {
    stoppedByHer = true;
    if (mediaEl) { const m = mediaEl; mediaEl = null; m.pause(); }
    audio.stopMusic(0.8);
    playing = false;
    render();
  }

  function tune(i, { sound = true } = {}) {
    const n = (i + tracks.length) % tracks.length;
    if (n === cur && playing) return;
    cur = n;
    touch();
    if (sound) { ctx.sfx("slide"); ctx.haptic(6); }
    needle.classList.remove("wobble");
    void needle.offsetWidth;
    needle.classList.add("wobble");
    start();
  }

  playBtn.addEventListener("click", () => { touch(); ctx.sfx("tap"); if (playing) stop(); else start(); }, { signal });
  $(".rd-key.prev").addEventListener("click", () => tune(cur - 1), { signal });
  $(".rd-key.next").addEventListener("click", () => tune(cur + 1), { signal });
  rows.forEach((r) => r.addEventListener("click", () => tune(+r.dataset.i), { signal }));
  $(".rd-dial").addEventListener("click", (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    let best = 0;
    tracks.forEach((_, i) => { if (Math.abs(stationPos(i) - x) < Math.abs(stationPos(best) - x)) best = i; });
    tune(best);
  }, { signal });

  /* -------------------------------------------------------------- volume */
  const LEVELS = ["off", "soft", "full"];
  function setLevel(l) {
    if (l === level) return;
    level = l;
    touch();
    audio.unlock();
    if (l === "off") audio.setSound(false);
    else { audio.setSound(true); audio.duck(l === "soft"); }
    if (mediaEl) mediaEl.volume = l === "soft" ? 0.35 : 1;
    ctx.sfx("tick");
    ctx.haptic(5);
    render();
  }
  knob.addEventListener("keydown", (e) => {
    const i = LEVELS.indexOf(level);
    if (["ArrowUp", "ArrowRight"].includes(e.key)) { e.preventDefault(); setLevel(LEVELS[Math.min(2, i + 1)]); }
    if (["ArrowDown", "ArrowLeft"].includes(e.key)) { e.preventDefault(); setLevel(LEVELS[Math.max(0, i - 1)]); }
  }, { signal });
  let dragged = false;
  let startAngle = 0;
  drag(knob, {
    signal,
    onStart: () => { dragged = false; startAngle = KNOB[level]; knob.classList.add("held"); },
    onMove: (p) => {
      const dx = p.dx ?? 0;
      const dy = p.dy ?? 0;
      if (Math.abs(dx) + Math.abs(dy) < 6) return;
      dragged = true;
      const a = Math.max(-135, Math.min(135, startAngle + (dx - dy) * 1.6));
      knob.style.setProperty("--a", `${a}deg`);
      const l = a < -68 ? "off" : a > 68 ? "full" : "soft";
      if (l !== level) setLevel(l);
      knob.style.setProperty("--a", `${a}deg`);
    },
    onEnd: () => { knob.classList.remove("held"); render(); },
  });
  knob.addEventListener("click", () => {
    if (dragged) return;
    // a tap turns it down a notch (full → soft → off), then back up to full
    setLevel(LEVELS[(LEVELS.indexOf(level) + 2) % 3]);
  }, { signal });

  /* ------------------------------------------------------------ progress */
  let lastSec = -1;
  ctx.loop(() => {
    // follow the ♫ button in the top bar
    const on = audio.soundOn();
    if (!on && level !== "off") { level = "off"; render(); }
    if (on && level === "off") { level = "full"; audio.duck(false); render(); }
    const t = tracks[cur];
    let e = 0;
    let k = 0;
    if (!playing) { k = 0; e = 0; }
    else if (mediaEl) { e = mediaEl.currentTime || 0; k = mediaEl.duration ? e / mediaEl.duration : 0; }
    else {
      const raw = (performance.now() - t0) / 1000;
      if (LOOPS[t.id]) e = raw % t.dur;
      else e = Math.min(raw, t.dur);
      k = e / t.dur;
      if (!LOOPS[t.id] && raw > t.dur + 1.2) {
        // the birthday song plays once; then the station drifts back to the lullaby
        cur = 0;
        audio.play("lullaby", { ambient: false });
        t0 = performance.now();
        render();
      }
    }
    bar.style.transform = `scaleX(${k.toFixed(4)})`;
    const s = Math.floor(e);
    if (s !== lastSec) { lastSec = s; elT.textContent = fmt(e); }
  });

  /* ------------------------------------------------------------ opening */
  // if the chapter's lullaby is already on, the radio simply shows it on air
  if (audio.soundOn() && audio.isUnlocked()) {
    playing = true;
    audio.play("lullaby", { ambient: false });
  }
  // The first touch anywhere unlocks audio and the chapter's lullaby starts by
  // itself; once that tap's own click has been handled, show it on air.
  const off = audio.onUnlock(() => ctx.later(() => {
    if (!playing && !stoppedByHer && audio.soundOn()) { playing = true; t0 = performance.now(); audio.play("lullaby", { ambient: false }); render(); }
  }, 450));
  render();
  ctx.later(() => { if (!interacted) ctx.done(); }, 5000);

  return () => {
    off?.();
    if (mediaEl) { const m = mediaEl; mediaEl = null; m.pause(); audio.stopAllMedia(); }
    if (level === "soft") audio.duck(false);
    // hand the music back to the chapter's ambient lullaby
    audio.play("lullaby");
  };
}
