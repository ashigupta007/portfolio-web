import "./build.css";
import { reduceMotion } from "../core/motion.js";
import { Agent, Cancelled, Clock, EASE, Layer, Token, clamp, h, hash, rng } from "./engine.js";
import { effects, prepare, splitText } from "./effects.js";
import { definePlan } from "./plan.js";

/* ============================================================
   AI BUILD — ORCHESTRATOR

   The page is registered as construction *units* (the layers the
   status pill counts). Each unit carries a short chain of tasks —
   frame, type, place, refine, verify — owned by one of six agent
   roles. Units are grouped into *scenes*: the hero builds at once;
   every other section builds as it scrolls into view, and a scene
   the visitor scrolls past is finished instantly.

   Agents claim the first ready task for their role (dependencies
   done, target on screen), perform it, and go back for more. When
   a role has nothing left to do its cursor leaves the canvas.

   Finishing a unit restores every inline style and text node it
   touched, so the end state is the original DOM, not a copy of it.
   ============================================================ */

const AGENTS = [
  { role: "layout", name: "Layout", color: "#8fb3cf", enter: [-0.04, 0.2] },
  { role: "type", name: "Typography", color: "#d9bf94", enter: [-0.04, 0.55] },
  { role: "copy", name: "Copy", color: "#a9c4a0", enter: [0.22, 1.06] },
  { role: "component", name: "Components", color: "#d99c84", enter: [1.04, 0.62] },
  { role: "style", name: "Style", color: "#b6a3dc", enter: [1.04, 0.14] },
  { role: "qa", name: "QA", color: "#86cdb8", enter: [0.84, 1.06] },
];

const ROLE_OF = {
  frame: "layout", grid: "layout", type: "type", place: "component", chips: "component",
  refine: "style", atmosphere: "style", inspect: "qa", align: "qa", verify: "qa",
};
const STATUS_OF = {
  frame: "Designing layout", grid: "Designing layout", type: "Adding content",
  place: "Placing components", chips: "Placing components", refine: "Refining styles",
  atmosphere: "Refining styles", inspect: "Validating design", align: "Validating design",
  verify: "Validating design",
};
const NON_COUNTING = new Set(["inspect", "verify", "grid"]);
const SCROLL_KEYS = new Set(["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "]);
const STORAGE_KEY = "bx:v1";

const isRendered = (el) => !!el && el.isConnected && el.getClientRects().length > 0;

/* ------------------------------------------------------------
   Model
   ------------------------------------------------------------ */
class Unit {
  constructor(scene, el, name) {
    this.scene = scene;
    this.el = el;
    this.name = name;
    this.tasks = [];
    this.state = "pending"; // pending | active | done
    this.touched = new Map();
    this.restores = [];
    this.childEls = [];
    this.prepared = false;
    this.key = false;
  }

  /** Write an inline style, remembering exactly what was there before. */
  touch(el, prop, value) {
    let rec = this.touched.get(el);
    if (!rec) {
      rec = { hadStyle: el.hasAttribute("style"), attr: el.getAttribute("style"), props: new Map() };
      this.touched.set(el, rec);
      if (el !== this.el) el.setAttribute("data-bx-t", "");
    }
    if (!rec.props.has(prop)) {
      rec.props.set(prop, [el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)]);
    }
    el.style.setProperty(prop, value);
  }

  untouch(el, prop) {
    const rec = this.touched.get(el);
    const orig = rec?.props.get(prop);
    if (!orig) return;
    if (orig[0]) el.style.setProperty(prop, orig[0], orig[1]);
    else el.style.removeProperty(prop);
    rec.props.delete(prop);
    if (!rec.hadStyle && el.getAttribute("style") === "") el.removeAttribute("style");
  }

  restore() {
    for (const [el, rec] of this.touched) {
      for (const prop of [...rec.props.keys()]) this.untouch(el, prop);
      if (!rec.hadStyle && el.getAttribute("style") === "") el.removeAttribute("style");
      // CSSOM re-serialises the attribute ("--i:0" → "--i: 0;"); put the original
      // text back verbatim unless something else changed the element meanwhile
      if (rec.hadStyle && el.getAttribute("style") !== rec.attr) {
        const probe = document.createElement("i");
        probe.setAttribute("style", rec.attr);
        if (probe.style.cssText === el.style.cssText) el.setAttribute("style", rec.attr);
      }
      el.removeAttribute("data-bx-t");
    }
    this.touched.clear();
    for (const r of this.restores.splice(0)) r();
  }
}

class Task {
  constructor(scene, unit, kind, el, opts = {}) {
    this.scene = scene;
    this.unit = unit;
    this.kind = kind;
    this.el = el;
    this.opts = opts;
    this.role = opts.role || ROLE_OF[kind];
    this.counts = !!unit && !NON_COUNTING.has(kind);
    this.deps = new Set();
    this.state = "queued"; // queued | running | done
    this.id = `${scene.name}/${unit?.name ?? kind}/${scene.tasks.length}`;
  }
}

/** Fluent builder returned by every plan call; chains tasks onto one unit. */
class UnitBuilder {
  constructor(scene, unit) {
    this.scene = scene;
    this.unit = unit;
  }
  get first() { return this.unit.tasks[0]; }
  add(kind, opts = {}) {
    const el = opts.el || this.unit.el;
    if (opts.el && !isRendered(opts.el)) return this;
    const t = this.scene.addTask(new Task(this.scene, this.unit, kind, el, opts));
    const prev = this.unit.tasks.at(-1);
    if (prev) t.deps.add(prev);
    this.unit.tasks.push(t);
    return this;
  }
  frame(o) { return this.add("frame", o); }
  type(o = {}) { return this.add("type", { mode: "char", ...o }); }
  copy(o = {}) { return this.add("type", { mode: "word", role: "copy", ...o }); }
  place(o) { return this.add("place", o); }
  chips(o) { return this.add("chips", o); }
  refine(o) { return this.add("refine", o); }
  inspect(o) { return this.add("inspect", o); }
  align(o) { return this.add("align", o); }
  atmosphere(o) { return this.add("atmosphere", o); }
  key() { this.unit.key = true; return this; }
  after(...others) {
    for (const o of others) {
      const dep = o?.first;
      if (dep && this.first && dep !== this.first) this.first.deps.add(dep);
    }
    return this;
  }
}

/** A no-op stand-in for elements that aren't rendered at this breakpoint. */
const NOOP = new Proxy({}, { get: (_, k) => (k === "first" ? null : () => NOOP) });

class Scene {
  constructor(director, name, region, opts = {}) {
    this.d = director;
    this.name = name;
    this.region = region;
    this.opts = opts;
    this.speed = opts.speed ?? 3.4;
    this.rush = 1;
    this.units = [];
    this.tasks = [];
    this.state = "idle"; // idle | active | done
    this.ghosts = new Set();
    this.trackers = new Set();
  }

  addTask(t) { this.tasks.push(t); return t; }

  unit(el, name) {
    if (!isRendered(el) || el.hasAttribute("data-bx")) return NOOP;
    const u = new Unit(this, el, name);
    this.units.push(u);
    this.d.units.push(u);
    el.setAttribute("data-bx", "pending");
    return new UnitBuilder(this, u);
  }

  frame(el, name, o) { return this.unit(el, name).frame({ name, ...o }); }
  type(el, o = {}) { return this.unit(el, o.name || "Text").type(o); }
  copy(el, o = {}) { return this.unit(el, o.name || "Copy").copy(o); }
  place(el, o = {}) { return this.unit(el, o.name || "Component").place(o); }
  chips(el, o = {}) { return this.unit(el, o.name || "Tags").chips(o); }
  atmosphere(el) { return this.unit(el, "Atmosphere").atmosphere(); }
  grid(el, o = {}) {
    if (!isRendered(el)) return NOOP;
    const t = this.addTask(new Task(this, null, "grid", el, o));
    return { first: t };
  }

  keyEls() {
    const keys = this.units.filter((u) => u.key);
    return (keys.length ? keys : this.units.filter((u) => u.tasks.some((t) => t.kind === "type")))
      .map((u) => u.el)
      .filter(isRendered);
  }
}

/* ------------------------------------------------------------
   Per-task context handed to every effect
   ------------------------------------------------------------ */
function fadeRemove(node, ms = 220) {
  node.classList.add("is-leaving");
  setTimeout(() => node.remove(), ms);
}

class Ctx {
  constructor(d, agent, task, token) {
    this.d = d;
    this.agent = agent;
    this.task = task;
    this.token = token;
    this.compact = d.compact;
    this.rand = rng(hash(task.id || "ctx"));
    this.boxes = new Set();
    this.nodes = new Set();
    this.cleanups = [];
  }
  tween(dur, fn, ease) { return this.d.clock.tween(this.token, dur, fn, ease); }
  wait(ms) { return this.tween(ms, null, EASE.linear); }
  box(color = this.agent.color, cls) { const b = this.d.layer.box(color, cls); this.boxes.add(b); return b; }
  node(cls, color, text) { const n = this.d.layer.node(cls, color, text); this.nodes.add(n); return n; }
  ghost(box) {
    this.boxes.delete(box);
    box.mode("is-ghost");
    if (this.task.scene?.state === "active") this.task.scene.ghosts.add(box);
    else box.remove(240);
  }
  ghostNode(n) {
    this.nodes.delete(n);
    this.task.scene?.ghosts.add({ remove: (ms) => fadeRemove(n, ms) });
    return n;
  }
  track(fn) { this.task.scene?.trackers.add(fn); }
  set(el, prop, value) { this.task.unit?.touch(el, prop, value); }
  unset(el, prop) { this.task.unit?.untouch(el, prop); }
  reveal() { if (this.task.unit) this.d.reveal(this.task.unit); }
  split(el, mode) {
    const u = this.task.unit;
    const s = splitText(el, mode, (p) => u.childEls.some((c) => c.contains(p)));
    u.restores.push(s.restore);
    return s;
  }
  onCleanup(fn) { this.cleanups.push(fn); }
  visible(el) { return this.d.visible(el); }
  builtNeighbours(el) {
    return this.task.scene.units
      .filter((u) => u.state === "done" && u.el !== el && !u.el.contains(el) && !el.contains(u.el) && isRendered(u.el))
      .map((u) => u.el);
  }
  cleanup() {
    for (const b of this.boxes) b.remove(220);
    for (const n of this.nodes) fadeRemove(n);
    for (const fn of this.cleanups) fn();
  }
}

/* ------------------------------------------------------------
   Director
   ------------------------------------------------------------ */
class Director {
  constructor({ speed = 1, onChange, onDone }) {
    this.speed = speed;
    this.onChange = onChange;
    this.onDone = onDone;
    this.compact = window.matchMedia("(max-width: 699px)").matches;
    this.clock = new Clock();
    this.clock.onError = (err) => this.fail(err);
    this.layer = new Layer();
    this.base = new Token(() => this.speed);
    this.scenes = [];
    this.units = [];
    this.active = [];
    this.doneCount = 0;
    this.trace = [];
    this.status = "Initializing agents";
    this.running = false;
    this.finished = false;
    this.autoscroll = true;       // the camera follows the build until the visitor takes over
    this.userTookOver = false;
    this.moving = null;
    this.agents = AGENTS.map((def, i) => new Agent(def, this.layer, i));
    this.clock.post.add(() => {
      this.layer.sync();
      for (const s of this.active) for (const fn of s.trackers) fn();
      for (const a of this.agents) a.render();
    });
  }

  scene(name, region, opts) {
    const s = new Scene(this, name, region, opts);
    this.scenes.push(s);
    return s;
  }

  /** Close the plan: implicit parent → child dependencies and QA sign-offs. */
  seal() {
    for (const s of this.scenes) {
      for (const u of s.units) {
        u.childEls = s.units.filter((o) => o !== u && u.el.contains(o.el)).map((o) => o.el);
        const parent = s.units
          .filter((o) => o !== u && o.el.contains(u.el))
          .sort((a, b) => (a.el.contains(b.el) ? 1 : -1))[0];
        if (parent?.tasks[0] && u.tasks[0]) u.tasks[0].deps.add(parent.tasks[0]);
      }
      const wantsVerify = s.opts.verify ?? s.units.length >= 4;
      if (wantsVerify && s.units.length) {
        const t = new Task(s, null, "verify", s.opts.verifyEl || s.region, { hold: s.opts.signoff });
        t.isVerify = true;
        s.addTask(t);
      }
    }
    this.scenes = this.scenes.filter((s) => s.tasks.length);
  }

  start() {
    this.running = true;
    this.clock.start();
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    for (const a of this.agents) {
      a.x = a.enter[0] * vw;
      a.y = a.enter[1] * vh;
      a.render();
    }

    // activate when a section is well into view; finish when it's fully gone
    this.enterIO = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) this.activate(this.sceneOf(e.target));
    }, { rootMargin: "0px 0px -18% 0px" });
    this.leaveIO = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const s = this.sceneOf(e.target);
        if (!e.isIntersecting && s?.state === "active") this.finishScene(s, true);
      }
    });
    for (const s of this.scenes) {
      if (s.opts.immediate) this.activate(s);
      this.enterIO.observe(s.region);
      this.leaveIO.observe(s.region);
    }

    this.watchdog = setInterval(() => {
      for (const s of this.active) {
        for (const t of s.tasks) {
          if (t.state === "running" && this.clock.now - t.startedAt > 20000) {
            this.fail(new Error(`task stalled: ${t.id}`));
            return;
          }
        }
      }
    }, 2000);

    this.agents.forEach((a) => this.loop(a));
    this.bindTakeover();
    this.camera();
    this.emit();
  }

  /* ---------- camera: when a section is done, glide to the next ---------- */

  bindTakeover() {
    const take = () => this.takeover();
    const keys = (e) => { if (SCROLL_KEYS.has(e.key)) take(); };
    const opts = { passive: true };
    window.addEventListener("wheel", take, opts);
    window.addEventListener("touchstart", take, opts);
    window.addEventListener("pointerdown", take, opts);
    window.addEventListener("keydown", keys);
    this.unbindTakeover = () => {
      window.removeEventListener("wheel", take, opts);
      window.removeEventListener("touchstart", take, opts);
      window.removeEventListener("pointerdown", take, opts);
      window.removeEventListener("keydown", keys);
    };
  }

  /** The visitor scrolled or clicked: they drive from here on; sections build as they arrive. */
  takeover() {
    if (!this.running || this.userTookOver) return;
    this.userTookOver = true;
    this.scrollToken?.cancel();
    this.moving = null;
    this.emit();
  }

  async camera() {
    const STEP = 120;
    let quiet = 0;
    let hops = 0;
    try {
      while (this.running && !this.userTookOver) {
        await this.clock.tween(this.base, STEP, null, EASE.linear);
        if (this.active.some((s) => s.tasks.some((t) => t.state === "queued" && this.ready(t)))) {
          quiet = 0;
          continue;
        }
        const stop = this.nextStop();
        // work just below the fold of this section: a small nudge, even mid-task
        if (stop?.nudge && Math.abs(stop.y - window.scrollY) < window.innerHeight * 0.22) {
          await this.glide(stop);
          quiet = 0;
          continue;
        }
        if (this.agents.some((a) => a.state === "busy")) { quiet = 0; continue; }
        quiet += STEP;
        // a beat to take in the finished section — longer after the hero
        if (quiet < (hops === 0 ? 800 : 380)) continue;
        if (!stop) continue;
        await this.glide(stop);
        hops++;
        quiet = 0;
      }
    } catch (err) {
      if (!(err instanceof Cancelled)) this.fail(err);
    }
  }

  /** Where the camera should go: unbuilt work below the fold here, else the next section down. */
  nextStop() {
    for (const s of this.active) {
      for (const t of s.tasks) {
        if (t.state !== "queued" || !t.el || !isRendered(t.el) || this.visible(t.el)) continue;
        const stop = this.stopFor(t.el, "reveal");
        if (stop) return { ...stop, label: s.name, nudge: true };
      }
    }
    for (const s of this.scenes) {
      if (s.state !== "idle") continue;
      const stop = this.stopFor(s.region, s.region.matches(".phil-panel") ? "cover" : "section");
      if (stop) return { ...stop, label: s.name };
      // can't scroll any further (end of page) but it's on screen: just start it
      if (this.visible(s.region)) { this.activate(s); return null; }
    }
    return null;
  }

  stopFor(el, how) {
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const r = el.getBoundingClientRect();
    let dy;
    if (how === "cover") dy = r.top;
    else if (how === "reveal" && r.height < vh * 0.6 && r.top > 0) dy = r.bottom + 48 - vh; // just enough
    else dy = r.top - vh * (how === "reveal" ? 0.2 : 0.14);

    let scroller = null, dx = 0;
    const pinned = el.closest(".timeline-outer:not(.is-static)");
    if (pinned && (r.left >= vw || r.right <= 0)) {
      // the pinned timeline turns vertical scroll into horizontal travel, 1:1
      dy = Math.max(0, pinned.getBoundingClientRect().top) + (r.left + r.width / 2 - vw / 2);
    } else {
      const sc = el.closest(".timeline-viewport");
      if (sc && (r.left >= vw - 8 || r.right <= 8)) {
        scroller = sc;
        dx = r.left - sc.getBoundingClientRect().left - parseFloat(getComputedStyle(sc).paddingLeft || 0) - 20;
      }
    }
    const maxY = document.documentElement.scrollHeight - vh;
    const y = clamp(window.scrollY + dy, 0, maxY);
    if (Math.abs(y - window.scrollY) < 6 && !scroller) return null;
    return { y, scroller, dx };
  }

  async glide(stop) {
    this.moving = stop.label;
    this.emit();
    const y0 = window.scrollY, y1 = stop.y;
    const x0 = stop.scroller?.scrollLeft ?? 0, x1 = x0 + stop.dx;
    const dist = Math.abs(y1 - y0) + Math.abs(x1 - x0);
    const token = (this.scrollToken = new Token(() => this.speed));
    let expect = y0;
    try {
      await this.clock.tween(token, clamp(440 + dist * 0.3, 520, 1300), (g) => {
        // someone grabbed the scrollbar mid-glide: hand over immediately
        if (Math.abs(window.scrollY - expect) > 3) { this.takeover(); return; }
        expect = Math.round(y0 + (y1 - y0) * g);
        window.scrollTo({ top: expect, behavior: "instant" });
        stop.scroller?.scrollTo({ left: x0 + (x1 - x0) * g, behavior: "instant" });
      }, EASE.inout);
    } catch (err) {
      if (!(err instanceof Cancelled)) throw err;
    }
    this.moving = null;
    this.emit();
  }

  sceneOf(region) { return this.scenes.find((s) => s.region === region); }

  activate(s) {
    if (!s || s.state !== "idle" || !this.running) return;
    s.state = "active";
    this.active.push(s);
    // three scenes build at once at most; older ones hurry, a fourth retires the oldest
    while (this.active.length > 3) this.finishScene(this.active[0], true);
    this.active.forEach((a, i) => { a.rush = i < this.active.length - 1 ? 2.6 : 1; });
    this.emit();
  }

  rate(scene) { return this.speed * (scene ? scene.speed * scene.rush : 1); }

  visible(el) {
    const r = el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    return r.bottom > 24 && r.top < vh - 24 && r.right > 0 && r.left < vw;
  }

  ready(t) {
    for (const d of t.deps) if (d.state !== "done") return false;
    if (t.isVerify) {
      // sign off once everything on screen is built; off-screen work can follow
      return t.scene.tasks.every((o) => o === t || o.state === "done" || (o.state === "queued" && !this.visible(o.el)))
        && t.scene.tasks.some((o) => o !== t && o.state === "done");
    }
    return !t.el || t.kind === "atmosphere" || !isRendered(t.el) || this.visible(t.el);
  }

  claim(agent) {
    for (const s of this.active) {
      for (const t of s.tasks) {
        if (t.state === "queued" && t.role === agent.role && this.ready(t)) return t;
      }
    }
    return null;
  }

  nextQueued(role) {
    for (const s of this.active) for (const t of s.tasks) if (t.state === "queued" && t.role === role) return t;
    return null;
  }

  async loop(agent) {
    try {
      while (this.running) {
        const t = this.claim(agent);
        if (t) await this.perform(agent, t);
        else await this.idle(agent);
      }
    } catch (err) {
      if (!(err instanceof Cancelled)) this.fail(err);
    }
  }

  async perform(agent, t) {
    t.state = "running";
    t.startedAt = this.clock.now;
    agent.state = "busy";
    agent.show(true);
    this.status = STATUS_OF[t.kind];
    this.emit();
    const token = (t.token = new Token(() => this.rate(t.scene)));
    const ctx = new Ctx(this, agent, t, token);
    try {
      if (t.unit) this.prepareUnit(t.unit);
      if (t.el && !isRendered(t.el)) ctx.reveal();
      else await effects[t.kind](ctx, t.el, t.opts);
    } catch (err) {
      if (!(err instanceof Cancelled)) throw err;
    } finally {
      ctx.cleanup();
      agent.up();
    }
    if (t.state === "running") this.complete(t);
  }

  async idle(agent) {
    if (agent.state === "busy") {
      agent.state = "idle";
      agent.idleSince = this.clock.now;
      agent.say("");
      agent.mode("arrow");
      this.emit();
    }
    const next = this.nextQueued(agent.role);
    const ctx = new Ctx(this, agent, { id: `idle/${agent.role}/${Math.round(this.clock.now)}` }, this.base);
    if (next?.el && isRendered(next.el) && this.visible(next.el)) {
      // wait near the work that's coming, like a colleague hovering for a handoff
      const r = next.el.getBoundingClientRect();
      const vw = document.documentElement.clientWidth, vh = window.innerHeight;
      const spot = {
        x: clamp(r.left - 26 + agent.index * 9, 18, vw - 120),
        y: clamp(r.top + Math.min(r.height * 0.5, 48) + 34 + agent.index * 7, 30, vh - 90),
      };
      if (agent.state === "away" || Math.hypot(spot.x - agent.x, spot.y - agent.y) > 180) {
        agent.state = "idle";
        agent.show(true);
        this.emit();
        await agent.moveTo(ctx, () => spot, { speed: 0.85 });
        return;
      }
    } else if (agent.visible && !next && this.clock.now - agent.idleSince > 700) {
      await this.leave(agent, ctx);
      return;
    }
    await this.clock.tween(this.base, 120, null, EASE.linear);
  }

  async leave(agent, ctx) {
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const exits = [
      { x: -50, y: agent.y }, { x: vw + 50, y: agent.y },
      { x: agent.x, y: vh + 60 }, { x: agent.x, y: -50 },
    ];
    const exit = exits.sort((a, b) => Math.hypot(a.x - agent.x, a.y - agent.y) - Math.hypot(b.x - agent.x, b.y - agent.y))[0];
    agent.say("");
    await agent.moveTo(ctx, () => exit, { speed: 1.1 });
    agent.show(false);
    agent.state = "away";
    this.emit();
  }

  prepareUnit(u) {
    if (u.prepared) return;
    u.prepared = true;
    for (const t of u.tasks) {
      const p = prepare[t.kind];
      if (p && isRendered(t.el)) p(new Ctx(this, null, t, this.base), t.el, t.opts);
    }
  }

  /** The unit becomes visible: its reveal wrappers go to their resolved state. */
  reveal(u) {
    if (u.state !== "pending") return;
    this.settleReveal(u);
    u.el.setAttribute("data-bx", "active");
    u.state = "active";
  }

  settleReveal(u) {
    const targets = [];
    if (u.el.matches("[data-reveal], [data-split]")) targets.push(u.el);
    for (let p = u.el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (p.matches("[data-reveal]")) targets.push(p);
    }
    for (const t of targets) {
      if (t.classList.contains("in-view")) continue;
      // jump straight to the resolved state — the agents are the entrance now
      t.classList.add("bx-frozen");
      t.classList.add("in-view");
      void getComputedStyle(t).opacity;
      t.classList.remove("bx-frozen");
    }
  }

  finalize(u, reveal) {
    if (u.state === "done") return;
    if (reveal) this.settleReveal(u);
    u.restore();
    u.el.removeAttribute("data-bx");
    u.state = "done";
    this.doneCount++;
  }

  complete(t) {
    t.state = "done";
    this.trace.push({ id: t.id, role: t.role, kind: t.kind, start: Math.round(t.startedAt), end: Math.round(this.clock.now) });
    const u = t.unit;
    if (u && u.state !== "done" && u.tasks.every((o) => !o.counts || o.state === "done")) {
      if (u.state === "pending") this.reveal(u);
      this.finalize(u, true);
    }
    const s = t.scene;
    if (s.state === "active" && s.tasks.every((o) => o.state === "done")) this.closeScene(s);
    this.emit();
  }

  closeScene(s, fade = 320) {
    s.state = "done";
    this.active = this.active.filter((a) => a !== s);
    this.active.forEach((a, i) => { a.rush = i < this.active.length - 1 ? 2.6 : 1; });
    for (const g of s.ghosts) g.remove(fade);
    s.ghosts.clear();
    s.trackers.clear();
    this.enterIO?.unobserve(s.region);
    this.leaveIO?.unobserve(s.region);
    if (this.scenes.every((o) => o.state === "done")) this.finish("complete");
  }

  /** Complete a scene immediately (scrolled past, skipped, or out of budget). */
  finishScene(s, reveal) {
    if (s.state === "done") return;
    const wasActive = s.state === "active";
    for (const t of s.tasks) {
      if (t.state === "running") t.token?.cancel();
      t.state = "done";
    }
    for (const u of s.units) this.finalize(u, reveal && wasActive);
    this.closeScene(s, 200);
    this.emit();
  }

  emit() {
    if (!this.onChange || this.finished) return;
    this.onChange({
      done: this.doneCount,
      total: this.units.length,
      present: this.agents.filter((a) => a.visible).length,
      busy: this.agents.filter((a) => a.state === "busy").length + (this.moving ? 1 : 0),
      agents: this.agents.map((a) => ({ color: a.color, on: a.state === "busy", here: a.visible })),
      status: this.moving ? `Next · ${this.moving}` : this.status,
      compact: this.compact,
      following: this.autoscroll && !this.userTookOver,
    });
  }

  finish(reason) {
    if (this.finished) return;
    this.finished = true;
    this.running = false;
    clearInterval(this.watchdog);
    this.scrollToken?.cancel();
    this.unbindTakeover?.();
    this.enterIO?.disconnect();
    this.leaveIO?.disconnect();
    for (const s of this.scenes) if (s.state !== "done") this.finishScene(s, s.state === "active");
    // belt and braces: nothing the build added may outlive it
    document.querySelectorAll("[data-bx], [data-bx-t]").forEach((el) => {
      el.removeAttribute("data-bx");
      el.removeAttribute("data-bx-t");
    });
    this.base.cancel();
    this.agents.forEach((a) => a.show(false));
    this.layer.root.classList.add("is-gone");
    setTimeout(() => { this.clock.stop(); this.layer.destroy(); }, 650);
    document.documentElement.classList.remove("bx-on");
    this.onDone?.(reason, { total: this.units.length });
    // the camera drove the visitor to the bottom: hand the finished page over
    // from the top, as a visit would begin, rather than leaving them at the footer
    const home = reason === "complete" && !this.userTookOver && window.scrollY > 0;
    (home ? fadeHome() : Promise.resolve()).then(() => this.onSettled?.(reason));
  }

  fail(err) {
    if (this.finished) return;
    console.warn("[build] intro stopped early:", err);
    this.finish("error");
  }
}

/** A short fade to the page background, a jump to the top, a fade back. */
function fadeHome() {
  return new Promise((resolve) => {
    const veil = h("div", "bx-veil");
    document.body.append(veil);
    requestAnimationFrame(() => veil.classList.add("is-on"));
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
      veil.classList.remove("is-on");
      setTimeout(() => { veil.remove(); resolve(); }, 520);
    }, 420);
  });
}

/* ------------------------------------------------------------
   Status pill
   ------------------------------------------------------------ */
function createPill({ onSkip, onReplay }) {
  const el = h("div", "bx-pill");
  el.setAttribute("role", "group");
  el.setAttribute("aria-label", "Build progress");

  const status = h("span", "bx-pill-status");
  const spark = h("span", "bx-spark", "✦");
  spark.setAttribute("aria-hidden", "true");
  const statusText = h("span", "bx-status-text", "Initializing agents");
  status.append(spark, statusText);

  const agents = h("span", "bx-pill-agents");
  const dots = h("span", "bx-dots");
  dots.setAttribute("aria-hidden", "true");
  const agentText = h("span", "bx-agent-count");
  agents.append(dots, agentText);

  const layers = h("span", "bx-pill-layers");
  const glyph = h("span", "bx-glyph", "◈");
  glyph.setAttribute("aria-hidden", "true");
  const num = h("span", "bx-num", "0");
  const of = h("span", "bx-of", " / 0 layers");
  layers.append(glyph, num, of);

  const btn = h("button", "bx-btn", "Skip");
  btn.type = "button";
  btn.setAttribute("aria-label", "Skip the build animation");
  btn.addEventListener("click", () => (el.dataset.state === "complete" ? onReplay() : onSkip()));

  const bar = h("i", "bx-bar");
  const live = h("p", "visually-hidden");
  live.setAttribute("aria-live", "polite");

  el.append(status, h("i", "bx-sep"), agents, h("i", "bx-sep"), layers, btn, bar, live);
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add("is-on"));
  live.textContent = "The page is being assembled by an animation. Press Escape or use Skip to show it at once.";

  let lastDone = -1, idleTimer = 0, hideTimer = 0, lastStatus = "";
  const setStatus = (text) => {
    if (text === lastStatus) return;
    lastStatus = text;
    statusText.classList.remove("is-in");
    void statusText.offsetWidth;
    statusText.textContent = text;
    statusText.classList.add("is-in");
  };

  return {
    el,
    update(s) {
      if (dots.childElementCount !== s.agents.length) {
        dots.replaceChildren(...s.agents.map((a) => { const i = h("i"); i.style.setProperty("--c", a.color); return i; }));
      }
      s.agents.forEach((a, i) => {
        dots.children[i].classList.toggle("on", a.on);
        dots.children[i].classList.toggle("here", a.here);
      });
      agentText.textContent = `${s.present} agent${s.present === 1 ? "" : "s"}`;
      if (s.done !== lastDone) {
        lastDone = s.done;
        num.textContent = String(s.done);
        num.classList.remove("bump");
        void num.offsetWidth;
        num.classList.add("bump");
      }
      of.textContent = s.compact ? `/${s.total}` : ` / ${s.total} layers`;
      el.style.setProperty("--p", s.total ? (s.done / s.total).toFixed(4) : "0");

      clearTimeout(idleTimer);
      if (s.busy > 0) {
        clearTimeout(hideTimer);
        el.dataset.state = "building";
        el.classList.add("is-on");
        setStatus(s.status);
      } else {
        // nothing on screen left to build: step aside until the visitor scrolls on
        // (while the camera is following, that gap is just the beat between sections)
        idleTimer = setTimeout(() => {
          el.dataset.state = "standby";
          setStatus(s.compact ? "Scroll to build" : "Scroll to keep building");
          hideTimer = setTimeout(() => el.classList.remove("is-on"), 2600);
        }, s.following ? 4000 : 1400);
      }
    },
    complete(total, reason) {
      clearTimeout(idleTimer);
      clearTimeout(hideTimer);
      el.dataset.state = "complete";
      el.classList.add("is-on");
      setStatus(reason === "error" ? "Interface ready" : "Interface complete");
      spark.textContent = "✓";
      num.textContent = String(total);
      of.textContent = " layers";
      el.style.setProperty("--p", "1");
      btn.textContent = "Replay";
      btn.setAttribute("aria-label", "Replay the build animation");
      live.textContent = "Interface complete.";
      hideTimer = setTimeout(() => {
        el.classList.remove("is-on");
        setTimeout(() => el.remove(), 700);
      }, 5200);
    },
    remove() { clearTimeout(idleTimer); clearTimeout(hideTimer); el.remove(); },
  };
}

/* ------------------------------------------------------------
   Entry
   ------------------------------------------------------------ */
let director = null;
let pill = null;
let keysBound = false;

function speedParam() {
  const v = parseFloat(new URLSearchParams(location.search).get("bxspeed"));
  return Number.isFinite(v) ? clamp(v, 0.25, 8) : 1;
}

function release() {
  document.documentElement.classList.remove("bx-boot", "bx-on");
}

export function skipBuild() {
  director?.finish("skipped");
}

export function replayBuild() {
  if (director && !director.finished) director.finish("replay");
  pill?.remove();
  window.scrollTo({ top: 0, behavior: "instant" });
  // two frames for the scroll-linked systems (nav, timeline, philosophy) to settle
  requestAnimationFrame(() => requestAnimationFrame(() => startBuild()));
}

export function startBuild() {
  const root = document.documentElement;
  if (director && !director.finished) return;
  if (reduceMotion.matches || window.scrollY > 40) { release(); return; }

  try {
    pill = createPill({ onSkip: skipBuild, onReplay: replayBuild });
    const d = (director = new Director({
      speed: speedParam(),
      onChange: (s) => pill.update(s),
      onDone: (reason, info) => {
        if (reason !== "replay") pill.complete(info.total, reason);
      },
    }));
    d.onSettled = () => {
      if (director !== d) return; // a replay already took over
      root.classList.remove("bx-live");
      document.dispatchEvent(new CustomEvent("bx:done"));
    };
    definePlan(d);
    d.seal();
    if (!d.units.length) throw new Error("nothing to build");

    // one synchronous switch from "hide everything" to "hide each layer"
    root.classList.add("bx-on", "bx-live");
    root.classList.remove("bx-boot");
    try { sessionStorage.setItem(STORAGE_KEY, "played"); } catch { /* private mode */ }
    d.start();
  } catch (err) {
    console.warn("[build] intro unavailable:", err);
    director?.finish("error");
    pill?.remove();
    release();
  }

  if (!keysBound) {
    keysBound = true;
    // keyboard users get the finished page at once — focus must never land on a hidden layer
    window.addEventListener("keydown", (e) => {
      if (!director || director.finished) return;
      if (e.key === "Escape" || e.key === "Tab") skipBuild();
    });
    reduceMotion.addEventListener?.("change", () => { if (reduceMotion.matches) skipBuild(); });
    window.addEventListener("pagehide", () => skipBuild());
  }

  if (new URLSearchParams(location.search).has("bxdebug")) {
    window.__bx = { director, skip: skipBuild, replay: replayBuild };
  }
}
