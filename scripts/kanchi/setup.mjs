#!/usr/bin/env node
/**
 * One-time (and any-time) setup for /kanchi secrets. Writes .env.local.
 *
 *   npm run kanchi:setup
 *
 * - asks for Kanchi's password and your separate preview password (typed
 *   hidden, never printed, never stored — only scrypt hashes are written)
 * - generates the session secret and the vault key if they don't exist yet
 *   (the vault key is NEVER replaced: losing it makes the sealed vault unreadable)
 * - keeps every other line in .env.local untouched
 *
 * Flags: --rotate-session  issue a new session secret (signs everyone out)
 */
import { randomBytes } from "node:crypto";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { hashPassword, normalizePassword } from "../../api/_lib/kanchi/auth.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const FILE = path.join(ROOT, ".env.local");
const rotate = process.argv.includes("--rotate-session");

if (!process.stdin.isTTY) {
  console.error("✗ Run this in a terminal — it needs to ask for passwords privately.");
  process.exit(1);
}

const lines = existsSync(FILE) ? readFileSync(FILE, "utf8").split(/\r?\n/) : [];
const current = {};
for (const l of lines) {
  const m = l.match(/^\s*(KANCHI_[A-Z_]+)\s*=\s*(.*)\s*$/);
  if (m) current[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
}

console.log("\n  ♡  /kanchi setup\n");
console.log("  Passwords are case-insensitive and ignore extra spaces, so she won't be");
console.log("  locked out by autocorrect capitalising the first letter.\n");

const next = { ...current };
next.KANCHI_PASSWORD_HASH = await askPassword("Kanchi's password", current.KANCHI_PASSWORD_HASH);
next.KANCHI_PREVIEW_PASSWORD_HASH = await askPassword("Your preview password (different from hers)", current.KANCHI_PREVIEW_PASSWORD_HASH);
if (!current.KANCHI_SESSION_SECRET || rotate) next.KANCHI_SESSION_SECRET = randomBytes(48).toString("base64url");
if (!current.KANCHI_VAULT_KEY) next.KANCHI_VAULT_KEY = randomBytes(32).toString("base64");
next.KANCHI_MODE = current.KANCHI_MODE || "preview";
next.KANCHI_UNLOCK_AT = current.KANCHI_UNLOCK_AT || "2026-12-29T00:00:00+05:30";
if (!("KANCHI_CAPSULE_UNLOCK_AT" in current)) next.KANCHI_CAPSULE_UNLOCK_AT = "2027-12-29T00:00:00+05:30";

const ORDER = [
  ["KANCHI_MODE", "preview = only your preview password works · birthday = hers works too, countdown until KANCHI_UNLOCK_AT · open = no countdown"],
  ["KANCHI_UNLOCK_AT", "when the experience unlocks for Kanchi (Asia/Kolkata midnight)"],
  ["KANCHI_CAPSULE_UNLOCK_AT", "when the time-capsule letter opens; delete this line to hide the capsule"],
  ["KANCHI_PASSWORD_HASH", "scrypt hash of Kanchi's password"],
  ["KANCHI_PREVIEW_PASSWORD_HASH", "scrypt hash of your preview password"],
  ["KANCHI_SESSION_SECRET", "signs login cookies; rotate with --rotate-session to sign everyone out"],
  ["KANCHI_VAULT_KEY", "decrypts vault/kanchi — BACK THIS UP (password manager). Never change it casually."],
];
const kept = lines.filter((l) => !/^\s*(#\s*kanchi:|KANCHI_[A-Z_]+\s*=)/.test(l));
while (kept.length && kept[kept.length - 1].trim() === "") kept.pop();
const block = [];
for (const [k, note] of ORDER) {
  if (next[k] === undefined) continue;
  block.push(`# kanchi: ${note}`, `${k}='${next[k]}'`);
}
for (const k of Object.keys(next)) {
  if (!ORDER.some(([o]) => o === k)) block.push(`${k}='${next[k]}'`);
}
writeFileSync(FILE, [...kept, ...(kept.length ? [""] : []), ...block, ""].join("\n"), { mode: 0o600 });
chmodSync(FILE, 0o600);

console.log(`\n  ✓ wrote ${path.relative(ROOT, FILE)} (only you can read it; it is git-ignored)`);
if (!current.KANCHI_VAULT_KEY) console.log("  ✓ created a new vault key — save a copy of KANCHI_VAULT_KEY in your password manager");
console.log(`
  Next:
    npm run kanchi:seal      build + encrypt the experience into vault/kanchi
    npm run kanchi:serve     try it locally at http://localhost:4310/kanchi

  For Vercel (Project → Settings → Environment Variables, Production only),
  add these seven names with the values from .env.local (without the quotes):
    ${ORDER.map(([k]) => k).join("\n    ")}
  Then redeploy. Change KANCHI_MODE to "birthday" when you're ready for her
  password to work.
`);

async function askPassword(label, existing) {
  for (;;) {
    const hint = existing ? " (Enter to keep the current one)" : "";
    const a = await hidden(`  ${label}${hint}: `);
    if (!a && existing) return existing;
    if (normalizePassword(a).length < 4) {
      console.log("    That's a bit short — at least 4 characters, please.");
      continue;
    }
    const b = await hidden("  Once more, to be sure: ");
    if (normalizePassword(a) !== normalizePassword(b)) {
      console.log("    Those didn't match. Let's try again.");
      continue;
    }
    return hashPassword(a);
  }
}

function hidden(prompt) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let shown = false;
    rl._writeToOutput = (s) => {
      if (!shown) { process.stdout.write(s); shown = true; }
      else if (s === "\r\n" || s === "\n") process.stdout.write(s);
      else process.stdout.write("•".repeat(Math.min(1, s.length)));
    };
    rl.question(prompt, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}
