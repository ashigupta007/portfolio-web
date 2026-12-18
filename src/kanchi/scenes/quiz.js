/**
 * 15 · A little quiz about us. A surprise test on lined exam paper. Every
 * answer gets circled in red pen, ticked in the margin and answered with a
 * note from "the examiner". There are no wrong answers; the grade is always
 * 100%. Real questions Ashish writes (personalQuestions) slot in at the end,
 * with the right answer gently revealed — still full marks.
 */
import { h } from "../core/ui.js";
import css from "./quiz.css?inline";

export { css };

const LETTERS = ["a", "b", "c", "d", "e"];
const fill = (tpl, map) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => (k in map ? map[k] : `{${k}}`));


/** a red-pen loop drawn around a w × h box (pixel units, so the stroke never distorts) */
function ring(w, h) {
  const cx = w / 2, cy = h / 2, rx = w / 2 + 2, ry = h / 2 + 1;
  const a0 = 2.75, a1 = a0 + Math.PI * 2 + 0.5, N = 40, pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = a0 + (a1 - a0) * t;
    const wob = 1 + 0.04 * Math.sin(a * 2 + 0.7) + 0.07 * t;
    pts.push(`${(cx + Math.cos(a) * rx * wob).toFixed(1)} ${(cy + Math.sin(a) * ry * wob - t * 3).toFixed(1)}`);
  }
  return `<svg class="qz-ring" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path pathLength="100" d="M${pts.join(" L")}"/></svg>`;
}
const TICK = `<svg class="qz-tick" viewBox="0 0 30 30" aria-hidden="true"><path pathLength="100" d="M4 16 C8 19 10 22 12 26 C15 17 20 9 27 3"/></svg>`;

export default async function mount(el, ctx) {
  const { c, signal } = ctx;
  el.classList.add("scroll");

  const playful = (c.questions || []).map((q) => ({ ...q, kind: "fun" }));
  const personal = (c.personalQuestions || []).filter((q) => q && q.q && Array.isArray(q.answers) && q.answers.length).map((q) => ({
    kind: "real",
    q: q.q,
    correct: q.correct ?? 0,
    right: q.right,
    wrong: q.wrong,
    answers: q.answers.map((a) => (typeof a === "string" ? { label: a } : a)),
  }));
  const qs = [...playful, ...personal];
  const total = qs.length;

  const inner = h("div.scene-inner.qz");
  const paper = h("article.qz-paper");
  const below = h("div.qz-below");
  inner.append(paper, below);
  // keep scrolled paper from sliding under the top bar
  el.append(inner, h("div.qz-veil", { "aria-hidden": "true" }));

  let busy = false;
  // her answers, sent to Ashish once she reaches the grade
  let picks = [];

  // circle the words of an answer, sized to how they actually wrapped
  function circle(btn) {
    const lab = btn.querySelector(".qz-label");
    const w = Math.ceil(lab.offsetWidth + 22), hh = Math.ceil(lab.offsetHeight + 12);
    const box = h("span.qz-ringbox", { html: ring(w, hh) });
    box.style.left = `${lab.offsetLeft - 10}px`;
    box.style.top = `${lab.offsetTop - 6}px`;
    btn.append(box);
    void box.offsetWidth;
    box.classList.add("draw");
  }

  async function turn(render) {
    if (!ctx.reduced && paper.childElementCount) {
      ctx.sfx("pageturn");
      await paper.animate([{ transform: "none", opacity: 1 }, { transform: "translate(-38%, -4%) rotate(-7deg)", opacity: 0 }], { duration: 340, easing: "cubic-bezier(.55,0,.6,.4)", fill: "forwards" }).finished.catch(() => {});
    }
    paper.replaceChildren();
    below.replaceChildren();
    render();
    el.scrollTo?.({ top: 0 });
    if (!ctx.reduced) {
      await paper.animate([{ transform: "translate(6%, 3%) rotate(2.5deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 460, easing: "cubic-bezier(.16,1,.3,1)", fill: "forwards" }).finished.catch(() => {});
    }
    paper.getAnimations().forEach((a) => a.cancel());
  }

  /* ---------------------------------------------------------- cover sheet */
  function cover() {
    paper.className = "qz-paper cover";
    paper.append(
      h("p.qz-kicker.k-eyebrow", { text: c.eyebrow }),
      h("h1.k-title.qz-title", { html: c.heading }),
      h("div.qz-fields", {},
        h("p", {}, h("span.lab", { text: `${c.name}:` }), h("span.val.k-hand", { text: c.nameValue })),
        h("p", {}, h("span.lab", { text: `${c.date}:` }), h("span.val.k-hand", { text: c.dateValue }))),
      h("p.qz-intro", { text: c.intro }),
    );
    const go = h("button.k-btn.qz-go", { type: "button", text: c.start });
    go.addEventListener("click", () => ask(0), { signal });
    below.append(go);
  }

  /* -------------------------------------------------------------- a question */
  function ask(i) {
    if (busy) return;
    if (i === 0) picks = [];
    busy = true;
    turn(() => {
      const q = qs[i];
      paper.className = "qz-paper";
      const opts = q.answers.map((a, k) => {
        const b = h("button.qz-opt", { type: "button" },
          h("span.qz-letter", { text: `${LETTERS[k]})` }),
          h("span.qz-label", { text: a.label }),
          h("span.qz-tickbox", { html: TICK }));
        return b;
      });
      const reply = h("div.qz-reply", { "aria-live": "polite" });
      paper.append(
        h("p.qz-num.k-eyebrow", { text: fill(c.qOf, { n: i + 1, total }) }),
        h("h2.qz-q", { text: q.q }),
        h("div.qz-opts", { role: "group", "aria-label": q.q }, ...opts),
        reply,
      );
      const nextBtn = h("button.k-btn.qz-next", { type: "button", text: i + 1 < total ? c.next : c.finish });
      nextBtn.hidden = true;
      below.append(nextBtn);
      nextBtn.addEventListener("click", () => (i + 1 < total ? ask(i + 1) : result()), { signal });

      opts.forEach((b, k) => b.addEventListener("click", () => {
        if (paper.classList.contains("answered")) return;
        paper.classList.add("answered");
        b.classList.add("picked");
        picks[i] = { q: q.q, a: q.answers[k].label };
        circle(b);
        opts.forEach((o) => { o.setAttribute("aria-disabled", "true"); o.tabIndex = -1; });
        b.removeAttribute("tabindex");
        ctx.sfx("tick");
        ctx.haptic(8);

        let text;
        if (q.kind === "real") {
          const right = k === q.correct;
          const ans = q.answers[q.correct]?.label ?? "";
          text = right ? (q.right || "") : fill(q.wrong || "", { answer: ans });
          if (!right && opts[q.correct]) { opts[q.correct].classList.add("truth"); circle(opts[q.correct]); }
        } else {
          text = q.answers[k].reply;
        }
        reply.replaceChildren(h("p.qz-note.k-hand", { text }), h("p.qz-sig.k-hand", { text: c.examiner }));
        ctx.later(() => { reply.classList.add("on"); ctx.sfx("paper"); }, ctx.reduced ? 0 : 750);
        ctx.later(() => {
          nextBtn.hidden = false;
          if (!ctx.reduced) nextBtn.animate([{ opacity: 0, translate: "0 8px" }, { opacity: 1, translate: "0 0" }], { duration: 320, easing: "ease-out" });
          nextBtn.focus({ preventScroll: true });
        }, ctx.reduced ? 0 : 1500);
      }, { signal }));
    }).then(() => { busy = false; });
  }

  /* ------------------------------------------------------------- the grade */
  function result() {
    if (busy) return;
    busy = true;
    turn(() => {
      paper.className = "qz-paper result";
      const score = h("div.qz-score", { "aria-label": `${c.score} · ${c.grade}` },
        h("span.qz-pct.k-hand", { text: c.score }),
        h("span.qz-grade.k-hand", { text: c.grade }),
        h("span.qz-scorering", { "aria-hidden": "true", html: `<svg viewBox="0 0 200 110" preserveAspectRatio="none"><path pathLength="100" d="M30 70 C18 30 70 8 120 10 C172 12 196 40 186 66 C176 96 110 104 70 98 C34 92 14 76 22 50 C26 38 40 28 54 22"/></svg>` }));
      paper.append(
        h("p.qz-num.k-eyebrow", { text: c.eyebrow }),
        score,
        h("p.qz-line", { text: c.resultLine }),
        h("p.qz-after.k-hand", { text: c.resultNote }),
        ...(c.copyNote ? [h("p.qz-copynote.k-hand", { text: c.copyNote })] : []),
      );
      const again = h("button.k-btn.ghost.qz-again", { type: "button", text: c.retake });
      again.addEventListener("click", () => ask(0), { signal });
      below.append(again);
    }).then(() => {
      busy = false;
      ctx.later(() => {
        paper.classList.add("graded");
        ctx.sfx("thud");
        ctx.haptic([18, 40, 12]);
        ctx.later(() => ctx.sfx("success"), 500);
      }, ctx.reduced ? 0 : 250);
      ctx.done();
    });
    const answers = picks.filter(Boolean);
    if (answers.length) ctx.reply("quiz", { answers });
  }

  cover();
  if (!ctx.reduced) paper.animate([{ transform: "translateY(24px) rotate(-2deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 800, easing: "cubic-bezier(.16,1,.3,1)" });
}
