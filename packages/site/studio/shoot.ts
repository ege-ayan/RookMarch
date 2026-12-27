import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { inStudio, SITE } from "./session.ts";
import type { Studio } from "./studio.ts";

/** Takes the pictures of everything in the game anew, or only those whose name begins with the given word. */
const [wanted = ""] = process.argv.slice(2);

await inStudio("index.html", { width: 800, height: 800 }, async (page) => {
  const studio = await page.waitForFunction(() => (window as Window & { studio?: Studio }).studio);
  const names = await studio.evaluate((it) => it?.names ?? []);
  for (const name of names.filter((one) => one.startsWith(wanted))) {
    const address = await studio.evaluate((it, one) => it?.take(one), name);
    const file = join(SITE, "src/pictures", `${name}.webp`);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, Buffer.from((address ?? "").split(",")[1] ?? "", "base64"));
  }
});
