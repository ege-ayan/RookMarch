import { BLOCK_METRES } from "../world/dimensions.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import type { Position } from "./collision.ts";

/**
 * A ladder on a wall. `x` and `z` are the column of blocks that it hangs in, and `wall` leads from there
 * to the wall. It reaches from the block `bottom` up to the top of the wall, just below the block `top`.
 */
export type Ladder = {
  x: number;
  z: number;
  wall: readonly [x: -1 | 0 | 1, z: -1 | 0 | 1];
  bottom: number;
  top: number;
};

/** How far the middle of a climber may be from the wall, in metres, and how far beside the rungs. */
const REACH = { least: 0.2, most: 0.62, aside: 0.5 } as const;
/** Climbers may be this far above the top, to get their feet over the edge. */
const OVER_THE_TOP = 0.1;
const BELOW_THE_BOTTOM = 0.3;

/** The height that a climber's feet can get to, in metres. */
export function topOf({ top }: Ladder): number {
  return top * BLOCK_METRES + OVER_THE_TOP;
}

/** The ladder that someone with their feet there can hold on to, or null. It is gone where its wall is. */
export function ladderAt(world: VoxelWorld, feet: Position): Ladder | null {
  return (
    world.ladders.find((ladder) => isInReach(ladder, feet) && hasRung(world, ladder, rungAt(ladder, feet[1]))) ?? null
  );
}

/** Whether the wall still holds the rungs at the height of a block. */
export function hasRung(world: VoxelWorld, { x, z, wall }: Ladder, y: number): boolean {
  return world.isSolidAt(x + wall[0], y, z + wall[1]);
}

function rungAt({ bottom, top }: Ladder, height: number): number {
  return Math.min(top - 1, Math.max(bottom, Math.floor(height / BLOCK_METRES)));
}

function isInReach(ladder: Ladder, [x, y, z]: Position): boolean {
  const { wall, bottom } = ladder;
  const [middleX, middleZ] = [(ladder.x + 0.5) * BLOCK_METRES, (ladder.z + 0.5) * BLOCK_METRES];
  const toWall = BLOCK_METRES / 2 - (x - middleX) * wall[0] - (z - middleZ) * wall[1];
  const aside = Math.abs((x - middleX) * wall[1] - (z - middleZ) * wall[0]);
  return (
    toWall >= REACH.least &&
    toWall <= REACH.most &&
    aside <= REACH.aside &&
    y >= bottom * BLOCK_METRES - BELOW_THE_BOTTOM &&
    y <= topOf(ladder) + OVER_THE_TOP / 2
  );
}
