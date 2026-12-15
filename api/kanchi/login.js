import {
  clearFailures, issueSession, rateLimitState, recordFailure, sessionCookie, verifyPassword,
} from "../_lib/kanchi/auth.js";
import { ConfigError, getConfig, isLocked } from "../_lib/kanchi/config.js";
import { clientIp, json, readJson, sameOriginJson, sleep, unavailable } from "../_lib/kanchi/http.js";

const FAILURE_DELAY_MS = 450;

export async function POST(request) {
  let cfg;
  try {
    cfg = getConfig();
  } catch (err) {
    if (err instanceof ConfigError) return unavailable(err);
    throw err;
  }
  if (!sameOriginJson(request)) return json(403, { ok: false, error: "forbidden" });

  const ip = clientIp(request);
  const limit = rateLimitState(ip);
  if (limit.blocked) {
    return json(429, { ok: false, error: "slow-down", retryAfter: limit.retryAfter }, {
      "Retry-After": String(limit.retryAfter),
    });
  }

  const body = await readJson(request);
  const password = typeof body?.password === "string" ? body.password : "";

  // Check both hashes every time so timing never hints which one exists.
  const [isPreview, isGuest] = await Promise.all([
    verifyPassword(password, cfg.previewHash),
    cfg.mode !== "preview" && cfg.guestHash ? verifyPassword(password, cfg.guestHash) : false,
  ]);
  const role = isPreview ? "preview" : isGuest ? "guest" : null;

  if (!role) {
    recordFailure(ip);
    await sleep(FAILURE_DELAY_MS);
    return json(401, { ok: false, error: "nope" });
  }

  clearFailures(ip);
  const session = issueSession(cfg, role);
  return json(200, { ok: true, role, locked: isLocked(cfg, role), unlockAt: cfg.unlockAt }, {
    "Set-Cookie": sessionCookie(request, session.token, session.ttl),
  });
}

export function GET() {
  return json(405, { ok: false }, { Allow: "POST" });
}
