import type { Position } from "../movement/collision.ts";
import { BLOCK_METRES, WORLD_METRES } from "../world/dimensions.ts";
import { Material } from "../world/material.ts";
import { type BlockHit, firstBlock, placeBetween } from "../world/raycast.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { scatter, woodland } from "./terrain.ts";

/** Around the world of blocks the land is made of columns this wide, which nothing breaks. */
export const COLUMN_METRES = 4;
const COLUMN_BLOCKS = COLUMN_METRES / BLOCK_METRES;
/** Above this share of `woodland` there are trees. */
const WOOD_SHARE = 0.6;
/** No wood comes closer to the world of blocks, in columns. */
const CLEARING_COLUMNS = 3;

/** How far apart a line is checked for columns, in metres. */
const COLUMN_STEP = 1;

export type LandColumn = { top: number; isWood: boolean };

/** A column of the land around the world of blocks, by its number eastwards and southwards from the world's corner. */
export function landColumn(world: VoxelWorld, column: number, row: number): LandColumn {
  const [x, z] = [(column + 0.5) * COLUMN_BLOCKS, (row + 0.5) * COLUMN_BLOCKS];
  const ground = world.groundAt(x, z);
  const isWood = world.isWooded && columnsAway(column, row) >= CLEARING_COLUMNS && woodland(x, z) > WOOD_SHARE;
  const height = isWood ? ground + 9 + (scatter(column, row) % 5) : ground;
  return { top: height * BLOCK_METRES, isWood };
}

/** Whether a place lies over the world of blocks, where people and tanks may be. */
export function isOverGround([x, , z]: Position): boolean {
  return x >= 0 && x < WORLD_METRES.x && z >= 0 && z < WORLD_METRES.z;
}

/** The height of the highest thing at a place, in metres. */
export function surfaceAt(world: VoxelWorld, x: number, z: number): number {
  if (isOverGround([x, 0, z])) {
    return world.topAt(Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)) * BLOCK_METRES;
  }
  return landColumn(world, Math.floor(x / COLUMN_METRES), Math.floor(z / COLUMN_METRES)).top;
}

/** The first thing on the straight line between two places, in the world of blocks or in the land around it, or null. */
export function firstObstacle(world: VoxelWorld, from: Position, to: Position): BlockHit | null {
  if (isOverGround(from) && isOverGround(to)) {
    return firstBlock(world, from, to);
  }
  const [enters, leaves] = shareOverGround(from, to);
  if (enters >= leaves) {
    return firstColumn(world, from, to, 0, 1);
  }
  const before = firstColumn(world, from, to, 0, enters);
  if (before !== null) {
    return before;
  }
  const block = firstBlock(world, placeBetween(from, to, enters), placeBetween(from, to, leaves));
  if (block !== null) {
    return { ...block, share: enters + block.share * (leaves - enters) };
  }
  return firstColumn(world, from, to, leaves, 1);
}

/** Which part of a line lies over the world of blocks. A hair less, so that its ends are not beside it. */
function shareOverGround(from: Position, to: Position): [enters: number, leaves: number] {
  const margin = 1e-4;
  let [enters, leaves] = [0, 1];
  for (const [axis, end] of [
    [0, WORLD_METRES.x],
    [2, WORLD_METRES.z],
  ] as const) {
    const way = to[axis] - from[axis];
    if (way === 0) {
      leaves = from[axis] >= 0 && from[axis] < end ? leaves : 0;
    } else {
      const one = (margin - from[axis]) / way;
      const other = (end - margin - from[axis]) / way;
      enters = Math.max(enters, Math.min(one, other));
      leaves = Math.min(leaves, Math.max(one, other));
    }
  }
  return [enters, leaves];
}

function firstColumn(world: VoxelWorld, from: Position, to: Position, start: number, end: number): BlockHit | null {
  const metres = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) * (end - start);
  const steps = Math.ceil(metres / COLUMN_STEP);
  for (let step = 0; step <= steps; step += 1) {
    const share = steps === 0 ? start : start + ((end - start) * step) / steps;
    const [x, y, z] = placeBetween(from, to, share);
    if (!isOverGround([x, y, z])) {
      const { top, isWood } = landColumn(world, Math.floor(x / COLUMN_METRES), Math.floor(z / COLUMN_METRES));
      if (y < top) {
        return { share, normal: [0, 1, 0], material: isWood ? Material.foliage : openLandOf(world) };
      }
    }
  }
  return null;
}

function openLandOf({ isWooded }: VoxelWorld): Material {
  return isWooded ? Material.grass : Material.sand;
}

/** How many columns lie between one and the world of blocks. */
function columnsAway(column: number, row: number): number {
  const [columns, rows] = [WORLD_METRES.x / COLUMN_METRES, WORLD_METRES.z / COLUMN_METRES];
  return Math.max(-column, column - columns + 1, -row, row - rows + 1) - 1;
}
