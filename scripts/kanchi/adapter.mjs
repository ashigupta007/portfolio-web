/**
 * Runs the Vercel Web-standard handlers in api/kanchi/ under a plain Node
 * http server (vite dev/preview middleware and scripts/kanchi/serve.mjs), so
 * local runs exercise exactly the code that ships.
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ROUTES = new Set(["login", "logout", "session", "vault", "capsule", "reply"]);

/** Load KANCHI_* from .env.local without overriding real env vars. */
export function loadLocalEnv(file = path.join(ROOT, ".env.local")) {
  if (process.env.KANCHI_NO_DOTENV || !existsSync(file)) return; // tests pass their own env
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*(KANCHI_[A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 64 * 1024) break;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function toWebRequest(req, url) {
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (Array.isArray(v)) v.forEach((x) => headers.append(k, x));
    else if (v != null) headers.set(k, v);
  }
  const init = { method: req.method, headers };
  if (req.method !== "GET" && req.method !== "HEAD") init.body = await readBody(req);
  return new Request(url, init);
}

async function send(res, response, extraHeaders = {}) {
  res.statusCode = response.status;
  for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  response.headers.forEach((v, k) => res.setHeader(k, v));
  const body = Buffer.from(await response.arrayBuffer());
  res.end(body);
}

/**
 * Handle /api/kanchi/* and the /kanchi/app/* rewrite. Returns true when the
 * request was answered.
 */
export async function routeKanchi(req, res, extraHeaders = {}) {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  let route = null;
  if (url.pathname.startsWith("/kanchi/app/")) {
    route = "vault";
    url.search = `?p=${encodeURIComponent(url.pathname.slice("/kanchi/app/".length))}`;
    url.pathname = "/api/kanchi/vault";
  } else {
    const m = url.pathname.match(/^\/api\/kanchi\/([a-z]+)$/);
    if (m && ROUTES.has(m[1])) route = m[1];
    else if (url.pathname.startsWith("/api/kanchi/")) {
      res.statusCode = 404;
      res.end();
      return true;
    }
  }
  if (!route) return false;
  const mod = await import(pathToFileURL(path.join(ROOT, "api/kanchi", `${route}.js`)).href);
  const handler = mod[req.method];
  if (!handler) {
    res.statusCode = 405;
    res.end();
    return true;
  }
  try {
    await send(res, await handler(await toWebRequest(req, url.href)), extraHeaders);
  } catch (err) {
    console.error("[kanchi] handler error", err);
    res.statusCode = 500;
    res.end();
  }
  return true;
}

/**
 * Connect middleware for vite. With `workingCopy`, private files are read
 * from private/kanchi instead of the sealed vault (for `npm run dev`).
 */
export function kanchiMiddleware({ workingCopy = false } = {}) {
  loadLocalEnv();
  // import the vault module by file URL: the same instance the handlers load
  const ready = workingCopy
    ? Promise.all([
        import(pathToFileURL(path.join(ROOT, "api/_lib/kanchi/vault.js")).href),
        import(pathToFileURL(path.join(ROOT, "scripts/kanchi/working-copy.mjs")).href),
      ]).then(([vault, wc]) => vault.useWorkingCopy(wc.workingCopyReader()))
    : Promise.resolve();
  return (req, res, next) => {
    ready.then(() => routeKanchi(req, res)).then((handled) => handled || next(), next);
  };
}
