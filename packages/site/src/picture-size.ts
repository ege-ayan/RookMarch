import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
/** Each kind of WebP keeps its size in another place. */
const WebP = { extended: "VP8X", lossless: "VP8L", lossy: "VP8" } as const;
const sizes = new Map<string, { width: number; height: number }>();

/** How large a WebP picture of the site is, so that a page keeps room for it while it loads. */
export function sizeOf(address: string): { width: number; height: number } {
  const known = sizes.get(address);
  if (known !== undefined) {
    return known;
  }
  const size = sizeIn(readFileSync(join(ROOT, address)));
  sizes.set(address, size);
  return size;
}

function sizeIn(file: Buffer): { width: number; height: number } {
  const kind = file.toString("latin1", 12, 16);
  switch (kind.trim()) {
    case WebP.extended:
      return { width: file.readUIntLE(24, 3) + 1, height: file.readUIntLE(27, 3) + 1 };
    case WebP.lossless: {
      const bits = file.readUInt32LE(21);
      return { width: (bits % 2 ** 14) + 1, height: (Math.floor(bits / 2 ** 14) % 2 ** 14) + 1 };
    }
    case WebP.lossy:
      return { width: file.readUInt16LE(26) % 2 ** 14, height: file.readUInt16LE(28) % 2 ** 14 };
    default:
      throw new Error(`This is no WebP picture, but ${kind}.`);
  }
}
