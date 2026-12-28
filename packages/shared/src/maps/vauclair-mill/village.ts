import { Material } from "#/world/material.ts";
import type { BlockBox, VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import type { Cover } from "../groundwork.ts";
import { boxFrom, Grounds, type Origin, type Spot } from "../kit/grounds.ts";
import { scatter } from "../terrain.ts";

/** The north-western corner of the walled village, in metres. All its places are counted from there. */
export const CORNER = { x: 208, z: 112 } as const;
/** So many metres square. */
export const SIDE = 96;
/** The level that it stands on, in blocks. */
export const LEVEL = 40;

export const ORIGIN: Origin = { ...CORNER, level: LEVEL };

export function inWorld([east, south]: FlatPlace): FlatPlace {
  return [CORNER.x + east, CORNER.z + south];
}

export function boxBetween(from: Spot, to: Spot): BlockBox {
  return boxFrom(ORIGIN, from, to);
}

/** Builds in the coordinates of the village. */
export class Village extends Grounds {
  constructor(world: VoxelWorld) {
    super(world, ORIGIN);
  }
}

export const cobbles: Cover = (x, z) => (scatter(x >> 1, z >> 1) % 9 === 0 ? Material.gravel : Material.stone);
export const gravel: Cover = (x, z) => (scatter(x >> 2, z >> 2) % 6 === 0 ? Material.soil : Material.gravel);
export const mud: Cover = (x, z) => (scatter(x >> 2, z >> 1) % 4 === 0 ? Material.soil : Material.mud);
export const earth: Cover = (x, z) => (scatter(x >> 2, z >> 2) % 5 === 0 ? Material.grass : Material.soil);
