import { BLOCK_METRES } from "#/world/dimensions.ts";
import type { Material } from "#/world/material.ts";

import type { FlatPlace } from "../game-map.ts";
import type { Cover } from "../groundwork.ts";
import { rolling, scatter } from "../terrain.ts";
import { finder, lineOf, type Nearby, outside, type Rect } from "./lines.ts";

/** Covers a part of the ground. `x` and `z` are in metres, and the cover is asked for blocks. */
export type Coat = Nearby<{ covers: (x: number, z: number) => boolean; cover: Cover }>;

/** What the ground is covered with, where the last coat that lies there counts. */
export function painted(base: Cover, coats: readonly Coat[]): Cover {
  const coatsAt = finder(coats.toReversed());
  return (blockX, blockZ) => {
    const [x, z] = [(blockX + 0.5) * BLOCK_METRES, (blockZ + 0.5) * BLOCK_METRES];
    const top = coatsAt(x, z).find((coat) => coat.covers(x, z));
    return (top?.cover ?? base)(blockX, blockZ);
  };
}

/** A way of so many metres' width from place to place. */
export function way(places: readonly FlatPlace[], width: number, cover: Cover): Coat {
  const line = lineOf(places);
  return {
    isNear: (x, z, metres) => line.isNear(x, z, width / 2 + metres),
    covers: (x, z) => line.away(x, z) < width / 2,
    cover,
  };
}

export function field(rect: Rect, cover: Cover): Coat {
  return {
    isNear: (x, z, metres) => outside(rect, x, z) <= metres,
    covers: (x, z) => outside(rect, x, z) === 0,
    cover,
  };
}

/** A round place, a pond or burnt ground. */
export function round([middleX, middleZ]: FlatPlace, reach: number, cover: Cover): Coat {
  const away = (x: number, z: number): number => Math.hypot(x - middleX, z - middleZ);
  return { isNear: (x, z, metres) => away(x, z) < reach + metres, covers: (x, z) => away(x, z) < reach, cover };
}

/** Patches of a few materials with ragged edges, about so many blocks wide. Whichever is named more often covers more. */
export function patches(size: number, ...materials: readonly [Material, ...Material[]]): Cover {
  const [first] = materials;
  const salt = materials.length * 31;
  return (x, z) => {
    // Pushed aside by more than a patch is wide, or one would see that they are squares.
    const aside = rolling(x + salt, z, size * 1.7) * size * 3 + (scatter(x, z) % 3);
    const along = rolling(x, z + salt, size * 1.7) * size * 3 + (scatter(z, x) % 3);
    const patch = scatter(Math.floor((x + aside) / (size * 1.6)) + salt, Math.floor((z + along) / (size * 1.6)));
    return materials[patch % materials.length] ?? first;
  };
}

/** Stripes of so many blocks' width that run from the north to the south, or from the west to the east. */
export function rows(towards: "south" | "east", size: number, ...materials: readonly [Material, ...Material[]]): Cover {
  const [first] = materials;
  return (x, z) => materials[Math.floor({ south: x, east: z }[towards] / size) % materials.length] ?? first;
}
