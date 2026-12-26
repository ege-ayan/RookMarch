import type { Axis, Position } from "../movement/collision.ts";
import { BLOCK_METRES } from "./dimensions.ts";
import { Material } from "./material.ts";
import type { VoxelWorld } from "./voxel-world.ts";

/** Where a line first meets a block. */
export type BlockHit = {
  /** How much of the line lies before it, from 0 to 1. */
  share: number;
  /** The way out of the face that was met. */
  normal: Position;
  material: Material;
};

const AXES: readonly Axis[] = [0, 1, 2];

/** The first block on the straight line between two places, or null. The block that `from` is in counts too. */
export function firstBlock(world: VoxelWorld, from: Position, to: Position): BlockHit | null {
  const block: [number, number, number] = [blockOf(from[0]), blockOf(from[1]), blockOf(from[2])];
  const way: Position = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  // For each axis: the share of the line at which it enters the next block, and how much each block takes.
  const nextShares = AXES.map((axis) => shareOfNextBlock(from[axis], way[axis], block[axis]));
  const blockShares = AXES.map((axis) => Math.abs(BLOCK_METRES / way[axis]));
  let share = 0;
  let normal: Position = [0, 0, 0];
  while (share <= 1) {
    const material = world.materialAt(...block);
    if (material !== Material.air) {
      return { share, normal, material };
    }
    const axis = nearestAxis(nextShares);
    const direction = Math.sign(way[axis]);
    share = nextShares[axis] ?? Number.POSITIVE_INFINITY;
    nextShares[axis] = share + (blockShares[axis] ?? 0);
    block[axis] += direction;
    normal = [axis === 0 ? -direction : 0, axis === 1 ? -direction : 0, axis === 2 ? -direction : 0];
  }
  return null;
}

/** The place at a share of the way between two places. */
export function placeBetween(from: Position, to: Position, share: number): Position {
  return [
    from[0] + (to[0] - from[0]) * share,
    from[1] + (to[1] - from[1]) * share,
    from[2] + (to[2] - from[2]) * share,
  ];
}

function blockOf(metres: number): number {
  return Math.floor(metres / BLOCK_METRES);
}

function shareOfNextBlock(from: number, way: number, block: number): number {
  if (way === 0) {
    return Number.POSITIVE_INFINITY;
  }
  return ((way > 0 ? block + 1 : block) * BLOCK_METRES - from) / way;
}

function nearestAxis(shares: readonly number[]): Axis {
  const [x = 0, y = 0, z = 0] = shares;
  if (x <= y && x <= z) {
    return 0;
  }
  return y <= z ? 1 : 2;
}
