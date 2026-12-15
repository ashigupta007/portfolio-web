import { readSession } from "../_lib/kanchi/auth.js";
import { ConfigError, getConfig, isLocked } from "../_lib/kanchi/config.js";
import { PRIVATE_HEADERS, fromThisPage, json, unavailable } from "../_lib/kanchi/http.js";
import { readEntry } from "../_lib/kanchi/vault.js";

// /kanchi/app/<path> is rewritten here (vercel.json). Only names that exist
// in the encrypted manifest under app/ can ever be served.
const SAFE_PATH = /^(?!.*\.\.)[A-Za-z0-9][A-Za-z0-9._/-]{0,180}$/;

export async function GET(request) {
  let cfg;
  try {
    cfg = getConfig();
  } catch (err) {
    if (err instanceof ConfigError) return unavailable(err);
    throw err;
  }
  if (!fromThisPage(request)) return json(403, { ok: false });
  const session = readSession(cfg, request);
  if (!session) return json(401, { ok: false, error: "sign-in" });
  if (isLocked(cfg, session.role)) return json(423, { ok: false, error: "not-yet" });

  const rel = new URL(request.url).searchParams.get("p") || "";
  if (!SAFE_PATH.test(rel)) return json(404, { ok: false });

  let entry;
  try {
    entry = await readEntry(cfg.vaultKey, `app/${rel}`);
  } catch (err) {
    console.error("[kanchi] vault read failed:", err?.message || err);
    return json(503, { ok: false, error: "unavailable" });
  }
  if (!entry) return json(404, { ok: false });

  // Browser may keep a private copy but must revalidate (with this cookie)
  // every time, so a signed-out browser can't reuse it. CDNs never store it.
  const headers = {
    ...PRIVATE_HEADERS,
    "Cache-Control": "private, no-cache",
    "Content-Type": entry.type,
    ETag: entry.etag,
    Vary: "Cookie",
    "Accept-Ranges": "bytes",
  };
  if (request.headers.get("if-none-match") === entry.etag) {
    return new Response(null, { status: 304, headers });
  }
  // iOS Safari only plays <audio> from servers that answer byte-range requests.
  const range = byteRange(request.headers.get("range"), entry.body.length);
  if (range === "invalid") {
    return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${entry.body.length}` } });
  }
  if (range) {
    const [start, end] = range;
    return new Response(entry.body.subarray(start, end + 1), {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${entry.body.length}` },
    });
  }
  return new Response(entry.body, { status: 200, headers });
}

/** A single "bytes=a-b" range → [start, end] (inclusive), null for none, "invalid" if unsatisfiable. */
function byteRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header || "");
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let start, end;
  if (m[1] === "") {
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  return start > end || start >= size ? "invalid" : [start, end];
}
