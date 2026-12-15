import { defineConfig, devices } from "@playwright/test";
import { SERVERS } from "./env.mjs";

const last = Object.values(SERVERS).at(-1).port;

export default defineConfig({
  testDir: ".",
  outputDir: "../../test-results/kanchi",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 4,
  reporter: [["list"], ["html", { outputFolder: "../../playwright-report", open: "never" }]],
  use: {
    ...devices["iPhone 13"],
    browserName: "chromium",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "node tests/kanchi/servers.mjs",
    cwd: "../..",
    url: `http://127.0.0.1:${last}/api/kanchi/session`,
    timeout: 240_000,
    reuseExistingServer: !process.env.CI,
    stdout: "pipe",
  },
});
