import {
  EASE, clamp, lerp, spring, place, parseColor, mixColor, hex, contrast, h,
} from "./engine.js";

/* ============================================================
   CONSTRUCTION EFFECTS
   Reusable primitives an agent performs on a real element:

     frame    drag out a frame; the element is clipped to it
     type     text appears character by character (or streamed
              word by word) behind a live caret
     place    pick a component up, carry it in, drop, resize
     refine   temporary style → the real token (fill, ink,
              border, radius, shadow, size)
     chips    drop a row of tags one by one
     inspect  QA highlight with a measured readout
     align    QA catches a small offset and nudges it home
     grid / atmosphere / verify — scene-level passes

   Rules every effect follows: page elements are only ever
   written through ctx.set (so they can be restored exactly),
   only paint-level properties are animated (opacity, clip-path,
   translate, scale, colours), and every target point comes from
   live geometry so cursor and effect never drift apart.
   ============================================================ */

const GUIDE = "#e2856e";
const PAGE_BG = [9, 9, 9, 1];

const rect = (el) => el.getBoundingClientRect();
const vw = () => document.documentElement.clientWidth;
const vh = () => window.innerHeight;
const inView = (p, m = 14) => ({ x: clamp(p.x, m, vw() - m), y: clamp(p.y, m, vh() - m) });
const r1 = (n) => Math.round(n);

/* ------------------------------------------------------------
   Text splitting — wraps the real text nodes in spans so text
   can be revealed without changing layout, then puts the very
   same nodes back afterwards.
   ------------------------------------------------------------ */
const segmenter = typeof Intl !== "undefined" && Intl.Segmenter
  ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
  : null;
const graphemes = (s) => (segmenter ? [...segmenter.segment(s)].map((x) => x.segment) : Array.from(s));

function tokenize(text, mode) {
  if (mode === "word") return text.match(/\s+|\S+/g) || [];
  const out = [];
  for (const g of graphemes(text)) {
    const last = out.length - 1;
    if (/^\s+$/.test(g) && last >= 0 && /^\s+$/.test(out[last])) out[last] += g;
    else out.push(g);
  }
  return out;
}

export function splitText(el, mode, skip) {
  const nodes = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue.trim()) continue;
    const p = n.parentElement;
    if (!p || skip(p) || p.closest("[hidden], .visually-hidden, .sr-only")) continue;
    nodes.push(n);
  }
  const items = [];
  const records = [];
  for (const node of nodes) {
    const parts = [];
    for (const tok of tokenize(node.nodeValue, mode)) {
      if (/^\s+$/.test(tok)) { parts.push(document.createTextNode(tok)); continue; }
      const s = h("span", "bx-ch", tok);
      parts.push(s);
      items.push(s);
    }
    // a bare text run in a flex/grid container is ONE anonymous item; keep it
    // one item, or the container's gap would land between every character
    const display = getComputedStyle(node.parentElement).display;
    const created = /flex|grid/.test(display) ? [h("span", "bx-run")] : parts;
    if (created[0] !== parts[0]) created[0].append(...parts);
    node.replaceWith(...created);
    records.push({ node, created });
  }
  const restore = () => {
    for (const { node, created } of records) {
      if (!created[0]?.isConnected) continue;
      created[0].before(node);
      created.forEach((c) => c.remove());
    }
  };
  return { items, restore };
}

/** Cumulative reveal times. Char speed scales with type size; words stream. */
function typingTimes(items, mode, fontSize, rand) {
  const times = [];
  let t = 0;
  if (mode === "word") {
    for (const it of items) {
      t += 30 + rand() * 30;
      times.push(t);
      if (/[.!?:]$/.test(it.textContent)) t += 70 + rand() * 70;
    }
    return { times, total: t, base: 45 };
  }
  const cps = clamp(1500 / (fontSize + 10), 10, 60);
  const base = 1000 / cps;
  for (const it of items) {
    t += base * (0.55 + rand() * 0.9) + (rand() < 0.04 ? 120 + rand() * 160 : 0);
    times.push(t);
    if (/[.,·—:;!?]/.test(it.textContent)) t += base * 1.4;
    else if (it.nextSibling?.nodeType === Node.TEXT_NODE) t += base * 0.35;
  }
  return { times, total: t, base };
}

/* ------------------------------------------------------------
   Prepare hooks — run once when a unit is first claimed, while
   it is still invisible, so it enters in its unfinished state.
   ------------------------------------------------------------ */
export const prepare = {
  frame(ctx, el) {
    ctx.set(el, "clip-path", "inset(0 100% 100% 0)");
  },
  type(ctx, el, o) {
    ctx.task.split = ctx.split(el, o.mode || "char");
  },
  place(ctx, el) {
    ctx.set(el, "opacity", "0");
  },
  chips(ctx, el) {
    for (const c of el.children) ctx.set(c, "opacity", "0");
  },
  atmosphere(ctx, el) {
    ctx.set(el, "opacity", "0");
  },
  refine(ctx, el, o) {
    const cs = getComputedStyle(el);
    const f = {};
    if (o.fill) { f.fill = parseColor(cs.backgroundColor); ctx.set(el, "background-color", mixColor(o.fill, o.fill, 0)); }
    if (o.ink) { f.ink = parseColor(cs.color); ctx.set(el, "color", mixColor(o.ink, o.ink, 0)); }
    if (o.border) { f.border = parseColor(cs.borderTopColor); ctx.set(el, "border-color", mixColor(o.border, o.border, 0)); }
    if (o.radius != null) { f.radius = parseFloat(cs.borderTopLeftRadius) || 0; ctx.set(el, "border-radius", `${o.radius}px`); }
    if (o.shadow) { f.shadow = cs.boxShadow; ctx.set(el, "box-shadow", "none"); }
    if (o.size) {
      f.size = parseFloat(cs.fontSize);
      ctx.set(el, "transform-origin", "0 0");
      ctx.set(el, "scale", String(o.size));
    }
    ctx.task.final = f;
  },
};

/* ------------------------------------------------------------
   Shared overlay bits
   ------------------------------------------------------------ */
function inspector(ctx, title, rows) {
  if (ctx.compact) return null;
  const chip = ctx.node("bx-chip", ctx.agent.color);
  chip.append(h("div", "bx-chip-h", title));
  for (const row of rows) {
    const line = h("div", "bx-row");
    line.append(h("span", "bx-k", row.k));
    if (row.from) {
      if (row.swatch) line.append(swatch(row.swatchFrom));
      line.append(h("span", null, row.from), h("span", "bx-arrow", "→"));
      if (row.swatch) line.append(swatch(row.swatchTo));
    }
    line.append(h("span", "bx-v", row.to));
    chip.append(line);
  }
  requestAnimationFrame(() => chip.classList.add("is-on"));
  return chip;
}
function swatch(c) {
  const s = h("i", "bx-sw");
  s.style.background = mixColor(c, c, 0);
  return s;
}
/** Park a floating panel beside a rect, inside the viewport. */
function dock(node, r, side = "right") {
  if (!node) return;
  const w = node.offsetWidth || 180, ht = node.offsetHeight || 60;
  let x = side === "right" ? r.right + 16 : r.left - w - 16;
  if (x + w > vw() - 12) x = r.left - w - 16;
  if (x < 12) x = clamp(r.left, 12, vw() - w - 12);
  const y = clamp(r.top, 24, vh() - ht - 70);
  place(node, x, y);
}

function badge(ctx, text, color = ctx.agent.color) {
  const b = ctx.node("bx-check", color, text);
  requestAnimationFrame(() => b.classList.add("is-on"));
  return b;
}

/** Alignment and spacing guides against already-built neighbours. */
function guidesFor(ctx, el, home) {
  const lines = [];
  const refs = ctx.builtNeighbours(el);
  const make = () => {
    const g = ctx.node("bx-guide", GUIDE);
    lines.push(g);
    return g;
  };
  let vLine = null, gap = null, gapLabel = null;
  const update = (on) => {
    for (const l of lines) l.classList.toggle("is-on", on);
    if (!on) return;
    const r = home();
    const vis = rect(el);
    // edge alignment on x
    const hit = refs.find((ref) => Math.abs(rect(ref).left - r.left) < 1.5);
    if (hit) {
      vLine ??= make();
      const rr = rect(hit);
      const top = Math.min(rr.top, vis.top), bot = Math.max(rr.bottom, vis.bottom);
      place(vLine, r.left, top);
      vLine.style.width = "1px";
      vLine.style.height = `${bot - top}px`;
    }
    // spacing to the nearest built element above
    const above = refs
      .map((ref) => ({ ref, rr: rect(ref) }))
      .filter(({ rr }) => rr.bottom <= r.top + 1 && rr.right > r.left && rr.left < r.right)
      .sort((a, b) => b.rr.bottom - a.rr.bottom)[0];
    if (above && r.top - above.rr.bottom > 4 && r.top - above.rr.bottom < 220) {
      gap ??= make();
      gapLabel ??= ctx.node("bx-gl", GUIDE);
      lines.push(gapLabel);
      const x = Math.max(r.left, above.rr.left) + 18;
      place(gap, x, above.rr.bottom);
      gap.style.width = "1px";
      gap.style.height = `${Math.max(0, vis.top - above.rr.bottom)}px`;
      gapLabel.textContent = `${r1(r.top - above.rr.bottom)}`;
      place(gapLabel, x + 6, above.rr.bottom + (vis.top - above.rr.bottom) / 2 - 8);
    }
  };
  return { update };
}

/* ------------------------------------------------------------
   The effects
   ------------------------------------------------------------ */
export const effects = {
  /* ---------- Layout: drag a frame out, corner to corner ---------- */
  async frame(ctx, el, o) {
    const a = ctx.agent;
    a.mode("cross");
    a.say(o.verb || "drawing frame");
    await a.moveTo(ctx, () => inView({ x: rect(el).left, y: rect(el).top }));
    await ctx.wait(60);
    a.down();
    ctx.reveal();
    const box = ctx.box();
    box.dims("0 × 0");
    const r0 = rect(el);
    const dur = clamp(340 + Math.hypot(r0.width, Math.min(r0.height, vh())) * 0.28, 380, 780);
    await ctx.tween(dur, (g) => {
      const r = rect(el);
      const w = r.width * g, ht = r.height * g;
      const p = inView({ x: r.left + w, y: r.top + ht });
      a.x = p.x;
      a.y = p.y;
      box.set(r.left, r.top, w, ht).dims(`${r1(w)} × ${r1(ht)}`);
      ctx.set(el, "clip-path", `inset(0 ${(r.width - w).toFixed(1)}px ${(r.height - ht).toFixed(1)}px 0)`);
    }, EASE.drag);
    a.up();
    ctx.unset(el, "clip-path");
    box.track(el).handles(true).name(o.name || "Frame").dims(`${r1(rect(el).width)} × ${r1(rect(el).height)}`);
    await ctx.wait(220);
    ctx.ghost(box);
  },

  /* ---------- Typography / Copy: type or stream real text ---------- */
  async type(ctx, el, o) {
    const a = ctx.agent;
    const { items } = ctx.task.split;
    if (!items.length) { ctx.reveal(); return; }
    a.mode("text");
    a.say(o.verb || (o.mode === "word" ? "writing" : "typing"));
    const first = items[0];
    await a.moveTo(ctx, () => {
      const r = rect(first);
      return inView({ x: r.left + 1, y: r.top + r.height * 0.55 });
    });
    await ctx.wait(70);
    a.down();
    await ctx.wait(50);
    a.up();
    ctx.reveal();

    const caret = ctx.node("bx-caret", a.color);
    const fs = parseFloat(getComputedStyle(first).fontSize) || 16;
    const plan = typingTimes(items, o.mode, fs * (o.size || 1), ctx.rand);
    const events = plan.times.map((t, i) => ({ t, run: () => { items[i].classList.add("on"); shown = i + 1; } }));
    let shown = 0;
    let typo = null;
    let total = plan.total;

    // one believable correction: a wrong keystroke, a beat, a backspace
    if (o.typo && items.length > o.typo.at + 2) {
      const k = o.typo.at;
      const at = plan.times[k - 1] ?? 0;
      const wrong = o.typo.text;
      const step = plan.base * 0.9;
      const extra = step * wrong.length * 2 + 360;
      for (const e of events.slice(k)) e.t += extra;
      total += extra;
      const ins = [];
      for (let i = 1; i <= wrong.length; i++) {
        ins.push({ t: at + step * i, run: () => {
          typo ??= h("span", "bx-ch on bx-typo");
          if (!typo.isConnected) items[k].before(typo);
          typo.textContent = wrong.slice(0, i);
        } });
      }
      const delAt = at + step * wrong.length + 300;
      for (let i = 1; i <= wrong.length; i++) {
        ins.push({ t: delAt + step * 0.8 * i, run: () => {
          const rest = wrong.slice(0, wrong.length - i);
          if (rest) typo.textContent = rest; else typo.remove();
        } });
      }
      events.push(...ins);
      events.sort((x, y) => x.t - y.t);
      ctx.onCleanup(() => typo?.remove());
    }

    const placeCaret = () => {
      const anchor = typo?.isConnected ? typo : shown ? items[shown - 1] : first;
      const r = rect(anchor);
      const x = anchor === first && !shown ? r.left : r.right;
      caret.style.height = `${(r.height * 0.84).toFixed(1)}px`;
      place(caret, x, r.top + r.height * 0.08);
      // the pointer trails the caret loosely and stays below the line
      const tx = x + 10, ty = r.bottom + 8;
      if (Math.abs(tx - a.x) > 120 || Math.abs(ty - a.y) > 46) {
        a.x = lerp(a.x, tx, 0.07);
        a.y = lerp(a.y, ty, 0.07);
      }
    };

    let ei = 0;
    await ctx.tween(total, (_, p) => {
      const now = p * total;
      while (ei < events.length && events[ei].t <= now) events[ei++].run();
      placeCaret();
    }, EASE.linear);
    while (ei < events.length) events[ei++].run();
    caret.classList.add("is-blink");
    await ctx.wait(o.hold ?? 180);
  },

  /* ---------- Components: pick up, carry, drop, optionally resize ---------- */
  async place(ctx, el, o) {
    const a = ctx.agent;
    a.mode("arrow");
    a.say(o.verb || "placing");
    const st = { tx: 0, ty: 0, s: 1 };
    const apply = () => {
      ctx.set(el, "translate", `${st.tx.toFixed(1)}px ${st.ty.toFixed(1)}px`);
      ctx.set(el, "scale", st.s.toFixed(4));
    };
    ctx.set(el, "transform-origin", "0 0");
    const home = () => {
      const r = rect(el);
      const w = r.width / st.s, ht = r.height / st.s;
      const left = r.left - st.tx, top = r.top - st.ty;
      return { left, top, width: w, height: ht, right: left + w, bottom: top + ht };
    };
    const r0 = home();
    const grab = { x: clamp(r0.width * 0.2, 10, 64), y: clamp(r0.height * 0.28, 10, 30) };
    const far = o.from === "inside"
      ? { x: r0.width * 0.16, y: Math.min(r0.height * 0.14, 60) }
      : { x: 110 + ctx.rand() * 90, y: 60 + ctx.rand() * 60 };
    const pickup = () => {
      const r = home();
      return inView({ x: r.left + grab.x + far.x, y: r.top + grab.y + far.y }, 30);
    };
    const follow = () => {
      const r = home();
      st.tx = a.x - grab.x - r.left;
      st.ty = a.y - grab.y - r.top;
    };

    await a.moveTo(ctx, pickup);
    a.down();
    ctx.reveal();
    const startScale = o.resize ? 0.86 : 0.95;
    st.s = startScale;
    follow();
    apply();
    const drag = ctx.box(a.color, "is-dash");
    const tag = o.component && !ctx.compact ? ctx.node("bx-comp", a.color, o.component) : null;
    const syncDrag = () => {
      drag.setRect(rect(el));
      if (tag) place(tag, a.x + 16, a.y - 30);
    };

    await ctx.tween(160, (g) => { ctx.set(el, "opacity", (0.82 * g).toFixed(3)); syncDrag(); });

    const guides = guidesFor(ctx, el, home);
    const sx = a.x, sy = a.y;
    const off = o.offset || { x: 0, y: 0 };
    const target = () => { const r = home(); return { x: r.left + grab.x + off.x, y: r.top + grab.y + off.y }; };
    const t0 = target();
    const bow = (ctx.rand() - 0.5) * 0.2;
    const dur = clamp(360 + Math.hypot(t0.x - sx, t0.y - sy) * 1.1, 420, 980);
    await ctx.tween(dur, (g) => {
      const t = target();
      const H = Math.sin(Math.PI * g) * bow;
      a.x = sx + (t.x - sx) * g - (t.y - sy) * H;
      a.y = sy + (t.y - sy) * g + (t.x - sx) * H;
      follow();
      apply();
      syncDrag();
      guides.update(g > 0.62);
    }, EASE.drag);
    a.up();

    // drop — a short, slightly springy settle
    const s0 = st.s, s1 = o.resize ? startScale : 1;
    await ctx.tween(480, (_, p) => {
      st.s = lerp(s0, s1, spring(p * 0.5));
      ctx.set(el, "opacity", lerp(0.82, 1, p).toFixed(3));
      apply();
      syncDrag();
    }, EASE.linear);
    ctx.unset(el, "opacity");
    tag?.classList.add("is-leaving");
    guides.update(false);

    if (o.resize) {
      // grab the bottom-right handle and pull the component to size
      drag.mode("is-dash", false).handles(true);
      a.mode("resize");
      a.say("resizing");
      await a.moveTo(ctx, () => { const r = rect(el); return inView({ x: r.right, y: r.bottom }); }, { speed: 1.4 });
      a.down();
      const from = st.s;
      await ctx.tween(clamp(520 + r0.width * 0.4, 560, 900), (g) => {
        st.s = lerp(from, 1, g);
        apply();
        const r = rect(el);
        const p = inView({ x: r.right, y: r.bottom });
        a.x = p.x;
        a.y = p.y;
        drag.setRect(r).dims(`${r1(r.width)} × ${r1(r.height)}`);
      }, EASE.drag);
      a.up();
      a.mode("arrow");
    }

    st.s = 1;
    apply();
    drag.mode("is-dash", false).handles(true).track(el).name(o.name || "Component");
    drag.dims(`${r1(r0.width)} × ${r1(r0.height)}`);
    if (!o.offset) {
      ctx.unset(el, "translate");
      ctx.unset(el, "scale");
      ctx.unset(el, "transform-origin");
    }
    await ctx.wait(200);
    ctx.ghost(drag);
  },

  /* ---------- Components: tags dropped in one at a time ---------- */
  async chips(ctx, el, o) {
    const a = ctx.agent;
    const kids = [...el.children].filter((c) => c.getClientRects().length);
    a.mode("arrow");
    a.say(o.verb || "adding tags");
    if (!kids.length) { ctx.reveal(); return; }
    const center = (c) => { const r = rect(c); return inView({ x: r.left + Math.min(r.width * 0.5, 40), y: r.top + r.height * 0.6 }); };
    await a.moveTo(ctx, () => center(kids[0]));
    ctx.reveal();
    for (const kid of kids) {
      const from = { x: a.x, y: a.y };
      const flash = ctx.box(a.color);
      await ctx.tween(150, (g) => {
        const t = center(kid);
        a.x = lerp(from.x, t.x, g);
        a.y = lerp(from.y, t.y, g);
        ctx.set(kid, "opacity", g.toFixed(3));
        ctx.set(kid, "translate", `0 ${((1 - spring(g * 0.45)) * 8).toFixed(1)}px`);
        flash.setRect(rect(kid));
      }, EASE.out);
      ctx.unset(kid, "opacity");
      ctx.unset(kid, "translate");
      flash.remove(200);
    }
    await ctx.wait(120);
  },

  /* ---------- Style: temporary value → the real token ---------- */
  async refine(ctx, el, o) {
    const a = ctx.agent;
    const f = ctx.task.final || {};
    a.mode("arrow");
    a.say(o.verb || "styling");
    const pt = () => {
      const r = rect(el);
      return f.size ? inView({ x: r.right, y: r.bottom }) : inView({ x: r.left + r.width * 0.7, y: r.top + r.height * 0.55 });
    };
    await a.moveTo(ctx, pt);
    a.down();
    await ctx.wait(60);
    a.up();
    const sel = ctx.box().track(el, 3).handles(true);

    const rows = [];
    const cs = getComputedStyle(el);
    const start = {
      fill: f.fill && parseColor(cs.backgroundColor),
      ink: f.ink && parseColor(cs.color),
      border: f.border && parseColor(cs.borderTopColor),
      radius: f.radius != null ? parseFloat(cs.borderTopLeftRadius) || 0 : null,
    };
    if (f.fill) rows.push({ k: "Fill", swatch: true, swatchFrom: start.fill, swatchTo: f.fill, from: hex(start.fill), to: hex(f.fill) });
    if (f.ink) rows.push({ k: "Text", swatch: true, swatchFrom: start.ink, swatchTo: f.ink, from: hex(start.ink), to: hex(f.ink) });
    if (f.border) rows.push({ k: "Stroke", swatch: true, swatchFrom: start.border, swatchTo: f.border, from: hex(start.border), to: hex(f.border) });
    const rFinal = f.radius != null ? Math.min(f.radius, rect(el).height / 2) : null;
    if (rFinal != null) rows.push({ k: "Radius", from: `${r1(start.radius)}`, to: f.radius >= 999 ? "pill" : `${r1(f.radius)}` });
    if (f.shadow) rows.push({ k: "Shadow", from: "none", to: "elevation 3" });
    if (f.size) rows.push({ k: "Size", from: `${r1(f.size * o.size)}px`, to: `${r1(f.size)}px` });
    const panel = inspector(ctx, o.title || "Design", rows);
    dock(panel, rect(el));

    if (f.size) {
      a.mode("resize");
      a.say("sizing type");
      a.down();
      const s0 = o.size;
      await ctx.tween(o.dur || 900, (g) => {
        ctx.set(el, "scale", lerp(s0, 1, g).toFixed(4));
        const r = rect(el);
        const p = inView({ x: r.right, y: r.bottom });
        a.x = p.x;
        a.y = p.y;
        sel.dims(`${r1(lerp(f.size * s0, f.size, g))}px`);
        dock(panel, r);
      }, EASE.drag);
      a.up();
      a.mode("arrow");
    } else {
      // fade the real shadow in by scaling the alpha of each of its colours
      const shadowAt = (g) => f.shadow.replace(/rgba?\([^)]+\)/g, (m) => {
        const c = parseColor(m);
        return mixColor([c[0], c[1], c[2], 0], c, g);
      });
      await ctx.tween(o.dur || 620, (g) => {
        if (f.fill) ctx.set(el, "background-color", mixColor(start.fill, f.fill, g));
        if (f.ink) ctx.set(el, "color", mixColor(start.ink, f.ink, g));
        if (f.border) ctx.set(el, "border-color", mixColor(start.border, f.border, g));
        if (rFinal != null) ctx.set(el, "border-radius", `${lerp(start.radius, rFinal, g).toFixed(2)}px`);
        if (f.shadow) ctx.set(el, "box-shadow", shadowAt(g));
      }, EASE.inout);
    }
    for (const p of ["background-color", "color", "border-color", "border-radius", "box-shadow", "scale", "transform-origin"]) ctx.unset(el, p);
    await ctx.wait(260);
  },

  /* ---------- QA: measured highlight ---------- */
  async inspect(ctx, el, o) {
    const a = ctx.agent;
    a.mode("arrow");
    a.say("checking");
    await a.moveTo(ctx, () => { const r = rect(el); return inView({ x: r.left + r.width * 0.82, y: r.top + Math.min(r.height * 0.4, 60) }); });
    const box = ctx.box(a.color, "is-fill").track(el, 4);
    const b = badge(ctx, readout(el, o.check));
    const pin = () => { const r = rect(el); place(b, clamp(r.right - 40, 12, vw() - 170), clamp(r.top - 30, 20, vh() - 80)); };
    pin();
    await ctx.tween(o.hold || 520, pin, EASE.linear);
    box.remove(240);
  },

  /* ---------- QA: catch an offset, nudge it home ---------- */
  async align(ctx, el) {
    const a = ctx.agent;
    const [tx = 0, ty = 0] = (el.style.translate || "0 0").split(" ").map(parseFloat);
    a.mode("arrow");
    a.say("aligning");
    await a.moveTo(ctx, () => { const r = rect(el); return inView({ x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 }); });
    const g1 = ctx.node("bx-guide is-on", GUIDE);
    const lab = ctx.node("bx-gl is-on", GUIDE, `${r1(Math.hypot(tx, ty))}px off`);
    const sync = (cx, cy) => {
      const r = rect(el);
      place(g1, r.left - 24, r.top - cy);
      g1.style.width = `${r.width + 48}px`;
      g1.style.height = "1px";
      place(lab, r.right + 30, r.top - cy - 8);
    };
    sync(tx, ty);
    await ctx.wait(420);
    a.down();
    const ax = a.x, ay = a.y;
    await ctx.tween(380, (g) => {
      const cx = lerp(tx, 0, g), cy = lerp(ty, 0, g);
      ctx.set(el, "translate", `${cx.toFixed(2)}px ${cy.toFixed(2)}px`);
      a.x = ax - (tx - cx);
      a.y = ay - (ty - cy);
      sync(cx, cy);
    }, EASE.out);
    a.up();
    lab.textContent = "aligned";
    ctx.unset(el, "translate");
    ctx.unset(el, "scale");
    ctx.unset(el, "transform-origin");
    await ctx.wait(360);
  },

  /* ---------- Style: the ambient light comes on ---------- */
  async atmosphere(ctx, el) {
    const a = ctx.agent;
    a.mode("arrow");
    a.say("lighting");
    await a.moveTo(ctx, () => ({ x: vw() * 0.8, y: vh() * 0.22 }));
    a.down();
    await ctx.wait(60);
    a.up();
    ctx.reveal();
    const panel = inspector(ctx, "Background", [
      { k: "Fill", to: "#090909" },
      { k: "Light", to: "3 radial · ≤5.5%" },
      { k: "Grain", to: "overlay · 5%" },
    ]);
    if (panel) place(panel, clamp(a.x + 18, 12, vw() - 200), a.y + 18);
    await ctx.tween(1200, (g) => ctx.set(el, "opacity", g.toFixed(3)), EASE.inout);
    ctx.unset(el, "opacity");
    await ctx.wait(240);
  },

  /* ---------- Layout: rulers and the real column grid ---------- */
  async grid(ctx, el, o) {
    const a = ctx.agent;
    a.mode("cross");
    a.say("setting grid");
    const cs = getComputedStyle(el);
    const cols = cs.gridTemplateColumns.split(" ").map(parseFloat).filter((n) => n > 0);
    const gap = parseFloat(cs.columnGap) || 0;
    if (!ctx.compact) ctx.ghostNode(rulers(ctx));
    await a.moveTo(ctx, () => inView({ x: rect(el).left, y: rect(el).top }));
    const bars = cols.map(() => ctx.ghostNode(ctx.node("bx-col", a.color)));
    const edges = [ctx.ghostNode(ctx.node("bx-edge", a.color)), ctx.ghostNode(ctx.node("bx-edge", a.color))];
    const label = ctx.ghostNode(ctx.node("bx-gridlabel", a.color,
      `${o.name || "Grid"} · ${cols.map(r1).join(" / ")}${gap ? ` · gap ${r1(gap)}` : ""}`));
    const layout = (g) => {
      const r = rect(el);
      let x = r.left;
      bars.forEach((b, i) => {
        place(b, x, 0);
        b.style.width = `${cols[i]}px`;
        b.style.height = `${vh()}px`;
        b.style.scale = `1 ${clamp(g * cols.length - i, 0, 1).toFixed(3)}`;
        x += cols[i] + gap;
      });
      place(edges[0], r.left, 0);
      place(edges[1], r.right, 0);
      place(label, r.left, Math.max(r.top - 34, 22));
    };
    a.down();
    await ctx.tween(640, (g) => {
      layout(g);
      const r = rect(el);
      a.x = clamp(r.left + r.width * g, 14, vw() - 14);
      a.y = clamp(r.top, 14, vh() - 14);
    }, EASE.inout);
    a.up();
    ctx.track(() => layout(1));
    await ctx.wait(160);
  },

  /* ---------- QA: scene sweep and sign-off ---------- */
  async verify(ctx, el, o) {
    const a = ctx.agent;
    a.mode("arrow");
    a.say("validating");
    const keys = ctx.task.scene.keyEls().slice(0, o.max ?? 2);
    for (const k of keys) {
      if (!ctx.visible(k)) continue;
      await a.moveTo(ctx, () => { const r = rect(k); return inView({ x: r.left + Math.min(r.width * 0.7, 260), y: r.top + Math.min(r.height * 0.5, 40) }); }, { speed: 1.3 });
      const box = ctx.box(a.color, "is-fill").track(k, 3);
      const b = badge(ctx, readout(k, "auto"));
      const pin = () => { const r = rect(k); place(b, clamp(r.left, 12, vw() - 170), clamp(r.top - 28, 18, vh() - 80)); };
      await ctx.tween(300, pin, EASE.linear);
      box.remove(200);
      b.classList.add("is-leaving");
    }
    const n = ctx.task.scene.units.length;
    const sign = badge(ctx, `${ctx.task.scene.name} · ${n} layer${n === 1 ? "" : "s"} verified`);
    const pinSign = () => {
      const r = rect(el);
      place(sign, clamp(r.right - 230, 12, vw() - 250), clamp(r.top + 12, 70, vh() - 90));
    };
    await ctx.tween(o.hold ?? 900, pinSign, EASE.linear);
  },
};

/** A QA readout from real computed values. */
function readout(el, kind) {
  const cs = getComputedStyle(el);
  const r = rect(el);
  const textual = el.textContent.trim().length > 0 && kind !== "size-box";
  if (kind === "contrast" || (kind === "auto" && textual && r.height < 400)) {
    const ratio = contrast(parseColor(cs.color), PAGE_BG);
    return `${ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : "AA large"} · ${ratio.toFixed(1)}:1`;
  }
  if (kind === "type") return `${r1(parseFloat(cs.fontSize))}px · ${cs.letterSpacing === "normal" ? "0" : (parseFloat(cs.letterSpacing) / parseFloat(cs.fontSize)).toFixed(3)}em`;
  return `${r1(r.width)} × ${r1(r.height)}`;
}

/** Design-tool rulers along the top and left edges. */
function rulers(ctx) {
  const wrap = ctx.node("bx-rulers");
  const top = h("div", "bx-ruler is-x");
  const left = h("div", "bx-ruler is-y");
  for (let x = 100; x < vw(); x += 100) {
    const n = h("span", null, String(x));
    n.style.left = `${x + 3}px`;
    top.append(n);
  }
  for (let y = 100; y < vh(); y += 100) {
    const n = h("span", null, String(y));
    n.style.top = `${y + 3}px`;
    left.append(n);
  }
  wrap.append(top, left);
  requestAnimationFrame(() => wrap.classList.add("is-on"));
  return wrap;
}
