import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { type Cover, layGround } from "../groundwork.ts";
import { baseCoats, baseShapes } from "../kit/bases.ts";
import { field, painted, patches, round, way } from "../kit/paint.ts";
import { bed, craters, mound, plain, sculpt, trench } from "../kit/sculpt.ts";
import { streetCoats, streetShapes } from "../kit/streets.ts";
import { rolling, scatter } from "../terrain.ts";
import { BASES, COLUMN, DITCH, LEVEL, PATHS, SPREE, SPREE_HALF, SPREE_LEVEL, STREETS, TRENCHES } from "./plan.ts";

const suburbs = (x: number, z: number): number => 42 + rolling(x, z, 60) * 4;

export const ground = sculpt(suburbs, [
  plain(LEVEL, [370, 60, 440, 520], 60),
  // Low hills and hollows of the park.
  mound({ at: [290, 300], reach: 34, rise: 5 }),
  mound({ at: [350, 366], reach: 24, rise: 3 }),
  mound({ at: [280, 470], reach: 34, rise: 4 }),
  mound({ at: [376, 512], reach: 28, rise: -5 }),
  mound({ at: [330, 262], reach: 26, rise: -5 }),
  ...craters({ within: [230, 236, 220, 320], count: 170, seed: 45, widest: 4.6 }),
  ...craters({ within: [456, 276, 90, 120], count: 40, seed: 46, widest: 4.6 }),
  ...craters({ within: [450, 60, 370, 520], count: 90, seed: 47, widest: 4 }),
  bed(SPREE, { half: SPREE_HALF, level: SPREE_LEVEL, bank: 2 }),
  bed(DITCH, { half: 2.5, level: 38, bank: 1.2 }),
  ...streetShapes(STREETS, LEVEL),
  ...baseShapes(BASES),
  ...TRENCHES.map((places) => trench(places)),
]);

const lawn: Cover = (x, z) => {
  const burnt = rolling(x + 300, z, 22) * 0.7 + rolling(x, z, 5) * 0.3;
  if (burnt > 0.62) {
    return scatter(x >> 1, z) % 3 === 0 ? Material.ash : Material.soil;
  }
  return burnt > 0.55 ? Material.mud : Material.grass;
};
const rubbish = patches(2, Material.rubble, Material.gravel, Material.ash, Material.soil, Material.gravel);
const road: Cover = (x, z) => {
  const broken = rolling(x, z + 70, 11) * 0.7 + rolling(x, z, 3) * 0.3;
  if (broken > 0.76) {
    return Material.rubble;
  }
  return broken > 0.71 ? Material.gravel : Material.asphalt;
};
const pavement = patches(3, Material.concrete, Material.concrete, Material.concrete, Material.rubble);
const cobbles = patches(2, Material.stone, Material.stone, Material.stone, Material.gravel, Material.stone);
const gravel = patches(2, Material.gravel, Material.gravel, Material.soil);

const cover = painted(lawn, [
  field([452, 60, 366, 100], rubbish),
  field([590, 226, 228, 340], rubbish),
  field([452, 412, 152, 174], rubbish),
  ...streetCoats(PATHS, { road: gravel, pavement: gravel }),
  field([484, 282, 62, 78], patches(4, Material.gravel, Material.soil, Material.grass, Material.ash)),
  way(
    [
      [482, 320],
      [546, 320],
    ],
    9,
    cobbles,
  ),
  round([376, 512], 13, () => Material.water),
  round([330, 262], 12, () => Material.water),
  way(SPREE, SPREE_HALF * 2 + 1, () => Material.water),
  way(DITCH, 5, () => Material.water),
  field([620, 378, 58, 52], cobbles),
  round(COLUMN, 24, road),
  round(COLUMN, 12, cobbles),
  ...baseCoats(BASES, { yard: rubbish, runway: road }),
  ...streetCoats(STREETS, { road, pavement }),
]);

export function layLand(world: VoxelWorld): void {
  layGround(world, { surface: cover, below: Material.soil });
}
