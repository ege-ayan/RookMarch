import { BLOCK_METRES } from "../world/dimensions.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";

/** A place in metres. `y` is up. */
export type Position = readonly [x: number, y: number, z: number];
export type Axis = 0 | 1 | 2;

/** An upright box around a player. `feet` is the middle of its underside. */
export type Body = { feet: Position; halfWidth: number; height: number };

/** Keeps a body that touches a block from counting as inside it once its place is rounded to 32 bits. */
const TOLERANCE_BLOCKS = 1e-3;

const OTHER_AXES = [
  [1, 2],
  [0, 2],
  [0, 1],
] as const;

/** How far of `distance` metres along an axis the body can go before a block stops it. */
export function sweep(world: VoxelWorld, body: Body, axis: Axis, distance: number): number {
  const [low, high] = extent(body, axis);
  if (distance > 0) {
    const last = lastBlock(high + distance);
    for (let layer = lastBlock(high) + 1; layer <= last; layer += 1) {
      if (isLayerBlocked(world, body, axis, layer)) {
        return Math.max(0, layer * BLOCK_METRES - high);
      }
    }
    return distance;
  }
  const last = firstBlock(low + distance);
  for (let layer = firstBlock(low) - 1; layer >= last; layer -= 1) {
    if (isLayerBlocked(world, body, axis, layer)) {
      return Math.min(0, (layer + 1) * BLOCK_METRES - low);
    }
  }
  return distance;
}

/** Whether nothing solid is inside the body. */
export function isFree(world: VoxelWorld, body: Body): boolean {
  const [low, high] = extent(body, 1);
  for (let layer = firstBlock(low); layer <= lastBlock(high); layer += 1) {
    if (isLayerBlocked(world, body, 1, layer)) {
      return false;
    }
  }
  return true;
}

export function moved(body: Body, axis: Axis, distance: number): Body {
  const [x, y, z] = body.feet;
  const feet: Position = [axis === 0 ? x + distance : x, axis === 1 ? y + distance : y, axis === 2 ? z + distance : z];
  return { ...body, feet };
}

function isLayerBlocked(world: VoxelWorld, body: Body, axis: Axis, layer: number): boolean {
  const [across, along] = OTHER_AXES[axis];
  const [acrossLow, acrossHigh] = extent(body, across);
  const [alongLow, alongHigh] = extent(body, along);
  const block: [number, number, number] = [layer, layer, layer];
  for (block[across] = firstBlock(acrossLow); block[across] <= lastBlock(acrossHigh); block[across] += 1) {
    for (block[along] = firstBlock(alongLow); block[along] <= lastBlock(alongHigh); block[along] += 1) {
      if (world.isSolidAt(...block)) {
        return true;
      }
    }
  }
  return false;
}

function extent({ feet, halfWidth, height }: Body, axis: Axis): [low: number, high: number] {
  return axis === 1 ? [feet[1], feet[1] + height] : [feet[axis] - halfWidth, feet[axis] + halfWidth];
}

/** The block that holds the lower side of something at `metres`. */
function firstBlock(metres: number): number {
  return Math.floor(metres / BLOCK_METRES + TOLERANCE_BLOCKS);
}

/** The block that holds the upper side of something at `metres`. */
function lastBlock(metres: number): number {
  return Math.ceil(metres / BLOCK_METRES - TOLERANCE_BLOCKS) - 1;
}
