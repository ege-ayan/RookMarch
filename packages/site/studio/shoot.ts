import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { inStudio, SITE } from "./session.ts";
import type { Studio } from "./studio.ts";

/**
 * Takes the pictures of everything in the game anew, or only those whose name begins with the given word. Those of the
 * website are called `exhibits/…` and `plans/…`, and the small ones in the game `vehicles/…`, `weapons/…`, `maps/…`
 * and `games/…`.
 */
const CARDS = join(SITE, "../client/src/pictures");
const [wanted = ""] = process.argv.slice(2);

await inStudio("index.html", { width: 800, height: 800 }, async (page) => {
  const studio = await page.waitForFunction(() => (window as Window & { studio?: Studio }).studio);
  const names = await studio.evaluate((it) => it?.names ?? []);
  for (const name of names.filter((one) => one.startsWith(wanted))) {
    const address = await studio.evaluate((it, one) => it?.take(one), name);
    await save(join(SITE, "src/pictures", `${name}.webp`), address ?? "");
  }
  const cards = await studio.evaluate((it) => it?.cards ?? []);
  for (const name of cards.filter((one) => one.startsWith(wanted))) {
    const address = await studio.evaluate((it, one) => it?.takeCard(one), name);
    await save(join(CARDS, `${name}.webp`), address ?? "");
  }
});

/** Writes what a picture's address holds into a file. */
async function save(file: string, address: string): Promise<void> {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, Buffer.from(address.split(",")[1] ?? "", "base64"));
}
