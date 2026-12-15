#!/usr/bin/env node
/**
 * Seal the private birthday experience into the encrypted vault.
 *
 *   npm run kanchi:seal
 *
 * The experience's code is an ordinary part of the site (src/kanchi, built by
 * `npm run build`). Only what is personal is sealed here.
 *
 * What goes in (all AES-256-GCM, key = KANCHI_VAULT_KEY from .env.local):
 *   app/data.json  every word (private/kanchi/content), the photo list and the
 *                  audio list: the one document the app loads after login
 *   app/photos/… the curated, metadata-free WebP photos
 *   app/audio/…  any audio you add to private/kanchi/assets/audio
 *   capsule/letter.json  the time-capsule letter (served only after its date)
 *   source/…     an encrypted backup of your letters and notes — never served,
 *                but recoverable with `npm run kanchi:unseal` if this laptop dies
 *
 * Unchanged files keep their exact ciphertext, so re-sealing produces a small
 * git diff. Blobs that are no longer referenced are deleted from the vault.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadLocalEnv } from "./adapter.mjs";
import { dataJson } from "./working-copy.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PRIVATE = path.join(ROOT, "private", "kanchi");

loadLocalEnv();
const { MANIFEST_FILE, VAULT_DIR, blobId, encrypt } = await import("../../api/_lib/kanchi/vault.js");

const keyB64 = process.env.KANCHI_VAULT_KEY;
if (!keyB64) fail("KANCHI_VAULT_KEY is missing. Run `npm run kanchi:setup` first.");
const key = Buffer.from(keyB64, "base64");
if (key.length !== 32) fail("KANCHI_VAULT_KEY must be 32 bytes, base64-encoded.");

const TYPES = {
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".opus": "audio/ogg",
  ".webm": "audio/webm",
  ".wav": "audio/wav",
  ".md": "text/markdown; charset=utf-8",
};

// 1. collect -------------------------------------------------------------
const files = []; // { name, abs } or { name, plain }
const add = (name, abs) => files.push({ name: name.split(path.sep).join("/"), abs });
let data;
try {
  data = dataJson(PRIVATE);
} catch (err) {
  fail(`Could not read private/kanchi/content: ${err.message.split("\n")[0]}`);
}
files.push({ name: "app/data.json", plain: data });
walk(path.join(PRIVATE, "assets", "photos")).filter((f) => f.endsWith(".webp")).forEach((abs) => add(`app/photos/${path.basename(abs)}`, abs));
walk(path.join(PRIVATE, "assets", "audio")).filter((f) => TYPES[path.extname(f).toLowerCase()]?.startsWith("audio/")).forEach((abs) => add(`app/audio/${path.basename(abs)}`, abs));
const capsule = path.join(PRIVATE, "capsule.json");
if (existsSync(capsule)) {
  JSON.parse(readFileSync(capsule, "utf8")); // refuse to seal a broken letter
  add("capsule/letter.json", capsule);
}
// encrypted backup of the words (never served: the API only reads app/ and capsule/)
for (const dir of ["content", "docs"]) {
  walk(path.join(PRIVATE, dir)).filter((f) => /\.(js|json|md)$/.test(f)).forEach((abs) => add(`source/${dir}/${path.relative(path.join(PRIVATE, dir), abs)}`, abs));
}
for (const f of ["assets/photos.json", "assets/media.json", "capsule.json"]) {
  const abs = path.join(PRIVATE, f);
  if (existsSync(abs)) add(`source/${f}`, abs);
}

// 2. encrypt -------------------------------------------------------------
mkdirSync(VAULT_DIR, { recursive: true });
const entries = {};
let written = 0, kept = 0, bytes = 0;
for (const { name, abs, plain: inMemory } of files) {
  const plain = inMemory ?? readFileSync(abs);
  const id = blobId(key, name, plain);
  const out = path.join(VAULT_DIR, id);
  if (existsSync(out)) kept++;
  else {
    writeFileSync(out, encrypt(plain, key, name));
    written++;
  }
  bytes += plain.length;
  entries[name] = {
    id,
    type: TYPES[path.extname(name).toLowerCase()] || "application/octet-stream",
    etag: createHash("sha256").update(plain).digest("hex").slice(0, 20),
    size: plain.length,
  };
}

// 3. prune + manifest ----------------------------------------------------
const live = new Set(Object.values(entries).map((e) => e.id));
let pruned = 0;
for (const f of readdirSync(VAULT_DIR)) {
  if (f.endsWith(".kv") && f !== MANIFEST_FILE && !live.has(f)) {
    unlinkSync(path.join(VAULT_DIR, f));
    pruned++;
  }
}
const manifest = { version: 1, sealedAt: new Date().toISOString(), entries };
writeFileSync(path.join(VAULT_DIR, MANIFEST_FILE), encrypt(Buffer.from(JSON.stringify(manifest)), key, "manifest"));

const served = Object.keys(entries).filter((n) => n.startsWith("app/")).length;
console.log(`✓ sealed ${files.length} files (${(bytes / 1048576).toFixed(1)} MB) → ${path.relative(ROOT, VAULT_DIR) || VAULT_DIR}`);
console.log(`  ${served} served after login · ${written} new/changed · ${kept} unchanged · ${pruned} removed`);

// 4. reminders -----------------------------------------------------------
const pending = [];
for (const abs of walk(path.join(PRIVATE, "content"))) {
  const text = readFileSync(abs, "utf8");
  const rel = path.relative(ROOT, abs);
  const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const approvals = (code.match(/approved:\s*false/g) || []).length;
  if (approvals) pending.push(`${rel}: ${approvals} item(s) awaiting your approval (hidden from Kanchi until approved: true)`);
  const todos = (text.match(/TODO\(personalize\)/g) || []).length;
  if (todos) pending.push(`${rel}: ${todos} TODO(personalize) note(s)`);
}
if (!files.some((f) => f.name.startsWith("app/audio/"))) pending.push("No audio files: the radio shows only the built-in music box (that’s fine).");
if (!existsSync(capsule)) pending.push("No capsule.json: the time capsule is hidden.");
if (pending.length) {
  console.log("\n  Before her birthday, have a look at:");
  pending.forEach((p) => console.log(`  • ${p}`));
}
console.log("\n  Commit vault/kanchi/ (it is encrypted). Never commit private/ or .env.local.");

function walk(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name.startsWith(".")) continue;
    const abs = path.join(dir, name);
    if (statSync(abs).isDirectory()) out.push(...walk(abs));
    else out.push(abs);
  }
  return out.sort();
}

function fail(msg) {
  console.error(`✗ ${msg}`);
  process.exit(1);
}
