import { copyFile, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { ICONS } from "../src/addresses.ts";
import { inStudio, SITE } from "./session.ts";

/** Draws every size of the icon from its SVG, for the website and for the game. */
const PUBLIC = join(SITE, "public");
const GAME = join(SITE, "../client/public");
const SIZES = [
  [ICONS.touch, 180],
  [ICONS.small, 192],
  [ICONS.large, 512],
] as const;
const ICO_SIZE = 48;

const svg = await readFile(join(PUBLIC, ICONS.svg), "utf8");

await inStudio("card.html", { width: 512, height: 512 }, async (page) => {
  const draw = async (size: number): Promise<Buffer> => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>body { margin: 0 } svg { display: block; width: 100vw }</style>${svg}`);
    return page.screenshot({ type: "png" });
  };
  for (const [name, size] of SIZES) {
    await writeFile(join(PUBLIC, name), await draw(size));
  }
  await writeFile(join(PUBLIC, ICONS.ico), icoWith(await draw(ICO_SIZE), ICO_SIZE));
});
for (const name of Object.values(ICONS)) {
  await copyFile(join(PUBLIC, name), join(GAME, name));
}

/** An ICO file is a short list of pictures, and PNG is allowed among them. */
function icoWith(png: Buffer, size: number): Buffer {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(1, 4);
  head.writeUInt8(size, 6);
  head.writeUInt8(size, 7);
  head.writeUInt16LE(1, 10);
  head.writeUInt16LE(32, 12);
  head.writeUInt32LE(png.length, 14);
  head.writeUInt32LE(head.length, 18);
  return Buffer.concat([head, png]);
}
