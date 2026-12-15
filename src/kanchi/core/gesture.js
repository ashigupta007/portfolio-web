/**
 * Touch-first gestures with keyboard/tap fallbacks. All listeners take the
 * scene's AbortSignal so they disappear when the scene unmounts.
 */
import { reducedMotion } from "./ui.js";

/**
 * Press-and-hold. onProgress(0…1) while held, onDone() once full. Releasing
 * early eases progress back down. Enter/Space on the element works too.
 */
export function hold(el, { ms = 1400, onProgress = () => {}, onDone = () => {}, onStart = () => {}, signal } = {}) {
  let p = 0;
  let holding = false;
  let raf = 0;
  let last = 0;
  let finished = false;
  const duration = reducedMotion() ? Math.min(ms, 500) : ms;
  const step = (t) => {
    const dt = last ? t - last : 16;
    last = t;
    p = Math.max(0, Math.min(1, p + (holding ? dt / duration : -dt / (duration * 0.6))));
    onProgress(p);
    if (p >= 1 && !finished) {
      finished = true;
      holding = false;
      onDone();
      return;
    }
    if (holding || p > 0) raf = requestAnimationFrame(step);
    else last = 0;
  };
  const start = (e) => {
    if (finished) return;
    if (e?.type === "pointerdown") {
      e.preventDefault();
      el.setPointerCapture?.(e.pointerId);
    }
    if (!holding) onStart();
    holding = true;
    cancelAnimationFrame(raf);
    last = 0;
    raf = requestAnimationFrame(step);
  };
  const stop = () => { holding = false; };
  el.addEventListener("pointerdown", start, { signal });
  el.addEventListener("pointerup", stop, { signal });
  el.addEventListener("pointercancel", stop, { signal });
  el.addEventListener("lostpointercapture", stop, { signal });
  el.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
  el.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); start(); } }, { signal });
  el.addEventListener("keyup", (e) => { if (e.key === "Enter" || e.key === " ") stop(); }, { signal });
  signal?.addEventListener("abort", () => cancelAnimationFrame(raf));
  return { finish: () => { if (!finished) { finished = true; onProgress(1); onDone(); } } };
}

/**
 * Drag with pointer capture. Handlers receive {x, y, dx, dy, vx, vy, e} in
 * client px relative to the drag start.
 */
export function drag(el, { onStart = () => {}, onMove = () => {}, onEnd = () => {}, signal, axis = null } = {}) {
  let sx = 0, sy = 0, lx = 0, ly = 0, lt = 0, vx = 0, vy = 0, active = false, id = null;
  el.style.touchAction = axis === "x" ? "pan-y" : axis === "y" ? "pan-x" : "none";
  el.addEventListener("pointerdown", (e) => {
    if (active) return;
    active = true;
    id = e.pointerId;
    sx = lx = e.clientX;
    sy = ly = e.clientY;
    lt = performance.now();
    vx = vy = 0;
    el.setPointerCapture?.(e.pointerId);
    onStart({ x: sx, y: sy, e });
  }, { signal });
  el.addEventListener("pointermove", (e) => {
    if (!active || e.pointerId !== id) return;
    const t = performance.now();
    const dt = Math.max(1, t - lt);
    vx = (e.clientX - lx) / dt;
    vy = (e.clientY - ly) / dt;
    lx = e.clientX;
    ly = e.clientY;
    lt = t;
    onMove({ x: e.clientX, y: e.clientY, dx: e.clientX - sx, dy: e.clientY - sy, vx, vy, e });
  }, { signal });
  const end = (e) => {
    if (!active || e.pointerId !== id) return;
    active = false;
    onEnd({ x: e.clientX, y: e.clientY, dx: e.clientX - sx, dy: e.clientY - sy, vx, vy, e });
  };
  el.addEventListener("pointerup", end, { signal });
  el.addEventListener("pointercancel", end, { signal });
}

/** Activate on click/tap and on Enter/Space for non-button elements. */
export function tap(el, fn, { signal } = {}) {
  if (!el.matches("button, a, input")) {
    el.setAttribute("role", el.getAttribute("role") || "button");
    if (!el.hasAttribute("tabindex")) el.tabIndex = 0;
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(e); }
    }, { signal });
  }
  el.addEventListener("click", fn, { signal });
}

/** Horizontal swipe detection on an element: calls onSwipe(-1 | 1). */
export function swipe(el, onSwipe, { signal, threshold = 40 } = {}) {
  let x0 = null, y0 = null, t0 = 0;
  el.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = e.clientY; t0 = performance.now(); }, { signal });
  el.addEventListener("pointerup", (e) => {
    if (x0 == null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    const fast = performance.now() - t0 < 700;
    if (fast && Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy) * 1.3) onSwipe(dx < 0 ? 1 : -1);
    x0 = null;
  }, { signal });
}
