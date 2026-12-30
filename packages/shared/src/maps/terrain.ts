import type { FlatPlace } from "./game-map.ts";

/** Scatters a pair of whole numbers into a whole number that looks random but never changes. */
export function scatter(x: number, z: number): number {
  let mixed = Math.imul(x, 0x9e3779b1) ^ Math.imul(z, 0x85ebca6b);
  mixed = Math.imul(mixed ^ (mixed >>> 15), 0xc2b2ae35);
  return (mixed ^ (mixed >>> 13)) >>> 0;
}

/** Rolling hills: how many blocks of ground lie at a place, from 36 to 60. Below 32 every map is core throughout, which takes no memory. */
export function groundHeight(x: number, z: number): number {
  return 36 + rolling(x, z, 90) * 18 + rolling(x + 1000, z, 34) * 6;
}

/** From 0 to 1: how thickly trees grow at a place. */
export function woodland(x: number, z: number): number {
  return rolling(x + 5000, z + 3000, 120) * 0.7 + rolling(x, z + 7000, 40) * 0.3;
}

/** From 0 to 1, changing smoothly over about `size` blocks. */
export function rolling(x: number, z: number, size: number): number {
  const column = Math.floor(x / size);
  const row = Math.floor(z / size);
  const alongX = ease(x / size - column);
  const alongZ = ease(z / size - row);
  const near = blend(corner(column, row), corner(column + 1, row), alongX);
  const far = blend(corner(column, row + 1), corner(column + 1, row + 1), alongX);
  return blend(near, far, alongZ);
}

function corner(column: number, row: number): number {
  return (scatter(column, row) % 1024) / 1023;
}

function ease(ratio: number): number {
  return ratio * ratio * (3 - 2 * ratio);
}

function blend(from: number, to: number, ratio: number): number {
  return from + (to - from) * ratio;
}

/** A rectangle of level ground, in blocks. */
export type Pad = {
  from: readonly [x: number, z: number];
  to: readonly [x: number, z: number];
  level: number;
  /** Over how many blocks it blends into the land around it. */
  blend: number;
};

/** The hills with level ground cut into them. Where two pads meet, the later one counts for more. */
export function levelled(pads: readonly Pad[], x: number, z: number): number {
  let height = groundHeight(x, z);
  for (const { from, to, level, blend: reach } of pads) {
    const [asideX, asideZ] = [Math.max(from[0] - x, 0, x - to[0]), Math.max(from[1] - z, 0, z - to[1])];
    if (asideX < reach && asideZ < reach) {
      const share = Math.max(0, 1 - Math.hypot(asideX, asideZ) / reach);
      height = blend(height, level, ease(share));
    }
  }
  return height;
}

/** How far a place is from the straight line between two others. */
export function wayTo([from, to]: readonly [FlatPlace, FlatPlace], x: number, z: number): number {
  const [alongX, alongZ] = [to[0] - from[0], to[1] - from[1]];
  const length = alongX ** 2 + alongZ ** 2;
  const share = length === 0 ? 0 : ((x - from[0]) * alongX + (z - from[1]) * alongZ) / length;
  const nearest = Math.min(1, Math.max(0, share));
  return Math.hypot(x - from[0] - alongX * nearest, z - from[1] - alongZ * nearest);
}
