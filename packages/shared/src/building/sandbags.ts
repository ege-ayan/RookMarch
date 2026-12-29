import { directionOf } from "../movement/angles.ts";
import type { Position } from "../movement/collision.ts";
import { BLOCK_METRES } from "../world/dimensions.ts";
import { Material } from "../world/material.ts";
import type { Block, VoxelWorld } from "../world/voxel-world.ts";

/** How far in front of its builder a wall stands, in blocks. */
const AHEAD = 3;
/** Whoever crouches behind so many blocks just sees over them. */
const HEIGHT = 2;
const COLUMNS = [-1, 0, 1] as const;
/** The ground may lie so many blocks higher or lower than under the builder's feet. */
const UNEVENNESS = 2;

/** The wall that someone puts up who stands there and looks that way. Empty where there is no room for one. */
export function sandbagWall(world: VoxelWorld, feet: Position, yaw: number): Block[] {
  const [lookX, , lookZ] = directionOf(yaw, 0);
  const isAlongX = Math.abs(lookX) > Math.abs(lookZ);
  const [aheadX, aheadZ] = isAlongX ? [Math.sign(lookX), 0] : [0, Math.sign(lookZ)];
  const [x, y, z] = [blockAt(feet[0]), blockAt(feet[1]), blockAt(feet[2])];
  return COLUMNS.flatMap((aside) => {
    const [columnX, columnZ] = [x + aheadX * AHEAD + aheadZ * aside, z + aheadZ * AHEAD + aheadX * aside];
    const floor = floorAt(world, columnX, y, columnZ);
    const layers = floor === null ? [] : Array.from({ length: HEIGHT }, (_, layer) => floor + layer);
    return layers
      .filter((layer) => !world.isSolidAt(columnX, layer, columnZ))
      .map((layer) => ({ place: [columnX, layer, columnZ] as const, material: Material.sandbag }));
  });
}

/** How far sandbags reach whose hands they steady, in blocks. */
const BRACE_BLOCKS = 4;

/** Whether somebody who stands there can rest a weapon on sandbags, or feels as safe as if they could. */
export function isNearSandbags(world: VoxelWorld, feet: Position): boolean {
  const [x, y, z] = [blockAt(feet[0]), blockAt(feet[1]), blockAt(feet[2])];
  for (let aside = -BRACE_BLOCKS; aside <= BRACE_BLOCKS; aside += 1) {
    for (let along = -BRACE_BLOCKS; along <= BRACE_BLOCKS; along += 1) {
      const isBag = (up: number): boolean => world.materialAt(x + aside, y + up, z + along) === Material.sandbag;
      if (isBag(0) || isBag(1)) {
        return true;
      }
    }
  }
  return false;
}

/** The lowest free block that lies on something near this height, or null. */
function floorAt(world: VoxelWorld, x: number, y: number, z: number): number | null {
  for (let floor = y - UNEVENNESS; floor <= y + UNEVENNESS; floor += 1) {
    if (world.isSolidAt(x, floor - 1, z) && !world.isSolidAt(x, floor, z)) {
      return floor;
    }
  }
  return null;
}

/** Feet that stand on a block are a little below its upper side after rounding. */
function blockAt(metres: number): number {
  return Math.floor(metres / BLOCK_METRES + 1e-3);
}
