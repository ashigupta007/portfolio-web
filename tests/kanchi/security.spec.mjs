/**
 * Access protection for /kanchi. These run against production-like servers
 * (scripts/kanchi/serve.mjs + the built dist + a throwaway sealed vault).
 */
import { createHmac } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { expect, request, test } from "@playwright/test";
import { parseReply, toGaEvents } from "../../api/_lib/kanchi/reply.js";
import { PW, REPLY_DIR, SESSION_SECRET, url } from "./env.mjs";

// A few distinctive lines from the private letters (read at test time from the
// git-ignored content folder, so this public file never contains them).
function privatePhrases() {
  const letters = readFileSync(path.resolve("private/kanchi/content/finale.js"), "utf8");
  const phrases = [...letters.matchAll(/"([^"]{40,})"/g)].map((m) => m[1]).slice(0, 12);
  if (phrases.length < 4) throw new Error("could not read private phrases for the leak checks");
  return phrases;
}

// One real photo from the private list, chosen at test time (no names live here).
const PHOTO = (() => {
  const { photos } = JSON.parse(readFileSync(path.resolve("private/kanchi/assets/photos.json"), "utf8"));
  const [id, p] = Object.entries(photos).find(([, v]) => Object.keys(v.files).length > 1);
  const [small, large] = Object.keys(p.files).map(Number).sort((a, b) => a - b);
  return { id, small: `/kanchi/app/photos/${p.files[small]}`, large: `/kanchi/app/photos/${p.files[large]}` };
})();

let ipSeq = 0;
/** A fresh cookie jar from a distinct client address (keeps rate limits per test). */
async function client(server = "after") {
  const ip = `10.9.${process.pid % 250}.${++ipSeq % 250}`;
  return request.newContext({ baseURL: url(server), extraHTTPHeaders: { "X-Real-IP": ip } });
}
const login = (ctx, password) => ctx.post("/api/kanchi/login", { data: { password } });

const PRIVATE_PATHS = ["/kanchi/app/data.json", PHOTO.large, "/api/kanchi/vault?p=data.json"];

test.describe("without signing in", () => {
  test("the gate is neutral, unindexable and locked down", async () => {
    const ctx = await client();
    const res = await ctx.get("/kanchi");
    expect(res.status()).toBe(200);
    const h = res.headers();
    expect(h["x-robots-tag"]).toContain("noindex");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["content-security-policy"]).toContain("default-src 'self'");
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["referrer-policy"]).toBe("no-referrer");
    const html = await res.text();
    expect(html).toContain('name="robots" content="noindex');
    expect(html).not.toMatch(/og:image|twitter:image/);
    for (const p of privatePhrases()) expect(html.includes(p)).toBe(false);
    expect(html).not.toMatch(/googletagmanager|google-analytics|plausible|gtag\(/);
  });

  test("crawlers are asked to stay out, and told not to index", async () => {
    const ctx = await client();
    const robots = await (await ctx.get("/robots.txt")).text();
    expect(robots).toMatch(/^Disallow: \/kanchi$/m);
    expect(robots).toMatch(/^Disallow: \/api\/kanchi$/m);
    for (const p of ["/kanchi", "/kanchi/app/data.json", PHOTO.large, "/api/kanchi/session"]) {
      expect((await ctx.get(p)).headers()["x-robots-tag"], p).toContain("noindex");
    }
  });

  test("the session endpoint reveals nothing", async () => {
    const ctx = await client();
    const body = await (await ctx.get("/api/kanchi/session")).json();
    expect(body).toEqual({ authed: false });
  });

  for (const p of PRIVATE_PATHS) {
    test(`private ${p} is refused`, async () => {
      const ctx = await client();
      const res = await ctx.get(p);
      expect(res.status()).toBe(401);
      expect(res.headers()["cache-control"]).toContain("no-store");
      expect((await res.body()).length).toBeLessThan(200);
    });
  }

  test("the time capsule is refused", async () => {
    const ctx = await client();
    expect((await ctx.get("/api/kanchi/capsule")).status()).toBe(401);
  });

  test("original photos are not published at all", async () => {
    const ctx = await client();
    for (const p of ["/kanchi-ashish/photo.heic", "/kanchi-ashish/", "/private/kanchi/assets/photos.json", "/vault/kanchi/manifest.kv", "/.env.local"]) {
      expect((await ctx.get(p)).status(), p).toBe(404);
    }
  });

  test("a forged or tampered session cookie is ignored", async () => {
    const ctx = await client();
    const exp = Math.floor(Date.parse("2030-01-01") / 1000);
    const payload = `v1.preview.${exp}.abcdefghijkl`;
    const forged = `${payload}.${createHmac("sha256", "not-the-secret").update(payload).digest("base64url")}`;
    for (const cookie of [`kv=${forged}`, "kv=v1.preview.9999999999.x.y", "kv=garbage"]) {
      const res = await ctx.get("/kanchi/app/data.json", { headers: { Cookie: cookie } });
      expect(res.status(), cookie).toBe(401);
    }
  });

  test("an expired session is refused", async () => {
    const ctx = await client();
    const exp = Math.floor(Date.parse("2026-12-29T08:00:00+05:30") / 1000); // server clock is 09:00
    const payload = `v1.preview.${exp}.abcdefghijkl`;
    const token = `${payload}.${createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url")}`;
    const res = await ctx.get("/kanchi/app/data.json", { headers: { Cookie: `kv=${token}` } });
    expect(res.status()).toBe(401);
  });
});

test.describe("signing in", () => {
  test("a wrong password is refused, kindly and slowly", async () => {
    const ctx = await client();
    const t0 = Date.now();
    const res = await login(ctx, "definitely not it");
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ ok: false, error: "nope" });
    expect(Date.now() - t0).toBeGreaterThan(350);
    expect(res.headers()["set-cookie"]).toBeUndefined();
  });

  test("login refuses cross-site and non-JSON posts", async () => {
    const ctx = await client();
    const evil = await ctx.post("/api/kanchi/login", { data: { password: PW.guest }, headers: { Origin: "https://evil.example" } });
    expect(evil.status()).toBe(403);
    const form = await ctx.post("/api/kanchi/login", { form: { password: PW.guest } });
    expect(form.status()).toBe(403);
    expect((await ctx.get("/api/kanchi/login")).status()).toBe(405);
  });

  test("repeated failures are rate limited", async () => {
    const ctx = await client();
    const codes = [];
    for (let i = 0; i < 9; i++) codes.push((await login(ctx, `wrong ${i}`)).status());
    expect(codes.slice(0, 8).every((c) => c === 401)).toBe(true);
    const last = await login(ctx, PW.preview); // even the right password waits
    expect(last.status()).toBe(429);
    expect(Number(last.headers()["retry-after"])).toBeGreaterThan(0);
  });

  test("the cookie is HttpOnly and SameSite", async () => {
    const ctx = await client();
    const res = await login(ctx, PW.preview);
    expect(res.status()).toBe(200);
    const cookie = res.headers()["set-cookie"];
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\//);
  });

  test("passwords forgive capitals and stray spaces", async () => {
    const ctx = await client();
    const res = await login(ctx, `  ${PW.guest.toUpperCase().replace(/ /g, "   ")} `);
    expect(res.status()).toBe(200);
  });
});

test.describe("before her birthday", () => {
  test("her password works but the experience stays locked", async () => {
    const ctx = await client("before");
    const res = await login(ctx, PW.guest);
    expect(await res.json()).toMatchObject({ ok: true, role: "guest", locked: true });
    expect((await ctx.get("/kanchi/app/data.json")).status()).toBe(423);
    expect((await ctx.get(PHOTO.large)).status()).toBe(423);
    const s = await (await ctx.get("/api/kanchi/session")).json();
    expect(s).toMatchObject({ authed: true, role: "guest", locked: true });
  });

  test("the preview password sees everything early", async () => {
    const ctx = await client("before");
    await login(ctx, PW.preview);
    const app = await ctx.get("/kanchi/app/data.json");
    expect(app.status()).toBe(200);
    expect(app.headers()["cache-control"]).toMatch(/private/);
    expect(app.headers()["content-type"]).toContain("application/json");
    const data = await app.json();
    expect(Object.keys(data).sort()).toEqual(["content", "media", "photos"]);
    expect(data.photos.photos[PHOTO.id]).toBeTruthy();
    const photo = await ctx.get(PHOTO.large);
    expect(photo.status()).toBe(200);
    expect(photo.headers()["content-type"]).toBe("image/webp");
    const etag = photo.headers().etag;
    expect((await ctx.get(PHOTO.large, { headers: { "If-None-Match": etag } })).status()).toBe(304);
  });

  test("media can be streamed in byte ranges (iOS Safari needs this)", async () => {
    const ctx = await client("before");
    await login(ctx, PW.preview);
    const full = await ctx.get(PHOTO.small);
    const size = (await full.body()).length;
    const part = await ctx.get(PHOTO.small, { headers: { Range: "bytes=0-1" } });
    expect(part.status()).toBe(206);
    expect(part.headers()["content-range"]).toBe(`bytes 0-1/${size}`);
    expect((await part.body()).length).toBe(2);
    const bad = await ctx.get(PHOTO.small, { headers: { Range: `bytes=${size + 10}-` } });
    expect(bad.status()).toBe(416);
    const anon = await client("before");
    expect((await anon.get(PHOTO.small, { headers: { Range: "bytes=0-1" } })).status()).toBe(401);
  });

  test("the time capsule stays sealed for her, even with a session", async () => {
    const ctx = await client("after");
    await login(ctx, PW.guest);
    const res = await ctx.get("/api/kanchi/capsule");
    test.skip(res.status() === 404, "no capsule letter sealed");
    const body = await res.json();
    expect(body.sealed).toBe(true);
    expect(JSON.stringify(body)).not.toMatch(/Dear|Kanchi,|love/i);
  });
});

test.describe("preview-only mode", () => {
  test("her password does not work yet", async () => {
    const ctx = await client("previewOnly");
    expect((await login(ctx, PW.guest)).status()).toBe(401);
    expect((await login(ctx, PW.preview)).status()).toBe(200);
  });

  test("a guest session from birthday mode is not honoured", async () => {
    const a = await client("after");
    const res = await login(a, PW.guest);
    const token = /kv=([^;]+)/.exec(res.headers()["set-cookie"])[1];
    const b = await client("previewOnly");
    expect((await b.get("/kanchi/app/data.json", { headers: { Cookie: `kv=${token}` } })).status()).toBe(401);
  });
});

test.describe("after her birthday", () => {
  test("it simply stays open", async () => {
    const ctx = await client("nextYear");
    await login(ctx, PW.guest);
    expect((await ctx.get("/kanchi/app/data.json")).status()).toBe(200);
  });

  test("the time capsule opens on its date", async () => {
    const ctx = await client("nextYear");
    await login(ctx, PW.guest);
    const res = await ctx.get("/api/kanchi/capsule");
    test.skip(res.status() === 404, "no capsule letter sealed");
    const body = await res.json();
    expect(body.sealed).toBeFalsy();
    expect(JSON.stringify(body).length).toBeGreaterThan(200);
  });

  test("signing out ends the session", async () => {
    const ctx = await client("after");
    await login(ctx, PW.preview);
    expect((await ctx.get("/kanchi/app/data.json")).status()).toBe(200);
    expect((await ctx.post("/api/kanchi/logout", { data: {} })).status()).toBe(200);
    expect((await ctx.get("/kanchi/app/data.json")).status()).toBe(401);
  });

  test("private files only load inside the page, never on their own", async () => {
    const ctx = await client("after");
    await login(ctx, PW.preview);
    const asPage = { "Sec-Fetch-Site": "same-origin", "Sec-Fetch-Dest": "image" };
    expect((await ctx.get(PHOTO.large, { headers: asPage })).status()).toBe(200);
    const refused = [
      { "Sec-Fetch-Site": "none", "Sec-Fetch-Dest": "document" }, // address pasted into a new tab
      { "Sec-Fetch-Site": "same-origin", "Sec-Fetch-Dest": "document" }, // a link to it, opened as a page
      { "Sec-Fetch-Site": "cross-site", "Sec-Fetch-Dest": "image" }, // embedded by another site
      { "Sec-Fetch-Site": "same-site", "Sec-Fetch-Dest": "image" }, // another subdomain
    ];
    for (const headers of refused) {
      for (const p of [PHOTO.large, "/kanchi/app/data.json", "/api/kanchi/capsule"]) {
        expect((await ctx.get(p, { headers })).status(), `${p} ${JSON.stringify(headers)}`).toBe(403);
      }
    }
  });

  test("in a real browser, a photo shows in the page but not opened on its own", async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${url("after")}/kanchi`);
    await page.locator("#kg-pw").fill(PW.preview);
    await page.locator("#kg-pw").press("Enter");
    await expect(page.locator("#app [data-scene]")).toBeVisible({ timeout: 20_000 });
    const width = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return img.naturalWidth;
    }, PHOTO.large);
    expect(width).toBeGreaterThan(0);
    const direct = await page.goto(`${url("after")}${PHOTO.large}`);
    expect(direct.status()).toBe(403);
    const data = await page.goto(`${url("after")}/kanchi/app/data.json`);
    expect(data.status()).toBe(403);
    await context.close();
  });

  test("vault paths cannot wander", async () => {
    const ctx = await client("after");
    await login(ctx, PW.preview);
    for (const p of ["../manifest.kv", "..%2Fmanifest.kv", "/etc/passwd", "photos/../../source/content/index.js", "source/content/index.js"]) {
      const res = await ctx.get(`/api/kanchi/vault?p=${p}`);
      expect([400, 404], p).toContain(res.status());
    }
  });
});

test("her photo data carries only what the page needs", async () => {
  const ctx = await client("after");
  await login(ctx, PW.preview);
  const body = await (await ctx.get("/kanchi/app/data.json")).text();
  const { photos } = JSON.parse(body);
  expect(Object.keys(photos)).toEqual(["photos"]); // no list of photos left out, with notes
  for (const p of Object.values(photos.photos)) expect(Object.keys(p).sort()).toEqual(["alt", "files", "h", "lqip", "w"]);
  expect(body).not.toMatch(/IMG_\d|\.heic|notUsed/i); // no original file names
});

test.describe("her replies", () => {
  const coupon = { kind: "coupon", id: "t-coupon", at: Date.now(), title: "Test coupon, never real" };

  test("only a signed-in page that is open for her can send one", async () => {
    const out = await client("after");
    expect((await out.post("/api/kanchi/reply", { data: coupon })).status()).toBe(401);
    expect((await out.get("/api/kanchi/reply")).status()).toBe(405);

    const early = await client("before");
    await login(early, PW.guest);
    expect((await early.post("/api/kanchi/reply", { data: coupon })).status()).toBe(423);

    const ctx = await client("after");
    await login(ctx, PW.guest);
    const crossSite = { "Sec-Fetch-Site": "cross-site", "Sec-Fetch-Dest": "empty" };
    expect((await ctx.post("/api/kanchi/reply", { data: coupon, headers: crossSite })).status()).toBe(403);
    expect((await ctx.post("/api/kanchi/reply", { data: coupon, headers: { Origin: "https://elsewhere.example" } })).status()).toBe(403);
    expect((await ctx.post("/api/kanchi/reply", { data: JSON.stringify(coupon), headers: { "Content-Type": "text/plain" } })).status()).toBe(403);
    expect((await ctx.post("/api/kanchi/reply", { data: { ...coupon, kind: "anything" } })).status()).toBe(400);
    expect((await ctx.post("/api/kanchi/reply", { data: { kind: "letter", text: "x".repeat(13000) } })).status()).toBe(400);
    expect((await ctx.post("/api/kanchi/reply", { data: coupon })).status()).toBe(200);
  });

  test("a reply is saved as a note (locally; GA in production)", async () => {
    const ctx = await client("after");
    await login(ctx, PW.preview);
    const mark = `quiz-${Date.now()}`;
    const res = await ctx.post("/api/kanchi/reply", { data: { kind: "quiz", answers: [{ q: "Test question?", a: mark }] } });
    expect(res.status()).toBe(200);
    const dir = path.resolve(REPLY_DIR, "after");
    const notes = readdirSync(dir).map((f) => readFileSync(path.join(dir, f), "utf8"));
    const note = notes.find((t) => t.includes(mark));
    expect(note).toContain("Test question?");
    expect(note).toContain("preview login, not by her");
  });

  test("a long letter fits GA's limits and leaves out contact details", () => {
    const text = `Ashish,\n\nCall me on +91 98765 43210 or mail me@example.com. 29-12-2026 was lovely 😊\n${"so very ".repeat(480)}\nK`;
    const events = toGaEvents(parseReply({ kind: "letter", id: "abcd-1234", at: Date.now(), text }));
    expect(events.length).toBeGreaterThan(30);
    expect(events.length).toBeLessThanOrEqual(60);
    events.forEach((e, i) => {
      expect(e.name).toMatch(/^[a-z][a-z0-9_]{0,39}$/);
      expect(Object.keys(e.params).length).toBeLessThanOrEqual(25);
      for (const v of Object.values(e.params)) expect(String(v).length).toBeLessThanOrEqual(100);
      expect(e.params.line).toBe(String(i + 1).padStart(2, "0"));
    });
    const all = events.map((e) => e.params.text).join(" ");
    expect(all).not.toMatch(/98765|me@example/);
    expect(all).toContain("29-12-2026");
    expect(all).toContain("😊");
  });
});

test("the public build carries nothing private", () => {
  const dist = path.resolve("dist");
  expect(existsSync(dist)).toBe(true);
  expect(existsSync(path.join(dist, "kanchi-ashish"))).toBe(false);
  const phrases = privatePhrases();
  const walk = (d) => readdirSync(d).flatMap((n) => (statSync(path.join(d, n)).isDirectory() ? walk(path.join(d, n)) : [path.join(d, n)]));
  for (const f of walk(dist)) {
    expect(/\.(webp|heic|jpe?g)$/i.test(f) && /kanchi/i.test(f), f).toBe(false);
    if (!/\.(html|js|css|json|txt|xml)$/.test(f)) continue;
    const text = readFileSync(f, "utf8");
    for (const p of phrases) expect(text.includes(p), `${path.relative(dist, f)} leaks “${p.slice(0, 30)}…”`).toBe(false);
  }
});
