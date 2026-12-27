import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { colorOf } from "../scene/chunks/block-textures.ts";

/** How much lighter or darker the ground gets with every block that it rises. */
const LIGHT = { perBlock: 0.022, slope: 0.09, level: 41, most: 1.2 } as const;
const STEEPEST = 3;

/** What a column of blocks looks like from straight above, lit from the north-west, in shares of 255. */
export function reliefAt(world: VoxelWorld, x: number, z: number): [red: number, green: number, blue: number] {
  const top = world.topAt(x, z);
  const northWest = x === 0 || z === 0 ? top : world.topAt(x - 1, z - 1);
  return litBy(colorOf(world.materialAt(x, top - 1, z)), top, top - northWest);
}

/** A colour at a height, on ground that rises so much towards the south-east. Both are in blocks. */
export function litBy(
  [red, green, blue]: readonly [red: number, green: number, blue: number],
  top: number,
  rise: number,
): [red: number, green: number, blue: number] {
  const slope = Math.max(-STEEPEST, Math.min(STEEPEST, rise)) * LIGHT.slope;
  const light = Math.min(LIGHT.most, 1 + (top - LIGHT.level) * LIGHT.perBlock) + slope;
  return [Math.min(255, red * light), Math.min(255, green * light), Math.min(255, blue * light)];
}
