/**
 * 12 · Kanchi, through my eyes. A slow, editorial chapter: her photos laid
 * out like a magazine study, each one annotated by hand — a loop around the
 * smile, a few stars, a little sun — the ink drawing itself in as she scrolls
 * to it. Tap a photo to watch the doodle again.
 */
import { tap } from "../core/gesture.js";
import { h } from "../core/ui.js";
import css from "./eyes.css?inline";

export { css };

const FW = 100, FH = 87.5;      // figure coordinate space (aspect 8:7)
const PW = 70;                  // photo column width; the photo frame is 4:5
const NS = "http://www.w3.org/2000/svg";
const f = (n) => n.toFixed(2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------------------------------------------------------- doodle shapes */

function loop(X, Y, rx, ry) {
  const pts = [];
  const a0 = -2.3, a1 = a0 + Math.PI * 2 + 0.6, N = 48;
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = a0 + (a1 - a0) * t;
    const w = 1 + 0.05 * Math.sin(a * 3 + 1.3) + 0.09 * t;
    pts.push(`${f(X + Math.cos(a) * rx * w)} ${f(Y + Math.sin(a) * ry * w)}`);
  }
  return "M" + pts.join(" L");
}
const sparkle = (x, y, s) => `M${f(x)} ${f(y - s)} Q${f(x)} ${f(y)} ${f(x + s)} ${f(y)} Q${f(x)} ${f(y)} ${f(x)} ${f(y + s)} Q${f(x)} ${f(y)} ${f(x - s)} ${f(y)} Q${f(x)} ${f(y)} ${f(x)} ${f(y - s * 1.08)}`;
const heart = (x, y, s) => `M${f(x)} ${f(y + s * 0.95)} C${f(x - s * 1.5)} ${f(y + s * 0.05)} ${f(x - s * 0.95)} ${f(y - s * 1.0)} ${f(x)} ${f(y - s * 0.28)} C${f(x + s * 0.95)} ${f(y - s * 1.0)} ${f(x + s * 1.5)} ${f(y + s * 0.05)} ${f(x + s * 0.12)} ${f(y + s * 1.02)}`;
const circle = (x, y, r) => `M${f(x + r)} ${f(y)} A${f(r)} ${f(r)} 0 1 1 ${f(x + r - 0.05)} ${f(y - 0.6)}`;
const line = (x1, y1, x2, y2) => `M${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)}`;

function bez(p0, p1, p2, t) {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
}

/**
 * Build the strokes for one section. Returns { paths: [d…], anchor: [x, y] }
 * where anchor is where the hand-drawn arrow from the scribble should point.
 */
function doodle(kind, { X, Y, R, x0, dir }) {
  const inX = (x) => clamp(x, x0 + 3, x0 + PW - 3);
  const inY = (y) => clamp(y, 3, FH - 3);
  switch (kind) {
    case "circle": {
      const rx = Math.max(7, R * 1.35), ry = Math.max(6, R * 1.2);
      return { paths: [loop(X, Y + R * 0.12, rx, ry)], anchor: [X + dir * rx * 1.08, Y] };
    }
    case "stars": {
      const s = Math.max(3.2, R * 0.9);
      const a = [inX(X + dir * R * 2.4), inY(Y - R * 1.5)];
      const b = [inX(X - dir * R * 2.1), inY(Y - R * 0.4)];
      const c = [inX(X + dir * R * 0.9), inY(Y - R * 3.1)];
      return { paths: [sparkle(...a, s), sparkle(...c, s * 0.6), sparkle(...b, s * 0.7)], anchor: [a[0] + dir * s * 1.2, a[1]] };
    }
    case "sun": {
      const cx = x0 + (dir > 0 ? 0.8 : 0.2) * PW, cy = 11, r = 4.2;
      const rays = Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.3;
        return line(cx + Math.cos(a) * r * 1.55, cy + Math.sin(a) * r * 1.55, cx + Math.cos(a) * r * 2.25, cy + Math.sin(a) * r * 2.25);
      });
      return { paths: [circle(cx, cy, r), ...rays], anchor: [cx + dir * r * 2.6, cy + 2] };
    }
    case "plane": {
      // a paper plane takes off from beside her and flies out into the margin
      const start = [X + dir * R * 1.6, Y - R * 0.2];
      const end = [dir > 0 ? x0 + PW + 12 : x0 - 12, 8];
      const ctrl = [(start[0] + end[0]) / 2 - dir * 2, Math.min(start[1], end[1]) - 14];
      const dashes = [];
      for (let t = 0; t < 0.86; t += 0.12) {
        const a = bez(start, ctrl, end, t), b = bez(start, ctrl, end, t + 0.06);
        dashes.push(line(a[0], a[1], b[0], b[1]));
      }
      // the plane itself, nose pointing along the end of the trail
      const tip = bez(start, ctrl, end, 0.995);
      const ang = Math.atan2(end[1] - tip[1], end[0] - tip[0]);
      const P = (u, v, s = 4.4) => [end[0] + (u * Math.cos(ang) - v * Math.sin(ang)) * s, end[1] + (u * Math.sin(ang) + v * Math.cos(ang)) * s];
      const pts = (arr) => "M" + arr.map((p) => `${f(p[0])} ${f(p[1])}`).join(" L") + " Z";
      const wing1 = pts([P(-1, -0.62), P(1.1, 0), P(-0.45, 0.06)]);
      const wing2 = pts([P(-0.45, 0.06), P(1.1, 0), P(-0.2, 0.72)]);
      return { paths: [...dashes, wing1, wing2], anchor: end, textBelow: true };
    }
    case "heart":
    default: {
      const s = Math.max(4.5, R * 0.75);
      const hx = inX(X + dir * R * 1.9), hy = inY(Y - R * 1.5);
      return { paths: [heart(hx, hy, s), heart(hx + dir * 0.6, hy + 0.5, s * 0.92)], anchor: [hx + dir * s * 1.4, hy] };
    }
  }
}

/* ------------------------------------------------------------------ scene */

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  el.classList.add("scroll");
  const inner = h("div.scene-inner.ey");

  const head = h("header.ey-head", {},
    h("span.k-eyebrow", { text: c.eyebrow }),
    h("h1.k-title.ey-title", { html: c.heading }),
    h("p.k-sub", { text: c.intro }),
    h("p.ey-scroll", { "aria-hidden": "true" }, h("span", { text: c.scrollHint }), h("i")));
  inner.append(head);

  const sections = (c.sections || []).map((s, i) => {
    const side = i % 2 ? "right" : "left";
    const x0 = side === "left" ? 0 : FW - PW;
    const dir = side === "left" ? 1 : -1;

    const ph = ctx.photo(s.photo, { sizes: "(max-width: 600px) 66vw, 340px", position: `50% ${(s.crop ?? 0.3) * 100}%` });
    const frame = h("div.ey-frame", {}, ph);
    if (i % 2 === 0) frame.append(h("span.tape", { "aria-hidden": "true" }));

    // where is her face inside the 4:5 frame?
    const img = ph.querySelector("img.ph-hq");
    const aspect = (+img.getAttribute("width") || 4) / (+img.getAttribute("height") || 5);
    const v = Math.min(1, aspect / 0.8);                   // visible fraction of the photo's height
    const [fx, fy, fr] = s.focus || [0.5, 0.3, 0.12];
    const Y = clamp(((fy - (s.crop ?? 0.3) * (1 - v)) / v) * FH, 4, FH - 4);
    const X = x0 + fx * PW;
    const R = fr * PW;
    const d = doodle(s.doodle, { X, Y, R, x0, dir });

    // the scribble sits in the empty column beside the photo
    const lines = String(s.scribble || "").split(/(?<=\.)\s+/).filter(Boolean);
    const colX = side === "left" ? PW + (FW - PW) / 2 : (FW - PW) / 2;
    let textTop, arrow = [];
    if (d.textBelow) {
      textTop = clamp(d.anchor[1] + 7, 2, FH - 22);
    } else {
      textTop = clamp(d.anchor[1] - 9 - lines.length * 5.6, 2, FH - 22);
      const from = [colX, textTop + lines.length * 5.7 + 2];
      const to = [d.anchor[0] + dir * 1.5, d.anchor[1]];
      const ctrl = [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 7];
      const ang = Math.atan2(to[1] - ctrl[1], to[0] - ctrl[0]);
      const tip = (da) => [to[0] - Math.cos(ang + da) * 3.2, to[1] - Math.sin(ang + da) * 3.2];
      arrow = [
        `M${f(from[0])} ${f(from[1])} Q${f(ctrl[0])} ${f(ctrl[1])} ${f(to[0])} ${f(to[1])}`,
        `M${f(tip(0.5)[0])} ${f(tip(0.5)[1])} L${f(to[0])} ${f(to[1])} L${f(tip(-0.5)[0])} ${f(tip(-0.5)[1])}`,
      ];
    }

    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${FW} ${FH}`);
    svg.setAttribute("class", "ey-ink");
    svg.setAttribute("aria-hidden", "true");
    const all = [...d.paths.map((p) => [p, "doo"]), ...arrow.map((p) => [p, "arr"])];
    let delay = 0;
    all.forEach(([p, cls], k) => {
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", p);
      path.setAttribute("class", cls);
      svg.append(path);
      const len = Math.ceil(path.getTotalLength?.() || 60) + 1;
      path.style.setProperty("--len", len);
      const dur = Math.min(1.1, 0.18 + len / 90);
      path.style.setProperty("--dur", `${dur.toFixed(2)}s`);
      path.style.setProperty("--d", `${(0.25 + delay).toFixed(2)}s`);
      delay += k < d.paths.length ? dur * (s.doodle === "plane" || s.doodle === "sun" ? 0.3 : 0.6) : dur * 0.8;
      if (k === d.paths.length - 1) delay += 0.15;
    });

    const scribble = h("p.ey-scribble", {}, ...lines.map((t) => h("span", { text: t })));
    scribble.style.left = `${colX}%`;
    scribble.style.top = `${(textTop / FH) * 100}%`;
    scribble.style.setProperty("--d", `${(0.25 + delay - 0.3).toFixed(2)}s`);
    scribble.setAttribute("aria-hidden", "true");

    const fig = h(`figure.ey-fig`, { "data-side": side }, frame, svg, scribble);
    fig.style.setProperty("--rot", `${[-1.6, 1.3, -0.8, 1.8, -1.2][i % 5]}deg`);
    const sec = h(`section.ey-sec`, { "data-side": side },
      fig,
      h("div.ey-copy", {},
        h("p.ey-num", { text: s.n }),
        h("h2.ey-h", { text: s.heading }),
        h("p.ey-p", { text: s.text })));

    // replay the ink on tap
    tap(frame, () => {
      sec.classList.remove("seen");
      void sec.offsetWidth;
      sec.classList.add("seen");
      ctx.sfx("paper");
    }, { signal });
    frame.removeAttribute("role");
    frame.removeAttribute("tabindex");
    return sec;
  });
  inner.append(...sections);

  const outro = h("footer.ey-outro", {},
    h("p.k-hand", { text: c.outro }),
    h("div.ey-under", { "aria-hidden": "true", html: `<svg viewBox="0 0 300 16"><path d="M8 10 C 60 2, 120 14, 190 6 S 270 4, 292 9" /></svg>` }));
  inner.append(outro);
  // keep scrolled words from sliding under the top bar
  el.append(inner, h("div.ey-veil", { "aria-hidden": "true" }));

  if (ctx.reduced) el.classList.add("ey-still");

  // the ink draws itself as each spread comes into view
  let finished = false;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("seen");
      io.unobserve(e.target);
      if (e.target === outro && !finished) {
        finished = true;
        ctx.done();
      } else if (!ctx.reduced) {
        ctx.later(() => ctx.sfx("paper"), 500);
      }
    }
  }, { root: el, threshold: 0.38 });
  [...sections, outro].forEach((s) => io.observe(s));
  head.classList.add("seen");
  signal.addEventListener("abort", () => io.disconnect());
}
