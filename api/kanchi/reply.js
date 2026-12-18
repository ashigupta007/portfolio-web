import { readSession } from "../_lib/kanchi/auth.js";
import { ConfigError, getConfig, isLocked } from "../_lib/kanchi/config.js";
import { clientIp, fromThisPage, json, readJson, sameOriginJson, unavailable } from "../_lib/kanchi/http.js";
import { ReplyError, deliverReply, parseReply, replyAllowed } from "../_lib/kanchi/reply.js";

/**
 * POST /api/kanchi/reply: one of her replies (see _lib/kanchi/reply.js),
 * sent by the page only, from a signed-in session that has been unlocked.
 */
export async function POST(request) {
  let cfg;
  try {
    cfg = getConfig();
  } catch (err) {
    if (err instanceof ConfigError) return unavailable(err);
    throw err;
  }
  if (!fromThisPage(request) || !sameOriginJson(request)) return json(403, { ok: false });
  const session = readSession(cfg, request);
  if (!session) return json(401, { ok: false, error: "sign-in" });
  if (isLocked(cfg, session.role)) return json(423, { ok: false, error: "not-yet" });
  if (!replyAllowed(clientIp(request))) return json(429, { ok: false, error: "slow-down" }, { "Retry-After": "900" });

  let reply;
  try {
    reply = parseReply(await readJson(request, 12000));
  } catch (err) {
    if (err instanceof ReplyError) return json(err.status, { ok: false, error: "invalid" });
    throw err;
  }

  try {
    await deliverReply(reply, { preview: session.role === "preview" });
  } catch (err) {
    if (err instanceof ConfigError) return unavailable(err);
    console.error("[kanchi] reply not delivered:", err?.message || err);
    return json(502, { ok: false, error: "not-sent" });
  }
  return json(200, { ok: true });
}

export function GET() {
  return json(405, { ok: false }, { Allow: "POST" });
}
