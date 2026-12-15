/**
 * The public front door of /kanchi.
 *
 * Everything here is public: no names, no photos, no letters. The password is
 * checked by the server (api/kanchi/login), which sets an HttpOnly session
 * cookie; only then will /kanchi/app/* — her words, photos and music, kept
 * encrypted in the vault — be served.
 * If the session is valid but it isn't her birthday yet, a countdown shows
 * instead (the server enforces the lock too, so this is courtesy, not security).
 */
import { ashish, kanchi, props, svg } from "./art/characters.js";
import "./gate.css";

const gate = document.getElementById("gate");
const appRoot = document.getElementById("app");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

const WRONG = [
  "Hmm, that’s not it. Take your time.",
  "The guards politely shook their heads. One more try?",
  "Close! (Maybe. They won’t tell me either.)",
  "Not quite — but they like you already.",
];
let wrongCount = 0;

/* ---------------------------------------------------------------- guards -- */
function guards(mood) {
  const looks = {
    idle: { a: { arms: "hips", eyes: "dot" }, k: { arms: "down", eyes: "dot" } },
    typing: { a: { arms: "hips", eyes: "closed", mouth: "flat" }, k: { arms: "shy", eyes: "closed" } },
    peek: { a: { arms: "hips", eyes: "side", mouth: "o" }, k: { arms: "shy", eyes: "wink" } },
    nope: { a: { arms: "hips", eyes: "dot", mouth: "flat" }, k: { arms: "down", eyes: "side", mouth: "pout" } },
    yes: { a: { arms: "cheer", eyes: "happy", mouth: "grin" }, k: { arms: "cheer", eyes: "happy", mouth: "grin" } },
    wait: { a: { arms: "down", eyes: "closed" }, k: { arms: "down", eyes: "closed" } },
  }[mood];
  return `
    <div class="kg-guard kg-a">${svg(ashish({ ...looks.a }), { pad: 4 })}</div>
    <div class="kg-box" aria-hidden="true">${giftSvg()}</div>
    <div class="kg-guard kg-k">${svg(kanchi({ ...looks.k, flip: true }), { pad: 4 })}</div>`;
}

function giftSvg() {
  return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <rect x="14" y="48" width="92" height="64" rx="5" fill="#c9566b"/>
    <rect x="8" y="34" width="104" height="22" rx="4" fill="#d9687c"/>
    <rect x="53" y="34" width="14" height="78" fill="#f6e3c8"/>
    <rect x="14" y="56" width="92" height="5" fill="#000" opacity=".08"/>
    <path d="M60 34 C40 6 22 22 38 32 C46 36 56 35 60 34Z" fill="#f6e3c8"/>
    <path d="M60 34 C80 6 98 22 82 32 C74 36 64 35 60 34Z" fill="#efd5b2"/>
    <circle cx="60" cy="33" r="6" fill="#ead0a8"/>
    <g class="kg-tag"><path d="M88 66 l14 -8 l8 10 l-14 8z" fill="#fffaf0" stroke="#b98f6a" stroke-width=".8"/><g transform="translate(96 67)">${props.heart(4.5, "#b3263e")}</g></g>
  </svg>`;
}

function setGuards(mood) {
  const stage = gate.querySelector(".kg-stage");
  if (!stage || stage.dataset.mood === mood) return;
  stage.dataset.mood = mood;
  stage.innerHTML = guards(mood);
}

/* ---------------------------------------------------------------- screens -- */
function showLogin() {
  gate.dataset.state = "login";
  gate.innerHTML = `
    <div class="kg-card">
      <p class="kg-eyebrow">A private little corner</p>
      <h1 class="kg-title">Shhh…</h1>
      <p class="kg-lede">this little corner of the internet belongs to someone very special.</p>
      <div class="kg-stage" data-mood=""></div>
      <form class="kg-form" novalidate>
        <label class="kg-label" for="kg-pw">To enter, you’ll need our little secret.</label>
        <div class="kg-field">
          <input id="kg-pw" name="password" type="password" autocomplete="current-password"
            autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="200" required />
          <button type="button" class="kg-eye" aria-label="Show the secret" aria-pressed="false" aria-controls="kg-pw">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path class="o" d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle class="o" cx="12" cy="12" r="3"/><path class="x" d="M4 20 20 4"/></svg>
          </button>
        </div>
        <p class="kg-msg" role="status" aria-live="polite"></p>
        <button class="kg-go" type="submit"><span>Let me in</span></button>
      </form>
      <p class="kg-sign">handmade, slowly, by A.</p>
    </div>`;
  setGuards("idle");

  const form = gate.querySelector("form");
  const input = gate.querySelector("#kg-pw");
  const eye = gate.querySelector(".kg-eye");
  const msg = gate.querySelector(".kg-msg");
  const go = gate.querySelector(".kg-go");
  const mood = () => (input.type === "text" ? "peek" : input.value ? "typing" : "idle");

  input.addEventListener("focus", () => setGuards(input.type === "text" ? "peek" : "typing"));
  input.addEventListener("blur", () => setGuards(input.value ? mood() : "idle"));
  input.addEventListener("input", () => { msg.textContent = ""; gate.classList.remove("kg-shake"); setGuards(mood()); });
  eye.addEventListener("click", () => {
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    eye.setAttribute("aria-pressed", String(show));
    eye.setAttribute("aria-label", show ? "Hide the secret" : "Show the secret");
    setGuards(mood());
    input.focus({ preventScroll: true });
  });

  let busy = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    const password = input.value;
    if (!password.trim()) {
      msg.textContent = "Psst — the secret goes in the box.";
      input.focus();
      return;
    }
    busy = true;
    go.disabled = true;
    go.firstElementChild.textContent = "Checking…";
    msg.textContent = "";
    let res, body = {};
    try {
      res = await fetch("/api/kanchi/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      body = await res.json().catch(() => ({}));
    } catch {
      res = null;
    }
    busy = false;
    go.disabled = false;
    go.firstElementChild.textContent = "Let me in";

    if (res && res.ok && body.ok) {
      input.value = "";
      setGuards("yes");
      gate.classList.add("kg-yes");
      await pause(reduced ? 200 : 1100);
      return route();
    }
    if (res && res.status === 401) {
      msg.textContent = WRONG[wrongCount++ % WRONG.length];
      setGuards("nope");
      gate.classList.remove("kg-shake");
      void gate.offsetWidth;
      gate.classList.add("kg-shake");
      input.select();
      return;
    }
    if (res && res.status === 429) {
      const mins = Math.max(1, Math.ceil((Number(res.headers.get("Retry-After")) || body.retryAfter || 600) / 60));
      msg.textContent = `That’s a lot of guesses. The guards need a little nap — try again in about ${mins} minute${mins === 1 ? "" : "s"}.`;
      setGuards("wait");
      return;
    }
    msg.textContent = res
      ? "This little corner is resting right now. Please try again in a bit."
      : "Couldn’t reach it just now. Check your connection and try again.";
  });

  // don't pop the keyboard over the greeting on phones; do focus on desktop
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) input.focus({ preventScroll: true });
}

let tick = 0;
function showCountdown(session) {
  gate.dataset.state = "waiting";
  const offset = (session.now || Date.now()) - Date.now();
  gate.innerHTML = `
    <div class="kg-card">
      <p class="kg-eyebrow">You’re in. Almost.</p>
      <h1 class="kg-title">Not yet…</h1>
      <p class="kg-lede">Your surprise unwraps itself at midnight on ${fmtDay(session.unlockAt)}.</p>
      <div class="kg-stage" data-mood=""></div>
      <div class="kg-count" role="timer" aria-live="off">
        ${["days", "hours", "minutes", "seconds"].map((u) => `<div><b data-u="${u}">–</b><span>${u}</span></div>`).join("")}
      </div>
      <p class="kg-lede kg-small">Keep this page open and it’ll open on its own — or come back any time after.</p>
      <button type="button" class="kg-link" data-out>Not you? Sign out</button>
    </div>`;
  setGuards("wait");
  gate.querySelector("[data-out]").addEventListener("click", signOut);
  const cells = Object.fromEntries([...gate.querySelectorAll("[data-u]")].map((b) => [b.dataset.u, b]));
  clearInterval(tick);
  const update = () => {
    const left = Math.max(0, session.unlockAt - (Date.now() + offset));
    const s = Math.floor(left / 1000);
    cells.days.textContent = Math.floor(s / 86400);
    cells.hours.textContent = String(Math.floor((s % 86400) / 3600)).padStart(2, "0");
    cells.minutes.textContent = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    cells.seconds.textContent = String(s % 60).padStart(2, "0");
    if (left <= 0) {
      clearInterval(tick);
      setGuards("yes");
      // the server decides; give its clock a moment if ours ran ahead
      pause(1500).then(route);
    }
  };
  update();
  tick = setInterval(update, 1000);
}

function showProblem(text, retry = true) {
  gate.dataset.state = "problem";
  gate.innerHTML = `
    <div class="kg-card">
      <h1 class="kg-title">Oh no.</h1>
      <p class="kg-lede">${text}</p>
      ${retry ? '<button type="button" class="kg-go" data-retry><span>Try again</span></button>' : ""}
    </div>`;
  gate.querySelector("[data-retry]")?.addEventListener("click", route);
}

async function openExperience(session) {
  gate.dataset.state = "opening";
  gate.innerHTML = `<div class="kg-card kg-opening"><div class="kg-stage" data-mood=""></div><p class="kg-lede">Unwrapping…</p></div>`;
  setGuards("yes");
  try {
    // the experience is a lazy chunk of this page; its words and photos come
    // from /kanchi/app/data.json, which the server only answers after sign-in
    const mod = await import("./main.js");
    gate.classList.add("kg-gone");
    await pause(reduced ? 0 : 450);
    gate.remove();
    await mod.mount(appRoot, session);
  } catch (err) {
    console.error("[kanchi] could not open", err);
    // a stale or expired session is the usual cause; ask the server again
    const again = await getSession().catch(() => null);
    if (again && !again.authed) return showLogin();
    showProblem("Something got tangled while unwrapping. It’s not you — please try again.");
  }
}

/* ---------------------------------------------------------------- flow -- */
async function getSession() {
  const res = await fetch("/api/kanchi/session", { credentials: "same-origin", cache: "no-store" });
  if (!res.ok) throw new Error(`session ${res.status}`);
  return res.json();
}

async function route() {
  let session;
  try {
    session = await getSession();
  } catch {
    return showProblem("This little corner is resting right now. Please try again in a bit.");
  }
  if (!session.authed) return showLogin();
  if (session.locked) return showCountdown(session);
  return openExperience(session);
}

async function signOut() {
  await fetch("/api/kanchi/logout", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => {});
  clearInterval(tick);
  showLogin();
}

function fmtDay(ms) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(ms);
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

route();
