import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { type Cover, layGround } from "../groundwork.ts";
import { baseCoats, baseShapes } from "../kit/bases.ts";
import { field, painted, patches, round, rows, way } from "../kit/paint.ts";
import { bed, craters, mound, plain, ridge, sculpt, trench } from "../kit/sculpt.ts";
import { streetCoats, streetShapes, trackCoats } from "../kit/streets.ts";
import { rolling, scatter } from "../terrain.ts";
import {
  BASES,
  FORT,
  HILLS,
  LEVEL,
  MINE,
  POOLS,
  ROADS,
  SQUARE,
  STREETS,
  TEMPLE,
  THEATRE,
  TOWN,
  TRACK,
  TRENCHES,
  WADI,
  WADI_LEVEL,
} from "./plan.ts";

/** Dunes, higher in the open desert than where people live. */
const dunes = (x: number, z: number): number =>
  40 + rolling(x, z * 1.6, 54) * 8 + rolling(x + 300, z, 19) * 2.4 + rolling(x, z + 900, 7);

export const ground = sculpt(dunes, [
  ...HILLS.map(({ places, reach, rise }) => ridge(places, { reach, rise, top: 6 })),
  // Gullies in their flanks.
  ...HILLS.flatMap(({ places, reach }) =>
    places.map(([x, z], index) =>
      mound({ at: [x + 22, z + (index % 2 === 0 ? 20 : -20)], reach: reach * 0.4, rise: -7 }),
    ),
  ),
  plain(LEVEL, [430, 222, 164, 160], 34),
  plain(LEVEL, [FORT[0] - 4, FORT[1] - 4, FORT[2] + 8, FORT[3] + 8], 22),
  plain(LEVEL, [THEATRE[0] - 26, THEATRE[1] - 24, 52, 40], 18),
  plain(LEVEL, [TEMPLE[0] - 4, TEMPLE[1] - 4, 32, 24], 16),
  plain(LEVEL, [366, 392, 74, 72], 26),
  plain(LEVEL + 3, [MINE[0] - 40, MINE[1] - 20, 84, 34], 22),
  // A salt lake that is dry for most of the year.
  plain(39, [690, 460, 100, 40], 40),
  ...craters({ within: [330, 170, 364, 320], count: 130, seed: 91, widest: 4 }),
  bed(WADI, { half: 5, level: WADI_LEVEL, bank: 0.5 }),
  ...streetShapes(ROADS, LEVEL),
  ...streetShapes([{ places: TRACK, width: 7 }], LEVEL + 1),
  plain(LEVEL, TOWN, 6),
  ...baseShapes(BASES),
  ...TRENCHES.map((places) => trench(places)),
]);

const sand: Cover = (x, z) => {
  const stony = rolling(x + 900, z + 100, 34) * 0.75 + rolling(x, z, 6) * 0.25;
  if (stony > 0.68) {
    return scatter(x, z) % 3 === 0 ? Material.stone : Material.gravel;
  }
  return stony > 0.63 && scatter(x, z) % 2 === 0 ? Material.gravel : Material.sand;
};
const rock: Cover = (x, z) =>
  rolling(x, z, 9) * 0.7 + rolling(x + 70, z, 3) * 0.3 > 0.55 ? Material.stone : Material.sand;
const track = patches(3, Material.gravel, Material.sand, Material.gravel, Material.soil);
const paving = patches(2, Material.stone, Material.stone, Material.clay, Material.gravel);
const garden = rows("east", 3, Material.grass, Material.soil, Material.grass, Material.mud);

const cover = painted(sand, [
  ...HILLS.map(({ places, reach }) => way(places, reach * 1.25, rock)),
  field([690, 460, 100, 40], patches(5, Material.whitewash, Material.whitewash, Material.sand)),
  round([740, 480], 42, patches(4, Material.whitewash, Material.whitewash, Material.whitewash, Material.sand)),
  // Gardens along the wadi, between low walls.
  round([400, 424], 44, patches(6, Material.grass, Material.grass, Material.sand)),
  field([368, 396, 22, 30], garden),
  field([416, 404, 22, 34], garden),
  field([370, 440, 20, 22], garden),
  way(WADI, 11, patches(3, Material.gravel, Material.sand, Material.mud)),
  ...POOLS.map(([x, z, reach]) => round([x, z], reach, () => Material.water)),
  field([MINE[0] - 40, MINE[1] - 20, 84, 34], patches(4, Material.whitewash, Material.gravel, Material.sand)),
  field(TOWN, patches(2, Material.clay, Material.sand, Material.clay, Material.gravel)),
  field(SQUARE, paving),
  field([FORT[0], FORT[1], FORT[2], FORT[3]], patches(3, Material.gravel, Material.sand)),
  ...streetCoats(ROADS, { road: track, pavement: patches(2, Material.sand, Material.gravel, Material.sand) }),
  ...streetCoats(STREETS, { road: paving, pavement: paving }),
  ...baseCoats(BASES, { yard: track, runway: patches(4, Material.gravel, Material.gravel, Material.sand) }),
  ...trackCoats(TRACK, () => Material.gravel),
]);

export function layLand(world: VoxelWorld): void {
  layGround(world, { surface: cover, below: Material.sand });
}
