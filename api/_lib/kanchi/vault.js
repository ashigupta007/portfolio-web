/**
 * Encrypted asset vault.
 *
 * The repository is public, so private files (her words, photos, music) are
 * committed only as AES-256-GCM ciphertext under vault/kanchi/.
 * File names are opaque HMACs; the manifest that maps logical paths to them
 * is itself encrypted. The key lives only in KANCHI_VAULT_KEY.
 *
 * Blob layout: "KV1" | iv (12) | tag (16) | ciphertext, AAD = "kanchi:" + name
 */
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

// KANCHI_VAULT_DIR lets local tests use a throwaway vault; it is ignored on Vercel.
export const VAULT_DIR = process.env.KANCHI_VAULT_DIR && !process.env.VERCEL
  ? path.resolve(process.env.KANCHI_VAULT_DIR)
  : path.join(process.cwd(), "vault", "kanchi");
export const MANIFEST_FILE = "manifest.kv";
const MAGIC = Buffer.from("KV1");

export function encrypt(plain, key, name) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(`kanchi:${name}`));
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([MAGIC, iv, cipher.getAuthTag(), body]);
}

export function decrypt(blob, key, name) {
  if (blob.length < 31 || !blob.subarray(0, 3).equals(MAGIC)) throw new Error("vault: bad blob");
  const decipher = createDecipheriv("aes-256-gcm", key, blob.subarray(3, 15));
  decipher.setAAD(Buffer.from(`kanchi:${name}`));
  decipher.setAuthTag(blob.subarray(15, 31));
  return Buffer.concat([decipher.update(blob.subarray(31)), decipher.final()]);
}

/** Opaque, deterministic file id: unchanged files keep their ciphertext. */
export function blobId(key, name, plain) {
  const digest = createHash("sha256").update(plain).digest("hex");
  return createHmac("sha256", key).update(`${name}\0${digest}`).digest("hex").slice(0, 32) + ".kv";
}

let manifestCache = null;

export async function loadManifest(key) {
  if (manifestCache && manifestCache.key.equals(key)) return manifestCache.manifest;
  const blob = await readFile(path.join(VAULT_DIR, MANIFEST_FILE));
  const manifest = JSON.parse(decrypt(blob, key, "manifest").toString("utf8"));
  manifestCache = { key, manifest };
  return manifest;
}

// `npm run dev` swaps in a reader for the unsealed files in private/ (see
// scripts/kanchi/working-copy.mjs). Nothing installs one on Vercel, and it
// is refused there anyway.
let workingCopy = null;
export function useWorkingCopy(reader) {
  workingCopy = process.env.VERCEL ? null : reader;
}

/** @returns {Promise<{body: Buffer, type: string, etag: string} | null>} */
export async function readEntry(key, name) {
  if (workingCopy) return workingCopy(name);
  const manifest = await loadManifest(key);
  const entry = manifest.entries[name];
  if (!entry) return null;
  const blob = await readFile(path.join(VAULT_DIR, entry.id));
  return { body: decrypt(blob, key, name), type: entry.type, etag: `"${entry.etag}"` };
}

export function resetVaultCacheForTests() {
  manifestCache = null;
}
