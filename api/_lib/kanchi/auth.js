/**
 * Password verification, signed session cookies and failed-attempt limiting.
 *
 * Passwords are never stored: the environment holds scrypt hashes produced by
 * `npm run kanchi:setup`. Input is normalised (trimmed, lower-cased) before
 * hashing so a phone's auto-capitalised first letter doesn't lock her out.
 */
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { now } from "./config.js";
import { isSecure } from "./http.js";

const scrypt = promisify(scryptCb);
const MAX_PASSWORD_LENGTH = 200;

export function normalizePassword(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export async function hashPassword(password, { N = 16384, r = 8, p = 1 } = {}) {
  const salt = randomBytes(16);
  const key = await scrypt(normalizePassword(password), salt, 64, { N, r, p });
  return ["scrypt", N, r, p, salt.toString("base64"), key.toString("base64")].join("$");
}

export async function verifyPassword(password, stored) {
  if (!stored || typeof password !== "string" || password.length > MAX_PASSWORD_LENGTH) return false;
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, N, r, p, saltB64, keyB64] = parts;
  const expected = Buffer.from(keyB64, "base64");
  const actual = await scrypt(normalizePassword(password), Buffer.from(saltB64, "base64"), expected.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/* ---------------------------------------------------------------- sessions */

const b64url = (buf) => Buffer.from(buf).toString("base64url");

function sign(payload, secret) {
  return b64url(createHmac("sha256", secret).update(payload).digest());
}

export function issueSession(cfg, role) {
  const ttl = role === "preview" ? cfg.previewTtl : cfg.guestTtl;
  const exp = Math.floor(now(cfg) / 1000) + ttl;
  const payload = ["v1", role, exp, b64url(randomBytes(9))].join(".");
  return { token: `${payload}.${sign(payload, cfg.sessionSecret)}`, ttl, exp };
}

export function verifyToken(cfg, token) {
  if (!token || token.length > 300) return null;
  const idx = token.lastIndexOf(".");
  if (idx < 0) return null;
  const payload = token.slice(0, idx);
  const given = Buffer.from(token.slice(idx + 1));
  const expected = Buffer.from(sign(payload, cfg.sessionSecret));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const [v, role, exp] = payload.split(".");
  if (v !== "v1" || (role !== "guest" && role !== "preview")) return null;
  if (!(Number(exp) * 1000 > now(cfg))) return null;
  // a guest token stops working the moment the site goes back to preview-only
  if (role === "guest" && cfg.mode === "preview") return null;
  return { role, exp: Number(exp) };
}

export function cookieName(request) {
  return isSecure(request) ? "__Host-kv" : "kv";
}

function readCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

export function readSession(cfg, request) {
  return verifyToken(cfg, readCookie(request, cookieName(request)));
}

export function sessionCookie(request, token, maxAge) {
  const secure = isSecure(request) ? "; Secure" : "";
  return `${cookieName(request)}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`;
}

export function clearedCookie(request) {
  const secure = isSecure(request) ? "; Secure" : "";
  return `${cookieName(request)}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secure}`;
}

/* ------------------------------------------------------------ rate limiting */
/*
 * Per-instance sliding window. Vercel Fluid Compute reuses instances, so this
 * catches casual guessing; the documented Vercel WAF rule on
 * /api/kanchi/login is the global backstop across instances.
 */
const WINDOW_MS = 15 * 60 * 1000;
const PER_IP = 8;
const PER_INSTANCE = 60;
const failures = new Map();
let instanceFailures = [];

function prune(list, t) {
  return list.filter((ts) => t - ts < WINDOW_MS);
}

export function rateLimitState(ip, t = Date.now()) {
  instanceFailures = prune(instanceFailures, t);
  const list = prune(failures.get(ip) || [], t);
  if (list.length) failures.set(ip, list);
  else failures.delete(ip);
  const blocked = list.length >= PER_IP || instanceFailures.length >= PER_INSTANCE;
  const oldest = blocked ? Math.min(...(list.length >= PER_IP ? list : instanceFailures)) : t;
  return { blocked, retryAfter: Math.max(1, Math.ceil((oldest + WINDOW_MS - t) / 1000)) };
}

export function recordFailure(ip, t = Date.now()) {
  failures.set(ip, [...prune(failures.get(ip) || [], t), t]);
  instanceFailures.push(t);
  if (failures.size > 5000) failures.clear(); // memory guard
}

export function clearFailures(ip) {
  failures.delete(ip);
}
