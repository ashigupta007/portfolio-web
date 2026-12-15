import { readSession } from "../_lib/kanchi/auth.js";
import { ConfigError, getConfig, isLocked, now } from "../_lib/kanchi/config.js";
import { fromThisPage, json, unavailable } from "../_lib/kanchi/http.js";
import { readEntry } from "../_lib/kanchi/vault.js";

/**
 * The time-capsule letter is a separate vault entry that is never part of
 * the experience bundle. Before KANCHI_CAPSULE_UNLOCK_AT this endpoint
 * returns only the date — the letter itself never leaves the server.
 * Preview sessions can read it early so the letter can be proofread.
 */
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
  if (!cfg.capsuleUnlockAt) return json(404, { ok: false, error: "none" });

  const sealed = now(cfg) < cfg.capsuleUnlockAt;
  const preview = session.role === "preview";
  if (sealed && !preview) {
    return json(200, { ok: true, sealed: true, unlockAt: cfg.capsuleUnlockAt });
  }
  try {
    const entry = await readEntry(cfg.vaultKey, "capsule/letter.json");
    if (!entry) return json(404, { ok: false, error: "none" });
    const letter = JSON.parse(entry.body.toString("utf8"));
    return json(200, { ok: true, sealed: false, previewEarly: sealed && preview, unlockAt: cfg.capsuleUnlockAt, letter });
  } catch (err) {
    console.error("[kanchi] capsule read failed:", err?.message || err);
    return json(503, { ok: false, error: "unavailable" });
  }
}
