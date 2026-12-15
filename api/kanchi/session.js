import { readSession } from "../_lib/kanchi/auth.js";
import { ConfigError, getConfig, isLocked, now } from "../_lib/kanchi/config.js";
import { json, unavailable } from "../_lib/kanchi/http.js";

/**
 * Unauthenticated callers learn nothing except "not signed in" — not the
 * mode, not the unlock date. Signed-in callers get what the gate needs to
 * decide between the countdown and the experience.
 */
export function GET(request) {
  let cfg;
  try {
    cfg = getConfig();
  } catch (err) {
    if (err instanceof ConfigError) return unavailable(err);
    throw err;
  }
  const session = readSession(cfg, request);
  if (!session) return json(200, { authed: false });
  return json(200, {
    authed: true,
    role: session.role,
    locked: isLocked(cfg, session.role),
    unlockAt: cfg.unlockAt,
    now: now(cfg),
    capsule: cfg.capsuleUnlockAt ? { unlockAt: cfg.capsuleUnlockAt } : null,
  });
}
