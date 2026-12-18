/**
 * The unsealed working copy in private/kanchi, in the shape the app reads.
 *
 *  dataJson()           the one private document the experience loads after
 *                       sign-in: { content, photos, media }. seal.mjs encrypts
 *                       it as app/data.json.
 *  workingCopyReader()  `npm run dev` only: answers vault reads straight from
 *                       private/, so edits show up on reload without sealing.
 *                       The sign-in and birthday-lock checks still run first.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const PRIVATE = path.join(ROOT, "private", "kanchi");

// A child process, so every call sees the content files as they are now
// (Node caches ES modules for the life of a process).
const READ_DATA = `
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const dir = process.env.KANCHI_PRIVATE;
const json = (f, fallback) => (existsSync(path.join(dir, f)) ? JSON.parse(readFileSync(path.join(dir, f), "utf8")) : fallback);
const content = (await import(pathToFileURL(path.join(dir, "content/index.js")).href)).default;
// only what the page uses: no original file names, editing notes or the list of photos left out
const raw = json("assets/photos.json", { photos: {} }).photos || {};
const photos = { photos: Object.fromEntries(Object.entries(raw).map(([id, p]) => [id, { w: p.w, h: p.h, files: p.files, lqip: p.lqip, alt: p.alt }])) };
process.stdout.write(JSON.stringify({ content, photos, media: json("assets/media.json", { audio: [] }) }));
`;

/** @returns {Buffer} the JSON body of app/data.json */
export function dataJson(dir = PRIVATE) {
  if (!existsSync(path.join(dir, "content/index.js"))) throw new Error(`no content at ${path.relative(ROOT, dir)}/content/index.js`);
  return execFileSync(process.execPath, ["--input-type=module", "-e", READ_DATA], {
    env: { ...process.env, KANCHI_PRIVATE: dir },
    maxBuffer: 32 * 1024 * 1024,
  });
}

const TYPES = {
  ".webp": "image/webp", ".avif": "image/avif", ".jpg": "image/jpeg", ".png": "image/png",
  ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".aac": "audio/aac", ".ogg": "audio/ogg",
  ".opus": "audio/ogg", ".webm": "audio/webm", ".wav": "audio/wav",
};

const entry = (body, type) => ({ body, type, etag: `"${createHash("sha256").update(body).digest("hex").slice(0, 20)}"` });

/** Same contract as readEntry() in api/_lib/kanchi/vault.js. */
export function workingCopyReader(dir = PRIVATE) {
  return async (name) => {
    if (name === "app/data.json") return entry(dataJson(dir), "application/json; charset=utf-8");
    if (name === "capsule/letter.json") {
      const file = path.join(dir, "capsule.json");
      return existsSync(file) ? entry(readFileSync(file), "application/json; charset=utf-8") : null;
    }
    const m = /^app\/(photos|audio)\/([\w][\w.-]*)$/.exec(name);
    if (!m) return null;
    const file = path.join(dir, "assets", m[1], m[2]);
    const type = TYPES[path.extname(file).toLowerCase()];
    return type && existsSync(file) ? entry(readFileSync(file), type) : null;
  };
}
