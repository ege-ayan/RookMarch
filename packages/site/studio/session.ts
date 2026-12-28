import { join } from "node:path";

import { chromium, type Page } from "@playwright/test";
import { createServer } from "vite";

export const SITE = join(import.meta.dirname, "..");
const PORT = 5198;

/** Opens a page of the studio in a browser, does something with it, and closes everything again. */
export async function inStudio(
  file: string,
  viewport: { width: number; height: number },
  work: (page: Page) => Promise<void>,
): Promise<void> {
  const server = await createServer({ root: SITE, configFile: false, server: { port: PORT } });
  await server.listen();
  // Another studio may be at work on the usual port.
  const [address = `http://localhost:${PORT}/`] = server.resolvedUrls?.local ?? [];
  // The whole browser: the smaller one has no graphics to speak of.
  const browser = await chromium.launch({ channel: "chromium" });
  try {
    const page = await browser.newPage({ viewport });
    page.on("pageerror", (error) => {
      console.error(error);
    });
    await page.goto(`${address}studio/${file}`);
    await work(page);
  } finally {
    await browser.close();
    await server.close();
  }
}
