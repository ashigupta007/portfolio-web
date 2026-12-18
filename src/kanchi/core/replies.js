/**
 * Her replies (a redeemed coupon, the rewards she scratched, her quiz
 * answers, a letter back) are queued here on her phone and posted to
 * /api/kanchi/reply, which passes them to Ashish's Google Analytics. Anything
 * that can't go yet (offline, signed out, GA not set up) stays queued and is retried
 * on the next visit or when the phone comes back online, so nothing is lost.
 */
const KEY = "kv.outbox.v1";
const MAX = 60;

let queue = load();
let flushing = null;

function load() {
  try {
    const q = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(q) ? q : [];
  } catch {
    return [];
  }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(queue)); } catch { /* private mode: keep in memory */ }
}

const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Queue one reply and try to send it. Resolves true once it has gone. */
export async function sendReply(kind, data = {}) {
  const item = { ...data, id: uid(), kind, at: Date.now() };
  queue.push(item);
  if (queue.length > MAX) queue = queue.slice(-MAX);
  save();
  await flushReplies();
  return !queue.some((q) => q.id === item.id);
}

/** Send whatever is waiting, oldest first; stop at the first reply that can't go yet. */
export function flushReplies() {
  if (flushing) return flushing;
  flushing = (async () => {
    while (queue.length && navigator.onLine !== false) {
      const item = queue[0];
      let res;
      try {
        res = await fetch("/api/kanchi/reply", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item),
        });
      } catch {
        break; // network: try again later
      }
      // sent, or malformed (it never will be): either way it leaves the queue
      if (res.ok || res.status === 400) {
        queue = queue.filter((q) => q.id !== item.id);
        save();
        continue;
      }
      break; // signed out, still locked, rate limited or GA not set up: keep it
    }
  })().finally(() => { flushing = null; });
  return flushing;
}

export const pendingReplies = () => queue.length;

addEventListener("online", () => { flushReplies(); });
