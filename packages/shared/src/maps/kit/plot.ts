import type { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { BLOCKS } from "../layout.ts";

/** Which way the front of something looks. */
export const Front = { north: 0, east: 1, south: 2, west: 3 } as const;
export type Front = (typeof Front)[keyof typeof Front];

/** Where something stands: its north-western corner in blocks, and its size as seen from its front. */
export type PlotPlan = { x: number; z: number; width: number; depth: number; front: Front };

/** Blocks to the right along the front, up from the ground, and back from the front. */
export type Local = readonly [along: number, up: number, back: number];

/**
 * A piece of ground with coordinates of its own, so that a building is described only once and may look
 * any way. Whoever stands before its front has `along` 0 at their right hand when that front is north.
 */
export class Plot {
  readonly width: number;
  readonly depth: number;
  /** In blocks. */
  readonly ground: number;
  readonly #world: VoxelWorld;
  readonly #plan: PlotPlan;

  constructor(world: VoxelWorld, plan: PlotPlan, ground = groundUnder(world, plan)) {
    this.#world = world;
    this.#plan = plan;
    this.width = plan.width;
    this.depth = plan.depth;
    this.ground = ground;
  }

  /** The same for as long as the plot stays where it is. */
  get seed(): number {
    return this.#plan.x * 31 + this.#plan.z;
  }

  fill(from: Local, to: Local, material: Material): void {
    const [one, other] = [this.#cornerOf(from[0], from[2]), this.#cornerOf(to[0], to[2])];
    this.#world.fill(
      {
        from: [Math.min(one[0], other[0]), this.ground + from[1], Math.min(one[1], other[1])],
        to: [Math.max(one[0], other[0]), this.ground + to[1], Math.max(one[1], other[1])],
      },
      material,
    );
  }

  /** One column of a single block's width. */
  column(along: number, back: number, [bottom, top]: readonly [number, number], material: Material): void {
    this.fill([along, bottom, back], [along + 1, top, back + 1], material);
  }

  isSolid(along: number, up: number, back: number): boolean {
    const [x, z] = this.#blockAt(along, back);
    return this.#world.isSolidAt(x, this.ground + up, z);
  }

  /** `towardsWall` is the way from the ladder to the wall that it hangs on. */
  ladder(
    along: number,
    back: number,
    towardsWall: readonly [along: -1 | 0 | 1, back: -1 | 0 | 1],
    [bottom, top]: readonly [number, number],
  ): void {
    const [x, z] = this.#blockAt(along, back);
    const [wallX, wallZ] = this.#blockAt(along + towardsWall[0], back + towardsWall[1]);
    this.#world.addLadder({
      x,
      z,
      wall: [unit(wallX - x), unit(wallZ - z)],
      bottom: this.ground + bottom,
      top: this.ground + top,
    });
  }

  /** The block whose nearest corner to the origin of the plot is there. */
  #blockAt(along: number, back: number): readonly [x: number, z: number] {
    const [one, other] = [this.#cornerOf(along, back), this.#cornerOf(along + 1, back + 1)];
    return [Math.min(one[0], other[0]), Math.min(one[1], other[1])];
  }

  #cornerOf(along: number, back: number): readonly [x: number, z: number] {
    const { x, z, width, depth, front } = this.#plan;
    switch (front) {
      case Front.north:
        return [x + along, z + back];
      case Front.east:
        return [x + depth - back, z + along];
      case Front.south:
        return [x + width - along, z + depth - back];
      case Front.west:
        return [x + back, z + width - along];
    }
  }
}

function unit(way: number): -1 | 0 | 1 {
  if (way === 0) {
    return 0;
  }
  return way > 0 ? 1 : -1;
}

function groundUnder(world: VoxelWorld, { x, z, width, depth }: PlotPlan): number {
  const half = Math.floor(Math.min(width, depth) / 2);
  return world.groundAt(x + half, z + half);
}

/** In metres: the north-western corner, and how far it reaches east and south. */
export type Lot = readonly [x: number, z: number, east: number, south: number];

export function plotOf(world: VoxelWorld, [x, z, spanX, spanZ]: Lot, front: Front): Plot {
  const isTurned = front === Front.east || front === Front.west;
  const [width, depth] = isTurned ? [spanZ, spanX] : [spanX, spanZ];
  return new Plot(world, { x: x * BLOCKS, z: z * BLOCKS, width: width * BLOCKS, depth: depth * BLOCKS, front });
}
