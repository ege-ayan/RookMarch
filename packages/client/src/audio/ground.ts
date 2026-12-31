import { Material } from "@rookmarch/shared/world/material";

import { Recorded } from "./recorded.ts";

/** How a kind of ground sounds under a boot, and when a bullet hits it. */
type Ground = { step: Recorded; hit: Recorded };

const DIRT: Ground = { step: Recorded.stepDirt, hit: Recorded.hitGround };
const GRAVEL: Ground = { step: Recorded.stepGravel, hit: Recorded.hitGround };
const STONE: Ground = { step: Recorded.stepStone, hit: Recorded.hitStone };
const WOOD: Ground = { step: Recorded.stepWood, hit: Recorded.hitGround };
const SNOW: Ground = { step: Recorded.stepSnow, hit: Recorded.hitGround };
const WATER: Ground = { step: Recorded.stepWater, hit: Recorded.hitWater };
const METAL: Ground = { step: Recorded.stepWood, hit: Recorded.ricochet };

export const GROUNDS: Readonly<Record<Material, Ground>> = {
  [Material.air]: DIRT,
  [Material.core]: STONE,
  [Material.grass]: DIRT,
  [Material.soil]: DIRT,
  [Material.gravel]: GRAVEL,
  [Material.stone]: STONE,
  [Material.brick]: STONE,
  [Material.plaster]: STONE,
  [Material.wood]: WOOD,
  [Material.roofTile]: STONE,
  [Material.concrete]: STONE,
  [Material.sandbag]: DIRT,
  [Material.foliage]: DIRT,
  [Material.hay]: DIRT,
  [Material.slate]: STONE,
  [Material.metal]: METAL,
  [Material.rust]: METAL,
  [Material.rubble]: GRAVEL,
  [Material.mud]: DIRT,
  [Material.sand]: DIRT,
  [Material.clay]: STONE,
  [Material.sootyBrick]: STONE,
  [Material.cloth]: DIRT,
  [Material.lamp]: STONE,
  [Material.snow]: SNOW,
  [Material.ice]: STONE,
  [Material.water]: WATER,
  [Material.asphalt]: STONE,
  [Material.whitewash]: STONE,
  [Material.ochre]: STONE,
  [Material.needles]: DIRT,
  [Material.birch]: WOOD,
  [Material.wheat]: DIRT,
  [Material.copper]: METAL,
  [Material.ash]: STONE,
  [Material.canvas]: DIRT,
  [Material.carpet]: DIRT,
  [Material.wallpaper]: STONE,
  [Material.marble]: STONE,
  [Material.panelling]: WOOD,
  [Material.parquet]: WOOD,
  [Material.tile]: STONE,
  [Material.brass]: METAL,
};
