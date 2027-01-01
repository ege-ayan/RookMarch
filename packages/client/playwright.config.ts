import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { defineConfig, devices } from "@playwright/test";

const ORIGIN = "http://localhost:8799";
/** The production build on the Workers runtime, with its maps worked out: what ships is what is tested. */
const SERVE = "pnpm --filter @rookmarch/server rehearse --port 8799";
const ci = process.env["CI"] !== undefined;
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
    // Its state starts empty, so that no room of an earlier run is found. Wrangler makes the folder: every worker reads
    // this file too, and would leave one behind.
    command: `${SERVE} --persist-to "${join(tmpdir(), `rookmarch-${randomUUID()}`)}"`,
    url: ORIGIN,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
