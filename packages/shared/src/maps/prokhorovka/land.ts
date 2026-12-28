import { BLOCK_METRES } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { type Cover, layGround } from "../groundwork.ts";
import { baseCoats, baseShapes } from "../kit/bases.ts";
import { type Coat, field, painted, patches, rows, way } from "../kit/paint.ts";
import { bed, craters, embankment, mound, plain, sculpt, trench } from "../kit/sculpt.ts";
import type { SitePlan } from "../kit/site-plan.ts";
import { streetCoats, streetShapes, trackCoats } from "../kit/streets.ts";
import { growSunflower } from "../kit/trees.ts";
import { rolling, scatter } from "../terrain.ts";
import {
  BASES,
  Crop,
  DITCHES,
  FARM,
  FIELDS,
  GULLIES,
  LANES,
  LEVEL,
  RAIL_LEVEL,
  RAILWAY,
  RIVER,
  RIVER_LEVEL,
  ROADS,
  STATION,
  TRENCHES,
} from "./plan.ts";

/** Wide waves of black earth. */
const steppe = (x: number, z: number): number => 41 + rolling(x, z, 110) * 7 + rolling(x + 400, z, 42) * 2.5;

export const ground = sculpt(steppe, [
  plain(LEVEL, [330, 220, 366, 226], 60),
  mound({ at: [406, 262], reach: 34, rise: 5, top: 6 }),
  mound({ at: [626, 384], reach: 34, rise: 5, top: 6 }),
  mound({ at: [544, 398], reach: 38, rise: 4 }),
  plain(LEVEL, FARM, 14),
  plain(LEVEL, [STATION[0] - 14, STATION[1] - 2, 110, 36], 16),
  ...craters({ within: [330, 190, 366, 290], count: 230, seed: 12, widest: 4.6 }),
  ...craters({ within: [180, 100, 660, 480], count: 140, seed: 13, widest: 4.6 }),
  bed(RIVER, { half: 4, level: RIVER_LEVEL, bank: 0.34 }),
  ...GULLIES.map((places) => bed(places, { half: 2.5, level: 37, bank: 0.7 })),
  embankment(RAILWAY, { half: 6, level: RAIL_LEVEL, bank: 1 }),
  ...DITCHES.map((places) => bed(places, { half: 1.6, level: 38, bank: 2.6 })),
  ...streetShapes(ROADS, LEVEL),
  ...baseShapes(BASES),
  ...TRENCHES.map((places) => trench(places)),
]);

const grassland: Cover = (x, z) => {
  const dry = rolling(x + 40, z, 30) * 0.7 + rolling(x, z, 5) * 0.3;
  // Dry on the crests, and only at the edges a mixture of both.
  const share = (dry - 0.62) * 12;
  return (scatter(x, z) % 100) / 100 < share * 0.8 ? Material.hay : Material.grass;
};
const dust = patches(3, Material.soil, Material.soil, Material.gravel, Material.mud);
const yard = patches(3, Material.soil, Material.grass, Material.mud, Material.gravel);
/** Whole stretches of ripe corn have burnt. */
const burning =
  (crop: Cover): Cover =>
  (x, z) =>
    rolling(x + 77, z + 31, 24) * 0.8 + rolling(x, z, 5) * 0.2 > 0.66 ? Material.ash : crop(x, z);
const CROPS: Readonly<Record<Crop, Cover>> = {
  wheat: burning(rows("south", 3, Material.wheat, Material.wheat, Material.hay)),
  stubble: burning(rows("east", 2, Material.hay, Material.soil)),
  sunflowers: rows("south", 2, Material.soil, Material.grass),
  potatoes: rows("east", 2, Material.soil, Material.grass, Material.mud),
  clover: grassland,
};

const cover = painted(grassland, [
  ...FIELDS.map(({ rect, crop }): Coat => field(rect, CROPS[crop])),
  field(FARM, yard),
  field([STATION[0] - 14, STATION[1] - 2, 114, 36], patches(3, Material.gravel, Material.gravel, Material.soil)),
  way(RIVER, 22, patches(3, Material.grass, Material.mud, Material.grass)),
  way(RIVER, 8.5, () => Material.water),
  ...GULLIES.map((places) => way(places, 12, patches(3, Material.grass, Material.soil, Material.grass))),
  ...LANES.map((places) => way(places, 4.5, patches(3, Material.soil, Material.soil, Material.gravel))),
  way(RAILWAY, 26, grassland),
  way(RAILWAY, 13, () => Material.gravel),
  ...DITCHES.map((places) => way(places, 9, patches(2, Material.soil, Material.mud))),
  ...streetCoats(ROADS, { road: dust, pavement: patches(3, Material.soil, Material.grass) }),
  ...baseCoats(BASES, { yard: dust, runway: patches(5, Material.grass, Material.hay, Material.soil) }),
  ...[-2.6, 2.6].flatMap((aside) =>
    trackCoats(
      RAILWAY.map(([x, z]) => [x, z + aside]),
      () => Material.gravel,
    ),
  ),
]);

export function layLand(world: VoxelWorld): void {
  layGround(world, { surface: cover, below: Material.soil });
}

/** Corn as high as a man's knee, and sunflowers as high as his eyes. */
export function sowFields(world: VoxelWorld, plan: SitePlan): void {
  for (const { rect, crop } of FIELDS) {
    if (crop === Crop.wheat || crop === Crop.sunflowers) {
      sow(world, plan, rect, crop === Crop.wheat);
    }
  }
}

function sow(
  world: VoxelWorld,
  plan: SitePlan,
  [x, z, east, south]: (typeof FIELDS)[number]["rect"],
  isWheat: boolean,
) {
  for (let blockZ = z / BLOCK_METRES; blockZ < (z + south) / BLOCK_METRES; blockZ += 1) {
    for (let blockX = x / BLOCK_METRES; blockX < (x + east) / BLOCK_METRES; blockX += 1) {
      const level = world.groundAt(blockX, blockZ);
      const soil = world.materialAt(blockX, level - 1, blockZ);
      const isFree =
        plan.isFree(blockX * BLOCK_METRES, blockZ * BLOCK_METRES) && !world.isSolidAt(blockX, level, blockZ);
      // What burns first is the corn, and what lies on the ground there tells of it.
      if (isFree && isWheat && soil === Material.wheat && rolling(blockX, blockZ, 14) > 0.3) {
        world.fill({ from: [blockX, level, blockZ], to: [blockX + 1, level + 1, blockZ + 1] }, Material.wheat);
      } else if (isFree && !isWheat && soil === Material.soil && blockX % 4 < 1 && blockZ % 2 === 0) {
        growSunflower(world, blockX, blockZ);
      }
    }
  }
}
