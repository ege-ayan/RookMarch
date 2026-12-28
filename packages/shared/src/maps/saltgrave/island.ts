import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { Grounds, type Origin } from "../kit/grounds.ts";

/** Where all places of the island are counted from, in metres. */
export const CORNER = { x: 460, z: 270 } as const;
/** The level of its quays, in blocks. */
const LEVEL = 40;
export const ORIGIN: Origin = { ...CORNER, level: LEVEL };

/** The land within its quays, in metres. */
export const LAND = { west: 4, east: 96, north: 4, south: 76 } as const;

export class Island extends Grounds {
  constructor(world: VoxelWorld) {
    super(world, ORIGIN);
  }
}

export function inWorld([east, south]: FlatPlace): FlatPlace {
  return [CORNER.x + east, CORNER.z + south];
}
