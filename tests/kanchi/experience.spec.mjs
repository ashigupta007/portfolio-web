/**
 * The experience as she'd meet it: on a phone, through the gate, into the gift.
 * Screenshots land in test-results/kanchi-shots for visual review.
 */
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { PW, url } from "./env.mjs";

const SHOTS = path.resolve("test-results/kanchi-shots");
mkdirSync(SHOTS, { recursive: true });
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`) });

let ipSeq = 0;
test.beforeEach(async ({ context }) => {
  await context.setExtraHTTPHeaders({ "X-Real-IP": `10.7.${process.pid % 250}.${++ipSeq % 250}` });
});

function watch(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource.*(401|423)/.test(m.text()) && errors.push(m.text()));
  return errors;
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);

async function enter(page, server, password) {
  await page.goto(`${url(server)}/kanchi`);
  await page.locator("#kg-pw").fill(password);
  await page.getByRole("button", { name: "Let me in" }).click();
}

test.describe("the gate", () => {
  for (const [w, h] of [[320, 568], [360, 740], [375, 667], [390, 844], [414, 896], [430, 932], [768, 1024], [1280, 800]]) {
    test(`fits a ${w}×${h} screen`, async ({ page }) => {
      const errors = watch(page);
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`${url("after")}/kanchi`);
      await expect(page.getByRole("heading", { name: "Shhh…" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Let me in" })).toBeInViewport();
      expect(await overflow(page)).toBe(false);
      await shot(page, `gate-${w}x${h}`);
      expect(errors).toEqual([]);
    });
  }

  test("a wrong secret gets a gentle no, and the eye toggle works", async ({ page }) => {
    await page.goto(`${url("after")}/kanchi`);
    const input = page.locator("#kg-pw");
    await input.fill("nope nope");
    await expect(input).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show the secret" }).click();
    await expect(input).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide the secret" }).click();
    await page.getByRole("button", { name: "Let me in" }).click();
    await expect(page.locator(".kg-msg")).not.toBeEmpty();
    await shot(page, "gate-wrong");
    await expect(page.locator("#app")).toBeEmpty();
  });

  test("an empty secret is caught before it is sent", async ({ page }) => {
    await page.goto(`${url("after")}/kanchi`);
    let posted = false;
    page.on("request", (r) => r.url().includes("/api/kanchi/login") && (posted = true));
    await page.getByRole("button", { name: "Let me in" }).click();
    await expect(page.locator(".kg-msg")).toContainText("secret");
    expect(posted).toBe(false);
  });
});

test.describe("before midnight", () => {
  test("she sees a countdown, not the gift", async ({ page }) => {
    const errors = watch(page);
    await enter(page, "before", PW.guest);
    await expect(page.getByRole("heading", { name: "Not yet…" })).toBeVisible();
    await expect(page.locator('[data-u="days"]')).toHaveText("2");
    await expect(page.locator("#app")).toBeEmpty();
    await shot(page, "countdown");
    expect(errors).toEqual([]);
  });

  test("at midnight it opens by itself", async ({ page }) => {
    test.slow();
    await enter(page, "midnight", PW.guest);
    const countdown = page.getByRole("heading", { name: "Not yet…" });
    const app = page.locator("#app [data-scene]");
    await expect(countdown.or(app)).toBeVisible();
    // the servers boot ~80s before midnight, so normally we catch the countdown
    if (await countdown.isVisible()) {
      await shot(page, "countdown-last-minute");
      await expect(page.locator('[data-u="days"]')).toHaveText("0");
    } else test.info().annotations.push({ type: "note", description: "already past midnight when the test began" });
    await expect(app).toBeVisible({ timeout: 150_000 });
    await expect(page.locator("#kg-pw")).toHaveCount(0);
    await shot(page, "midnight-opened");
  });
});

test.describe("her birthday", () => {
  test("the right secret opens the gift, survives a reload, and signs out", async ({ page }) => {
    const errors = watch(page);
    await enter(page, "after", PW.guest);
    const scene = page.locator('#app [data-scene="gift"]');
    await expect(scene).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(1500);
    expect(await overflow(page)).toBe(false);
    await shot(page, "opened-gift");

    await page.reload();
    await expect(page.locator('#app [data-scene="gift"]')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("#kg-pw")).toHaveCount(0);

    await page.locator(".kv-top button").first().click();
    await page.getByRole("button", { name: /sign out/i }).click();
    await expect(page.getByRole("heading", { name: "Shhh…" })).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test("the letter ends with a photo strip she can save", async ({ page }) => {
  const errors = watch(page);
  await enter(page, "after", PW.preview);
  await expect(page.locator("#app [data-scene]")).toBeVisible({ timeout: 20_000 });
  await page.evaluate(() => { location.hash = "#letter"; location.reload(); });
  await page.locator(".lt-env").click({ force: true }); // it floats, so it's never "stable"
  await page.locator(".lt-skip").click();
  const keep = page.locator('.lt-actions [data-a="keep"]');
  await keep.scrollIntoViewIfNeeded();
  await expect(keep).toBeVisible({ timeout: 10_000 });
  const [download] = await Promise.all([page.waitForEvent("download"), keep.click()]);
  expect(download.suggestedFilename()).toMatch(/\.png$/);
  await shot(page, "letter-end");
  expect(errors).toEqual([]);
});

test.describe("every scene", () => {
  const index = readFileSync(path.resolve("src/kanchi/scenes/index.js"), "utf8");
  const ids = [...index.matchAll(/\{\s*id:\s*"([a-z]+)",\s*act:/g)].map((m) => m[1]);

  test.beforeEach(async ({ page }) => {
    await enter(page, "after", PW.preview);
    await expect(page.locator("#app [data-scene]")).toBeVisible({ timeout: 20_000 });
  });

  for (const id of ids) {
    test(`${id} opens cleanly`, async ({ page }) => {
      const errors = watch(page);
      await page.evaluate((h) => { location.hash = h; location.reload(); }, `#${id}`);
      const scene = page.locator(`#app [data-scene="${id}"]`);
      await expect(scene).toBeVisible({ timeout: 20_000 });
      await page.waitForTimeout(2200);
      expect(await overflow(page)).toBe(false);
      await shot(page, `scene-${String(ids.indexOf(id) + 1).padStart(2, "0")}-${id}`);
      expect(errors).toEqual([]);
    });
  }
});
