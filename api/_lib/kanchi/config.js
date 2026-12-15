/**
 * Server-only configuration for the private /kanchi experience.
 *
 * Every secret lives in environment variables (Vercel project settings in
 * production, .env.local for local runs). Nothing here is ever sent to the
 * browser. Missing/invalid configuration fails closed: the endpoints answer
 * 503 and the server log names the variable that needs fixing.
 */

const DEFAULT_UNLOCK_AT = "2026-12-29T00:00:00+05:30";
const MODES = new Set(["preview", "birthday", "open"]);

export class ConfigError extends Error {}

let cached = null;

function parseDate(name, value) {
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) throw new ConfigError(`${name} is not a valid ISO-8601 date-time`);
  return ms;
}

function decodeKey(value) {
  const buf = Buffer.from(value, "base64");
  if (buf.length !== 32) throw new ConfigError("KANCHI_VAULT_KEY must be 32 bytes, base64-encoded");
  return buf;
}

export function getConfig() {
  if (cached) return cached;
  const env = process.env;
  const mode = (env.KANCHI_MODE || "preview").trim().toLowerCase();
  if (!MODES.has(mode)) throw new ConfigError("KANCHI_MODE must be one of: preview, birthday, open");

  const required = ["KANCHI_SESSION_SECRET", "KANCHI_VAULT_KEY", "KANCHI_PREVIEW_PASSWORD_HASH"];
  if (mode !== "preview") required.push("KANCHI_PASSWORD_HASH");
  const missing = required.filter((k) => !env[k]);
  if (missing.length) throw new ConfigError(`Missing environment variable(s): ${missing.join(", ")}`);
  if (env.KANCHI_SESSION_SECRET.length < 32) {
    throw new ConfigError("KANCHI_SESSION_SECRET must be at least 32 characters");
  }

  const guestDays = Number(env.KANCHI_SESSION_DAYS || 60);
  cached = Object.freeze({
    mode,
    sessionSecret: env.KANCHI_SESSION_SECRET,
    vaultKey: decodeKey(env.KANCHI_VAULT_KEY),
    previewHash: env.KANCHI_PREVIEW_PASSWORD_HASH,
    guestHash: env.KANCHI_PASSWORD_HASH || null,
    unlockAt: parseDate("KANCHI_UNLOCK_AT", env.KANCHI_UNLOCK_AT || DEFAULT_UNLOCK_AT),
    capsuleUnlockAt: env.KANCHI_CAPSULE_UNLOCK_AT
      ? parseDate("KANCHI_CAPSULE_UNLOCK_AT", env.KANCHI_CAPSULE_UNLOCK_AT)
      : null,
    guestTtl: Math.max(1, Math.min(guestDays, 400)) * 86400,
    previewTtl: 12 * 3600,
    // A clock override exists ONLY for local testing of the midnight unlock.
    // It is ignored on every Vercel deployment (production and preview).
    fakeNow: !env.VERCEL && env.KANCHI_FAKE_NOW ? parseDate("KANCHI_FAKE_NOW", env.KANCHI_FAKE_NOW) : null,
  });
  return cached;
}

// With KANCHI_FAKE_NOW (local only) the clock starts at that instant and then
// keeps ticking, so the midnight unlock can be watched happening.
const BOOT = Date.now();
export function now(cfg) {
  return cfg.fakeNow == null ? Date.now() : cfg.fakeNow + (Date.now() - BOOT);
}

/** Is the recipient (not the preview user) still waiting for midnight? */
export function isLocked(cfg, role) {
  if (role === "preview") return false;
  if (cfg.mode === "open") return false;
  return now(cfg) < cfg.unlockAt;
}

/** test hook: forget cached config between runs that change env */
export function resetConfigForTests() {
  cached = null;
}
