import { Material } from "../world/material.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";

/** In blocks, from a corner on the ground. */
type Footprint = { x: number; z: number; width: number; depth: number };

export function hangLamp(world: VoxelWorld, [x, y, z]: readonly [number, number, number]): void {
  world.fill({ from: [x, y, z], to: [x + 1, y + 1, z + 1] }, Material.lamp);
}

/** Stairs that wind up inside a tower to a floor at `top`. They start south of its north-east corner. */
export function climbTower(world: VoxelWorld, { x, z, width, depth }: Footprint, ground: number, top: number): void {
  const inside = { x: x + 1, z: z + 1, width: width - 2, depth: depth - 2 };
  const steps = stepsAround(inside);
  const first = inside.width - STAIR_WIDTH * 2 + 2;
  world.fill({ from: [x + 1, top - 1, z + 1], to: [x + width - 1, top, z + depth - 1] }, Material.wood);
  for (let rise = 0; ground + rise < top; rise += 1) {
    const step = steps[(first + rise) % steps.length];
    if (step !== undefined) {
      const level = ground + rise;
      const endX = step.x + step.width;
      const endZ = step.z + step.depth;
      world.fill({ from: [step.x, level, step.z], to: [endX, level + 1, endZ] }, Material.wood);
      world.fill({ from: [step.x, level + 1, step.z], to: [endX, level + 1 + STAIR_HEADROOM, endZ] }, Material.air);
    }
  }
}

const STAIR_WIDTH = 2;
/** A player of nearly four blocks, whose back is still over a step when they are two steps higher. */
const STAIR_HEADROOM = 6;

/** One turn of steps clockwise from the north-west: a landing in each corner, single blocks between. */
function stepsAround({ x, z, width, depth }: Footprint): Footprint[] {
  const right = x + width - STAIR_WIDTH;
  const bottom = z + depth - STAIR_WIDTH;
  const landing = { width: STAIR_WIDTH, depth: STAIR_WIDTH };
  const alongX = { width: 1, depth: STAIR_WIDTH };
  const alongZ = { width: STAIR_WIDTH, depth: 1 };
  const acrossSteps = Array.from({ length: width - STAIR_WIDTH * 2 }, (_, step) => step);
  const downSteps = Array.from({ length: depth - STAIR_WIDTH * 2 }, (_, step) => step);
  return [
    { x, z, ...landing },
    ...acrossSteps.map((step) => ({ x: x + STAIR_WIDTH + step, z, ...alongX })),
    { x: right, z, ...landing },
    ...downSteps.map((step) => ({ x: right, z: z + STAIR_WIDTH + step, ...alongZ })),
    { x: right, z: bottom, ...landing },
    ...acrossSteps.map((step) => ({ x: right - 1 - step, z: bottom, ...alongX })),
    { x, z: bottom, ...landing },
    ...downSteps.map((step) => ({ x, z: bottom - 1 - step, ...alongZ })),
  ];
}
