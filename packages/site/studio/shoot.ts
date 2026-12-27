import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { chromium } from "@playwright/test";
import { createServer } from "vite";

import type { Studio } from "./studio.ts";

/** Takes the pictures of everything in the game anew, or only those whose name begins with the given word. */
const SITE = join(import.meta.dirname, "..");
const [wanted = ""] = process.argv.slice(2);

const server = await createServer({ root: SITE, configFile: false, server: { port: 5198 } });
await server.listen();
// The whole browser: the smaller one has no graphics to speak of.
const browser = await chromium.launch({ channel: "chromium" });
const page = await browser.newPage({ viewport: { width: 800, height: 800 } });
page.on("pageerror", (error) => {
  console.error(error);
});
await page.goto("http://localhost:5198/studio/index.html");
const studio = await page.waitForFunction(() => (window as Window & { studio?: Studio }).studio);
const names = await studio.evaluate((it) => it?.names ?? []);
for (const name of names.filter((one) => one.startsWith(wanted))) {
  const address = await studio.evaluate((it, one) => it?.take(one), name);
  const file = join(SITE, "src/pictures", `${name}.webp`);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, Buffer.from((address ?? "").split(",")[1] ?? "", "base64"));
}
await browser.close();
await server.close();
