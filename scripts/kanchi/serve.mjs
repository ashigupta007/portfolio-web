/**
 * Production-like local server: serves dist/ the way Vercel does (clean URLs,
 * vercel.json headers, the /kanchi/app rewrite) and runs the real api/kanchi
 * handlers. Used by the Playwright suite and for previewing on a phone over
 * the LAN.   PORT=4310 node scripts/kanchi/serve.mjs [--host]
 */
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadLocalEnv, routeKanchi } from "./adapter.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DIST = path.join(ROOT, "dist");
const PORT = Number(process.env.PORT || 4310);
const HOST = process.argv.includes("--host") ? "0.0.0.0" : "127.0.0.1";

loadLocalEnv();
const vercel = JSON.parse(readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
const headerRules = (vercel.headers || []).map((r) => ({
  re: new RegExp(`^${r.source}$`),
  headers: Object.fromEntries(r.headers.map((h) => [h.key, h.value])),
}));

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2",
  ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml",
};

function headersFor(pathname) {
  const out = {};
  for (const rule of headerRules) if (rule.re.test(pathname)) Object.assign(out, rule.headers);
  return out;
}

function resolveStatic(pathname) {
  const clean = path.normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, "");
  const candidates = [clean, `${clean}.html`, path.join(clean, "index.html")];
  for (const c of candidates) {
    const file = path.join(DIST, c);
    if (file.startsWith(DIST) && existsSync(file) && statSync(file).isFile()) return file;
  }
  return null;
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://x");
  const extra = headersFor(pathname);
  const file = resolveStatic(pathname);
  if (file) {
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", ...extra });
    createReadStream(file).pipe(res);
    return;
  }
  if (await routeKanchi(req, res, extra)) return;
  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not found");
}).listen(PORT, HOST, () => console.log(`kanchi serve → http://${HOST}:${PORT}/kanchi`));
