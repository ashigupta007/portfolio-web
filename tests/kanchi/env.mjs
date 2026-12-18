/**
 * Test-only secrets. These never protect anything real: the test vault lives in
 * private/kanchi/.test-vault (git-ignored) and is sealed with this throwaway key.
 */
import { createHash } from "node:crypto";

export const PW = { guest: "test only little secret", preview: "test only preview" };
export const VAULT_KEY = createHash("sha256").update("kanchi throwaway test vault").digest("base64");
export const SESSION_SECRET = "test-session-secret-for-local-runs-only-0123456789";
export const VAULT_DIR = "private/kanchi/.test-vault";
/** Where each test server saves her replies (one folder per server; never sent to GA). */
export const REPLY_DIR = "private/kanchi/.test-replies";
export const UNLOCK = "2026-12-29T00:00:00+05:30";
export const CAPSULE = "2027-12-29T00:00:00+05:30";

const at = (iso) => ({ KANCHI_FAKE_NOW: iso });
/** One local server per situation worth testing. */
export const SERVERS = {
  before: { port: 4321, env: { KANCHI_MODE: "birthday", ...at("2026-12-26T18:30:00+05:30") } },
  after: { port: 4322, env: { KANCHI_MODE: "birthday", ...at("2026-12-29T09:00:00+05:30") } },
  previewOnly: { port: 4323, env: { KANCHI_MODE: "preview", ...at("2026-12-29T09:00:00+05:30") } },
  midnight: { port: 4324, env: { KANCHI_MODE: "birthday", ...at("2026-12-28T23:58:40+05:30") } },
  nextYear: { port: 4325, env: { KANCHI_MODE: "birthday", ...at("2028-01-02T10:00:00+05:30") } },
};
export const url = (name) => `http://127.0.0.1:${SERVERS[name].port}`;
