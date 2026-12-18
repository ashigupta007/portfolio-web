/**
 * Her replies: a redeemed coupon, the rewards she scratched, her quiz
 * answers, a letter back. Each is sent to Ashish's Google Analytics as
 * events, from this server, with the GA4 Measurement Protocol. Her phone
 * never loads a tracker, and GA never sees her IP or device: only this
 * server talks to GA. Nothing is kept on the server.
 *
 * GA keeps each value to 100 characters, so a reply is cut into numbered
 * lines, one event per line, each with these parameters:
 *   reply_id  when she did it (IST) plus a short id, e.g. "2026-12-29 00:14 a1b2"
 *   line      "01", "02", … so the lines read in order
 *   about     what the line is: "redeemed a coupon", a quiz question, "letter back"
 *   text      the line itself (her answer, the coupon, a piece of her letter)
 *   from      "Kanchi", or "Ashish (preview)" for your own tests
 * Register those five as event-scoped custom dimensions in GA, then read a
 * reply in Explore as a table sorted by reply_id, then line.
 *
 * Locally (not on Vercel, no KANCHI_GA_SECRET) the reply is written to
 * KANCHI_REPLY_DIR as a .txt instead, so the flow can be tried and tested
 * without GA. On Vercel without the secret the endpoint answers 503 and her
 * phone keeps the reply queued until it can be sent.
 *
 * Environment: KANCHI_GA_ID (the measurement id, G-…), KANCHI_GA_SECRET (a
 * Measurement Protocol API secret for that stream). KANCHI_GA_DEBUG=1 sends
 * to GA's validation endpoint instead, which checks the events but records nothing.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ConfigError } from "./config.js";

export class ReplyError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const TITLES = {
  coupon: "Kanchi redeemed a coupon",
  unredeem: "Kanchi un-redeemed a coupon",
  reward: "Kanchi scratched her rewards",
  quiz: "Kanchi's quiz answers",
  letter: "Kanchi wrote back",
};

/** Text only: no control characters, normalised newlines, trimmed, capped. */
function clean(value, max, { oneLine = false } = {}) {
  if (typeof value !== "string") return "";
  let s = value.normalize("NFC").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "");
  if (oneLine) s = s.replace(/\s+/g, " ");
  return s.trim().slice(0, max);
}

const DAY = 86400000;
const MAX_ROWS = 60;

/** Validate a reply from the page against an allowlist of kinds and fields. */
export function parseReply(body, t = Date.now()) {
  if (!body || typeof body !== "object") throw new ReplyError(400, "bad body");
  const { kind } = body;
  if (!Object.hasOwn(TITLES, kind)) throw new ReplyError(400, "bad kind");
  const id = clean(body.id, 48, { oneLine: true }).replace(/[^A-Za-z0-9-]/g, "");
  // when she did it (her phone may send it later, e.g. after being offline)
  const at = Number.isFinite(body.at) && body.at > t - 400 * DAY && body.at < t + DAY ? body.at : t;

  let rows = [];
  if (kind === "coupon" || kind === "unredeem") {
    const title = clean(body.title, 200, { oneLine: true });
    if (!title) throw new ReplyError(400, "missing title");
    rows = [{ about: kind === "coupon" ? "redeemed a coupon" : "un-redeemed a coupon", text: title }];
  } else if (kind === "reward") {
    rows = (Array.isArray(body.items) ? body.items : []).slice(0, 12)
      .map((x) => clean(x, 200, { oneLine: true })).filter(Boolean)
      .map((text) => ({ about: "scratched a reward", text }));
    if (!rows.length) throw new ReplyError(400, "missing items");
  } else if (kind === "quiz") {
    rows = (Array.isArray(body.answers) ? body.answers : []).slice(0, 40).map((x) => {
      const q = clean(x?.q, 300, { oneLine: true });
      const a = clean(x?.a, 300, { oneLine: true });
      return q && a ? { about: q, text: a } : null;
    }).filter(Boolean);
    if (!rows.length) throw new ReplyError(400, "missing answers");
  } else if (kind === "letter") {
    const text = clean(body.text, 4000);
    if (!text) throw new ReplyError(400, "missing text");
    // one paragraph mark per break keeps a long letter within the line limit
    rows = wrap(text.replace(/\s*\n\s*/g, " ¶ "), 100).map((line) => ({ about: "letter back", text: line }));
  }
  return { kind, id, at, title: TITLES[kind], rows: rows.slice(0, MAX_ROWS) };
}

/** Longest start of s that fits in max UTF-16 units, without splitting an emoji. */
function fit(s, max) {
  let out = "";
  for (const ch of s) {
    if (out.length + ch.length > max) break;
    out += ch;
  }
  return out;
}

/** s cut to max characters, with an ellipsis when something was cut. */
const cut = (s, max = 100) => (s.length <= max ? s : `${fit(s, max - 1)}…`);

/** Word-wrap text into lines of at most width characters. */
export function wrap(text, width = 100) {
  const out = [];
  let line = "";
  for (let word of text.split(/\s+/).filter(Boolean)) {
    while (word.length > width) { // a "word" longer than a line: hard split
      if (line) { out.push(line); line = ""; }
      const head = fit(word, width);
      out.push(head);
      word = word.slice(head.length);
    }
    if (!word) continue;
    if (!line) line = word;
    else if (line.length + 1 + word.length <= width) line += ` ${word}`;
    else { out.push(line); line = word; }
  }
  if (line) out.push(line);
  return out;
}

const istStamp = (at) => new Date(at + 5.5 * 3600000).toISOString().slice(0, 16).replace("T", " ");

/** The reply as a plain-text note and a file name (used when saving locally). */
export function toText(reply, { preview = false } = {}) {
  const when = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
  }).format(reply.at);
  const body = reply.kind === "quiz"
    ? reply.rows.map((r, i) => `${i + 1}. ${r.about}\n   -> ${r.text}`)
    : reply.kind === "letter"
      ? [reply.rows.map((r) => r.text).join(" ").replace(/ ¶ /g, "\n\n")]
      : reply.rows.map((r) => (reply.rows.length > 1 ? `- ${r.text}` : r.text));
  const text = [
    reply.title, "", ...body, "",
    `${when} IST${preview ? " (sent from your preview login, not by her)" : ""}`, "",
  ].join("\n");
  const filename = `${istStamp(reply.at).replace(":", "-")} ${reply.kind}${reply.id ? ` ${reply.id.slice(0, 8)}` : ""}.txt`;
  return { text, filename };
}

/* GA's policy forbids personal data such as email addresses and phone numbers in events. */
const redact = (s) => s
  .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[email]")
  // a phone-length run of digits (10 or more, spaces and dashes allowed); dates stay
  .replace(/\+?\d[\d -]*\d/g, (m) => (m.replace(/\D/g, "").length >= 10 ? "[number]" : m));

/** The reply as GA4 Measurement Protocol events, one per line. */
export function toGaEvents(reply, { preview = false } = {}) {
  const replyId = `${istStamp(reply.at)}${reply.id ? ` ${reply.id.slice(0, 4)}` : ""}`;
  return reply.rows.map((r, i) => ({
    name: `kanchi_${reply.kind}`,
    params: {
      reply_id: replyId,
      line: String(i + 1).padStart(2, "0"),
      about: cut(redact(r.about)),
      text: cut(redact(r.text)),
      from: preview ? "Ashish (preview)" : "Kanchi",
      // needed for the events to show in GA's Realtime report
      session_id: String(Math.floor(reply.at / 1000)),
      engagement_time_msec: 1,
    },
  }));
}

const GA_URL = "https://www.google-analytics.com/mp/collect";
const GA_DEBUG_URL = "https://www.google-analytics.com/debug/mp/collect";
const GA_BATCH = 25; // the most events GA takes in one request
const GA_BACKDATE_MS = 71 * 3600000; // GA accepts timestamps up to 72 h old

async function sendToGa(reply, { preview }, env) {
  const id = env.KANCHI_GA_ID || "";
  if (!/^G-[A-Z0-9]{4,20}$/.test(id)) throw new ConfigError("KANCHI_GA_ID is missing or not a G- measurement id");
  const debug = env.KANCHI_GA_DEBUG === "1";
  const url = `${debug ? GA_DEBUG_URL : GA_URL}?measurement_id=${encodeURIComponent(id)}&api_secret=${encodeURIComponent(env.KANCHI_GA_SECRET)}`;
  const events = toGaEvents(reply, { preview });
  const backdate = Date.now() - reply.at < GA_BACKDATE_MS ? { timestamp_micros: String(reply.at * 1000) } : {};
  for (let i = 0; i < events.length; i += GA_BATCH) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: preview ? "kanchi.preview" : "kanchi.page",
        ...backdate,
        events: events.slice(i, i + GA_BATCH),
      }),
      signal: AbortSignal.timeout(10000),
    });
    // never log the URL: it carries the API secret
    if (!res.ok) throw new Error(`GA answered ${res.status}`);
    if (debug) {
      const { validationMessages = [] } = await res.json().catch(() => ({}));
      if (validationMessages.length) {
        throw new Error(`GA validation: ${validationMessages.map((m) => `${m.fieldPath || ""} ${m.validationCode || ""}`.trim()).join("; ").slice(0, 300)}`);
      }
    }
  }
  return debug ? "validated" : "sent";
}

/** Send the reply to GA, or save it locally as a .txt when GA isn't set up. */
export async function deliverReply(reply, { preview = false } = {}, env = process.env) {
  if (env.KANCHI_GA_SECRET) return sendToGa(reply, { preview }, env);
  if (!env.VERCEL) {
    const { text, filename } = toText(reply, { preview });
    const dir = path.resolve(env.KANCHI_REPLY_DIR || "private/kanchi/replies");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, filename), text, { mode: 0o600 });
    return "saved";
  }
  throw new ConfigError("KANCHI_GA_SECRET is not set");
}

/* Per-instance limit on replies per address (the page sends a handful at most). */
const WINDOW_MS = 15 * 60 * 1000;
const PER_IP = 40;
const sent = new Map();

export function replyAllowed(ip, t = Date.now()) {
  const list = (sent.get(ip) || []).filter((ts) => t - ts < WINDOW_MS);
  if (list.length >= PER_IP) {
    sent.set(ip, list);
    return false;
  }
  list.push(t);
  sent.set(ip, list);
  if (sent.size > 5000) sent.clear(); // memory guard
  return true;
}
