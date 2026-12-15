/** Small Web-standard helpers shared by the /api/kanchi functions. */

export const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet, noimageindex",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin",
};

export function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...PRIVATE_HEADERS, "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}

/** One generic failure shape for config problems: details go to the log only. */
export function unavailable(err) {
  console.error("[kanchi] configuration error:", err?.message || err);
  return json(503, { ok: false, error: "unavailable" });
}

export function isSecure(request) {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return new URL(request.url).protocol === "https:";
}

export function clientIp(request) {
  const h = request.headers;
  return (
    h.get("x-real-ip") ||
    (h.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "local"
  );
}

/**
 * CSRF defence for the two POST endpoints: browsers always send Origin on
 * cross-site POSTs, so a mismatch is rejected; requiring a JSON body also
 * forces a CORS preflight that this API never answers.
 */
export function sameOriginJson(request) {
  const type = request.headers.get("content-type") || "";
  if (!type.toLowerCase().startsWith("application/json")) return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * Private files are only for the /kanchi page itself. When the page loads a
 * photo, song or data.json, the browser marks the request Sec-Fetch-Site:
 * same-origin. Opening a photo's address in its own tab (Sec-Fetch-Dest:
 * document) or loading it from another site or app (cross-site / same-site /
 * none) is refused, even with a valid session. Browsers too old to send these
 * headers send neither, and still need the sign-in cookie.
 */
const PAGE_ONLY_DESTS = new Set(["document", "iframe", "frame", "embed", "object"]);
export function fromThisPage(request) {
  const site = request.headers.get("sec-fetch-site");
  const dest = request.headers.get("sec-fetch-dest");
  if (site && site !== "same-origin") return false;
  if (dest && PAGE_ONLY_DESTS.has(dest)) return false;
  return true;
}

export async function readJson(request, limit = 2048) {
  const text = await request.text();
  if (text.length > limit) return null;
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
