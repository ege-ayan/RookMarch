import { defineConfig, devices } from "@playwright/test";

const ORIGIN = "http://localhost:8799";
const ci = process.env["CI"] !== undefined;
/** The tests draw without a graphics card, and look at what happens and not at how fine it is drawn. */
const COARSE = { origin: ORIGIN, localStorage: [{ name: "rookmarch.pictureHeight", value: "360" }] };

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // Every page draws the whole game. More of them at once leave the server no time to run the matches.
  workers: 3,
  // Some tests need three players, each drawn without a graphics card, on a computer that may be busy.
  timeout: 60_000,
  forbidOnly: ci,
  reporter: ci ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: ORIGIN,
    trace: "retain-on-failure",
    actionTimeout: 10_000,
    storageState: { cookies: [], origins: [COARSE] },
  },
  // The whole browser: the smaller one Playwright prefers without a window cannot lock the pointer.
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], channel: "chromium" } }],
  webServer: {
    // The production build on the Workers runtime: what ships is what is tested. Its state starts
    // empty, so that no room of an earlier run is found.
    command: 'pnpm build && pnpm --filter @rookmarch/server exec wrangler dev --port 8799 --persist-to "$(mktemp -d)"',
    url: ORIGIN,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
