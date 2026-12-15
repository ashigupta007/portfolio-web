/**
 * 26 · A letter from your future husband. Not the birthday letter — this one
 * is about what being her husband means to me. Lined paper, handwriting, and
 * the ink arriving word by word as each paragraph scrolls into view. The
 * signature draws itself at the end.
 */
import { h, wait } from "../core/ui.js";
import css from "./husband.css?inline";

export { css };

const flower = `<svg class="hb-flower" viewBox="0 0 80 120" aria-hidden="true">
  <path d="M40 118 C38 90 44 70 40 40" stroke="#8a9a6e" stroke-width="2" fill="none"/>
  <path d="M40 86 C28 80 22 70 24 62 C34 66 40 76 40 86Z M41 72 C52 66 58 56 56 48 C46 52 41 62 41 72Z" fill="#9aab7d" opacity=".85"/>
  <g transform="translate(40 34)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-10" rx="7" ry="11" fill="#e8a7b5" opacity=".85" transform="rotate(${a})"/>`).join("")}<circle r="5" fill="#e9c27a"/></g>
</svg>`;

const flourish = `<svg class="hb-flourish" viewBox="0 0 220 40" aria-hidden="true"><path d="M6 26 C40 34 80 30 120 22 C150 16 176 12 196 16 C210 19 206 30 192 28 C178 26 188 10 214 8" stroke="#6e1e2f" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;

function inkWords(text) {
  const p = h("p.hb-p");
  text.split(/\s+/).forEach((w, i) => p.append(h("span.w", { text: `${w} `, style: { "--i": i } })));
  return p;
}

export default async function mount(el, ctx) {
  const { c, signal } = ctx;

  const paras = (c.paragraphs || []).map(inkWords);
  const sign = h("div.hb-sign", {},
    h("p.hb-closing", { text: c.closing }),
    h("p.hb-name", { text: c.sign }),
    h("div", { html: flourish }));
  const paper = h("article.hb-paper.paper.lined", { "aria-label": c.title },
    h("div.hb-addr", {}, h("span", { text: c.to }), h("span", { text: c.from })),
    h("p.hb-greet", { text: c.greeting }),
    ...paras,
    sign,
    h("div", { html: flower }));
  const wrap = h("div.hb", {},
    h("header.hb-head.rise", {}, h("span.k-eyebrow", { text: c.eyebrow }), h("h2.k-title.hb-title", { text: c.title })),
    paper);
  // scroll inside the safe area so the letter never slides under the top bar or the next button
  const scroller = h("div.hb-scroll", { tabindex: "0", "aria-label": c.title }, wrap);
  el.append(scroller);

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    ctx.sfx("sparkle");
    ctx.later(() => ctx.done(), ctx.reduced ? 300 : 1400);
  };
  const reveal = (node) => {
    if (!node.classList.contains("in")) node.classList.add("in");
    if (node === sign) finish();
  };

  // with reduced motion the ink is simply there; the letter still only
  // counts as read once the signature has been scrolled into view
  if (ctx.reduced) [paper.querySelector(".hb-greet"), ...paras].forEach((n) => n.classList.add("in"));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
  }, { root: scroller, threshold: 0.35, rootMargin: "0px 0px -8% 0px" });
  [paper.querySelector(".hb-greet"), ...paras, sign].forEach((n) => io.observe(n));
  signal.addEventListener("abort", () => io.disconnect());

  // reached the bottom without the observer firing (a very fast flick): finish anyway
  scroller.addEventListener("scroll", () => {
    scroller.classList.toggle("moved", scroller.scrollTop > 8);
    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) reveal(sign);
  }, { passive: true, signal });

  ctx.sfx("paper");
  await wait(60);
  wrap.querySelector(".hb-head").classList.add("in");
  paper.classList.add("in");
}
