import { defineConfig, devices } from "@playwright/test";

const ORIGIN = "http://localhost:8799";
const ci = process.env["CI"] !== undefined;
/**
 * The production build on the Workers runtime, with its maps worked out: what ships is what is tested. In CI another
 * computer has built it.
 */
const SERVE = `pnpm --filter @rookmarch/server ${ci ? "serve" : "rehearse"} --port 8799`;
/** The tests draw without a graphics card, and look at what happens and not at how fine it is drawn. */
const COARSE = { origin: ORIGIN, localStorage: [{ name: "rookmarch.pictureHeight", value: "360" }] };
/**
 * How long a small computer may take to build the map and draw it, with two other games open. Any step may be the one
 * that waits for it.
 */
const LOADING_MS = 40_000;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // Every page draws the whole game on a large map, and a test opens up to three of them. More tests at once leave the
  // server no time to run the matches. The computer of CI is small, and takes only one.
  workers: ci ? 1 : 2,
  // Some tests need three players, who load the game one after the other, and then play.
  timeout: 4 * LOADING_MS,
  expect: { timeout: LOADING_MS },
  forbidOnly: ci,
  metadata: { locksPointer: ci },
  // The computers of CI are shared and now and then stall while a map loads. What passes only then is told as flaky.
  retries: ci ? 1 : 0,
  reporter: ci ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: ORIGIN,
    trace: "retain-on-failure",
    actionTimeout: LOADING_MS,
    storageState: { cookies: [], origins: [COARSE] },
  },
  // The whole browser: the smaller one Playwright prefers without a window cannot lock the pointer.
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], channel: "chromium" } }],
  webServer: {
    // Its state starts empty, so that no room of an earlier run is found.
    command: `${SERVE} --fresh`,
    url: ORIGIN,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
