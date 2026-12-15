#!/usr/bin/env node
/**
 * Recover your letters and notes from the encrypted vault — for a new laptop,
 * or if private/ was lost. Needs the same KANCHI_VAULT_KEY in .env.local.
 *
 *   npm run kanchi:unseal                 → private/kanchi/restored-<date>/
 *   npm run kanchi:unseal -- --to <dir>
 *
 * Never overwrites anything: it always writes into a fresh folder.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadLocalEnv } from "./adapter.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
loadLocalEnv();
const { MANIFEST_FILE, VAULT_DIR, decrypt } = await import("../../api/_lib/kanchi/vault.js");

const key = Buffer.from(process.env.KANCHI_VAULT_KEY || "", "base64");
if (key.length !== 32) {
  console.error("✗ KANCHI_VAULT_KEY is missing or invalid in .env.local.");
  process.exit(1);
}
const toArg = process.argv.indexOf("--to");
const out = toArg > 0 ? path.resolve(process.argv[toArg + 1]) : path.join(ROOT, "private", "kanchi", `restored-${new Date().toISOString().slice(0, 10)}`);
if (existsSync(out)) {
  console.error(`✗ ${out} already exists — choose another folder with --to.`);
  process.exit(1);
}

const manifest = JSON.parse(decrypt(readFileSync(path.join(VAULT_DIR, MANIFEST_FILE)), key, "manifest").toString("utf8"));
let n = 0;
for (const [name, entry] of Object.entries(manifest.entries)) {
  if (!name.startsWith("source/") && !name.startsWith("app/photos/")) continue;
  const rel = name.startsWith("source/") ? name.slice(7) : `assets/photos/${name.slice(11)}`;
  if (rel.includes("..")) continue;
  const dest = path.join(out, rel);
  mkdirSync(path.dirname(dest), { recursive: true });
  writeFileSync(dest, decrypt(readFileSync(path.join(VAULT_DIR, entry.id)), key, name));
  n++;
}
console.log(`✓ restored ${n} files (sealed ${manifest.sealedAt}) → ${path.relative(ROOT, out)}`);
console.log("  Copy what you need back into private/kanchi/. Nothing existing was touched.");
