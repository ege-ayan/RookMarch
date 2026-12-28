import { BLOCK_METRES } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { type Cover, layGround } from "../groundwork.ts";
import { baseCoats, baseShapes } from "../kit/bases.ts";
import { bankShapes } from "../kit/bocage.ts";
import { outside, type Rect } from "../kit/lines.ts";
import { type Coat, field, painted, patches, round, rows, way } from "../kit/paint.ts";
import { bed, craters, mound, plain, ridge, roadbed, sculpt, trench } from "../kit/sculpt.ts";
import { trackCoats } from "../kit/streets.ts";
import { rolling } from "../terrain.ts";
import {
  ABBEY,
  BASES,
  FALL,
  FIELDS,
  HILL,
  LEVEL,
  RAIL_LEVEL,
  RIVER,
  RIVER_LEVEL,
  ROADS,
  STREETS,
  SUMMIT,
  TRACKS,
  TRENCHES,
} from "./plan.ts";

const hills = (x: number, z: number): number =>
  42 + rolling(x, z, 90) * 12 + rolling(x + 700, z, 33) * 4 + rolling(x, z + 300, 11);

/** Grey rock breaks through the grass on the crest above the waterfall. */
const CREST: readonly FlatPlace[] = [
  [352, 120],
  [400, 176],
  [404, 222],
];

export const ground = sculpt(hills, [
  plain(LEVEL, [452, 222, 160, 230], 40),
  plain(45, [290, 250, 130, 300], 40),
  plain(46, [560, 340, 150, 210], 40),
  ridge(CREST, { reach: 40, rise: 14, top: 4 }),
  mound({ at: HILL, reach: 116, rise: 34, top: 14 }),
  mound({ at: [700, 160], reach: 70, rise: 12, top: 6 }),
  mound({ at: [560, 100], reach: 60, rise: 10, top: 4 }),
  plain(SUMMIT, [HILL[0] - 22, HILL[1] - 14, 36, 26], 16),
  plain(LEVEL, [ABBEY[0] - 4, ABBEY[1] - 4, ABBEY[2] + 8, ABBEY[3] + 8], 18),
  ...bankShapes(FIELDS),
  ...craters({ within: [430, 220, 270, 300], count: 80, seed: 14, widest: 4 }),
  ...craters({ within: [586, 170, 90, 80], count: 26, seed: 15, widest: 4 }),
  bed(RIVER.upper, { half: 3, level: RIVER_LEVEL.upper, bank: 1.1 }),
  bed(RIVER.lower, { half: 4, level: RIVER_LEVEL.lower, bank: 0.9 }),
  mound({ at: [FALL[0] - 2, FALL[1] + 12], reach: 13, rise: -4, top: 5 }),
  roadbed(
    [
      [391, -40, RAIL_LEVEL],
      [391, 680, RAIL_LEVEL],
    ],
    6,
  ),
  ...[...STREETS, ...ROADS].map(({ places, width }) => roadbed(places, width / 2)),
  ...baseShapes(BASES),
  ...TRENCHES.map((places) => trench(places)),
]);

const meadow: Cover = (x, z) => {
  const bare = rolling(x + 40, z, 26) * 0.7 + rolling(x, z, 4) * 0.3;
  return bare > 0.7 ? Material.soil : Material.grass;
};
/** Under the trees lies what fell from them. */
const litter = patches(3, Material.soil, Material.grass, Material.soil, Material.mud);
const dirt = patches(3, Material.gravel, Material.gravel, Material.soil, Material.gravel);
const cobbles = patches(2, Material.stone, Material.stone, Material.stone, Material.gravel);
const rock = patches(3, Material.stone, Material.stone, Material.grass, Material.gravel);
const CROPS: readonly Cover[] = [
  rows("south", 2, Material.wheat, Material.wheat, Material.soil),
  meadow,
  rows("east", 2, Material.soil, Material.grass),
  meadow,
  rows("east", 3, Material.hay, Material.wheat),
];

const flat = (places: readonly (readonly [number, number, number])[]): FlatPlace[] => places.map(([x, z]) => [x, z]);

/** Where the farms lie. The forest around them does not end in a straight line. */
const CLEARING: Rect = [282, 250, 444, 300];
const country: Cover = (x, z) => {
  const beyond = outside(CLEARING, x * BLOCK_METRES, z * BLOCK_METRES);
  return beyond > 6 + rolling(x, z + 60, 30) * 34 ? litter(x, z) : meadow(x, z);
};

const cover = painted(country, [
  round(HILL, 96, litter),
  way(CREST, 34, rock),
  round(HILL, 24, rock),
  ...FIELDS.map((rect, index): Coat => field(rect, CROPS[index % CROPS.length] ?? meadow)),
  field([452, 226, 156, 196], patches(4, Material.gravel, Material.grass, Material.soil, Material.grass)),
  field(ABBEY, patches(3, Material.grass, Material.grass, Material.gravel)),
  way(RIVER.upper, 12, rock),
  way(RIVER.lower, 14, patches(3, Material.gravel, Material.grass, Material.mud)),
  way(RIVER.upper, 6, () => Material.water),
  way(RIVER.lower, 8, () => Material.water),
  round([FALL[0] - 2, FALL[1] + 12], 7, () => Material.water),
  field([364, 402, 40, 44], dirt),
  ...ROADS.map(({ places, width }) => way(flat(places), width, dirt)),
  ...STREETS.map(({ places, width }) => way(flat(places), width, cobbles)),
  field([500, 302, 72, 26], cobbles),
  ...baseCoats(BASES, { yard: dirt, runway: patches(5, Material.grass, Material.gravel, Material.gravel) }),
  ...TRACKS.flatMap((places) => trackCoats(places, () => Material.gravel)),
]);

export function layLand(world: VoxelWorld): void {
  layGround(world, { surface: cover, below: Material.soil });
  letWaterFall(world);
}

/** Down a wall of rock into a pool. */
function letWaterFall(world: VoxelWorld): void {
  const [x, z] = [FALL[0] / BLOCK_METRES, FALL[1] / BLOCK_METRES];
  for (let row = -4; row < 14; row += 1) {
    for (let column = -9; column < 9; column += 1) {
      const [blockX, blockZ] = [x + column - 2, z + row];
      const here = world.groundAt(blockX, blockZ);
      const below = world.groundAt(blockX, blockZ + 1);
      if (here - below > 1) {
        const isWet = Math.abs(column) < 5;
        world.fill(
          { from: [blockX, below - 2, blockZ], to: [blockX + 1, here, blockZ + 1] },
          isWet ? Material.water : Material.stone,
        );
      }
    }
  }
}
