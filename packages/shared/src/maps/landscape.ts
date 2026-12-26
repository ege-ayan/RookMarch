import type { Position } from "../movement/collision.ts";
import { BLOCK_METRES, WORLD_BLOCKS } from "../world/dimensions.ts";
import { Material } from "../world/material.ts";
import { type BlockHit, firstBlock, placeBetween } from "../world/raycast.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { scatter, woodland } from "./terrain.ts";
import { villageGround } from "./village.ts";

/** Where the world of blocks begins and ends, in metres. */
const GROUND = { from: 0, to: WORLD_BLOCKS.x * BLOCK_METRES } as const;
export const GROUND_MIDDLE = GROUND.to / 2;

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
export function landColumn(column: number, row: number): LandColumn {
  const [x, z] = [(column + 0.5) * COLUMN_BLOCKS, (row + 0.5) * COLUMN_BLOCKS];
  const ground = villageGround(x, z);
  const isWood = columnsAway(column, row) >= CLEARING_COLUMNS && woodland(x, z) > WOOD_SHARE;
  const height = isWood ? ground + 9 + (scatter(column, row) % 5) : ground;
  return { top: height * BLOCK_METRES, isWood };
}

/** Whether a place lies over the world of blocks, where people and tanks may be. */
export function isOverGround([x, , z]: Position): boolean {
  return x >= GROUND.from && x < GROUND.to && z >= GROUND.from && z < GROUND.to;
}

/** The height of the highest thing at a place, in metres. */
export function surfaceAt(world: VoxelWorld, x: number, z: number): number {
  if (isOverGround([x, 0, z])) {
    return world.topAt(Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)) * BLOCK_METRES;
  }
  return landColumn(Math.floor(x / COLUMN_METRES), Math.floor(z / COLUMN_METRES)).top;
}

/** The first thing on the straight line between two places, in the world of blocks or in the land around it, or null. */
export function firstObstacle(world: VoxelWorld, from: Position, to: Position): BlockHit | null {
  if (isOverGround(from) && isOverGround(to)) {
    return firstBlock(world, from, to);
  }
  const [enters, leaves] = shareOverGround(from, to);
  if (enters >= leaves) {
    return firstColumn(from, to, 0, 1);
  }
  const before = firstColumn(from, to, 0, enters);
  if (before !== null) {
    return before;
  }
  const block = firstBlock(world, placeBetween(from, to, enters), placeBetween(from, to, leaves));
  if (block !== null) {
    return { ...block, share: enters + block.share * (leaves - enters) };
  }
  return firstColumn(from, to, leaves, 1);
}

/** Which part of a line lies over the world of blocks. A hair less, so that its ends are not beside it. */
function shareOverGround(from: Position, to: Position): [enters: number, leaves: number] {
  const margin = 1e-4;
  let [enters, leaves] = [0, 1];
  for (const axis of [0, 2] as const) {
    const way = to[axis] - from[axis];
    if (way === 0) {
      leaves = from[axis] >= GROUND.from && from[axis] < GROUND.to ? leaves : 0;
    } else {
      const one = (GROUND.from + margin - from[axis]) / way;
      const other = (GROUND.to - margin - from[axis]) / way;
      enters = Math.max(enters, Math.min(one, other));
      leaves = Math.min(leaves, Math.max(one, other));
    }
  }
  return [enters, leaves];
}

function firstColumn(from: Position, to: Position, start: number, end: number): BlockHit | null {
  const metres = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) * (end - start);
  const steps = Math.ceil(metres / COLUMN_STEP);
  for (let step = 0; step <= steps; step += 1) {
    const share = steps === 0 ? start : start + ((end - start) * step) / steps;
    const [x, y, z] = placeBetween(from, to, share);
    if (!isOverGround([x, y, z])) {
      const { top, isWood } = landColumn(Math.floor(x / COLUMN_METRES), Math.floor(z / COLUMN_METRES));
      if (y < top) {
        return { share, normal: [0, 1, 0], material: isWood ? Material.foliage : Material.grass };
      }
    }
  }
  return null;
}

/** How many columns lie between one and the world of blocks. */
function columnsAway(column: number, row: number): number {
  const last = GROUND.to / COLUMN_METRES - 1;
  return Math.max(-column, column - last, -row, row - last) - 1;
}
