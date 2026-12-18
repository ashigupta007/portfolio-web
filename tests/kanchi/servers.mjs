#!/usr/bin/env node
/**
 * Playwright webServer: build the public site, seal a throwaway test vault,
 * then run one production-like server per scenario in tests/kanchi/env.mjs.
 */
import { spawn, spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hashPassword } from "../../api/_lib/kanchi/auth.js";
import { CAPSULE, PW, REPLY_DIR, SERVERS, SESSION_SECRET, UNLOCK, VAULT_DIR, VAULT_KEY } from "./env.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const base = {
  ...process.env,
  KANCHI_NO_DOTENV: "1",
  KANCHI_VAULT_KEY: VAULT_KEY,
  KANCHI_VAULT_DIR: VAULT_DIR,
  KANCHI_SESSION_SECRET: SESSION_SECRET,
  KANCHI_PASSWORD_HASH: await hashPassword(PW.guest),
  KANCHI_PREVIEW_PASSWORD_HASH: await hashPassword(PW.preview),
  KANCHI_UNLOCK_AT: UNLOCK,
  KANCHI_CAPSULE_UNLOCK_AT: CAPSULE,
};
delete base.VERCEL;
// replies are saved to files in tests, never sent to the real Google Analytics
for (const k of Object.keys(base)) if (k.startsWith("KANCHI_GA_")) delete base[k];
rmSync(path.join(ROOT, REPLY_DIR), { recursive: true, force: true });

const run = (args) => {
  const r = spawnSync(process.execPath, args, { cwd: ROOT, env: base, stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status || 1);
};
if (!process.env.KANCHI_SKIP_BUILD) {
  run([path.join(ROOT, "node_modules/vite/bin/vite.js"), "build", "--logLevel", "warn"]);
  run([path.join(ROOT, "scripts/kanchi/seal.mjs")]);
}

const kids = Object.entries(SERVERS).map(([name, s]) =>
  spawn(process.execPath, [path.join(ROOT, "scripts/kanchi/serve.mjs")], {
    cwd: ROOT,
    env: { ...base, ...s.env, PORT: String(s.port), KANCHI_REPLY_DIR: path.join(ROOT, REPLY_DIR, name) },
    stdio: ["ignore", "inherit", "inherit"],
  }).on("exit", (code) => code && console.error(`[servers] ${name} exited ${code}`)),
);
const stop = () => { kids.forEach((k) => k.kill()); process.exit(0); };
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
