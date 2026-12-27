import { WORLD_BLOCKS } from "../world/dimensions.ts";
import { Material } from "../world/material.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import type { FlatPlace } from "./game-map.ts";

/** Everything below is core on every map: a chunk of a single material takes no memory. */
const CORE_BLOCKS = 32;

/** Fills the world up to its ground. */
export function layGround(world: VoxelWorld, { surface, below }: { surface: Material; below: Material }): void {
  world.fill({ from: [0, 0, 0], to: [WORLD_BLOCKS.x, CORE_BLOCKS, WORLD_BLOCKS.z] }, Material.core);
  for (let z = 0; z < WORLD_BLOCKS.z; z += 1) {
    for (let x = 0; x < WORLD_BLOCKS.x; x += 1) {
      const height = world.groundAt(x, z);
      world.fill({ from: [x, CORE_BLOCKS, z], to: [x + 1, height - 1, z + 1] }, below);
      world.fill({ from: [x, height - 1, z], to: [x + 1, height, z + 1] }, surface);
    }
  }
}

/** Gives one column of the ground another surface. */
export function pave(world: VoxelWorld, x: number, z: number, material: Material): void {
  const height = world.groundAt(x, z);
  world.fill({ from: [x, height - 1, z], to: [x + 1, height, z + 1] }, material);
}

/** From the middle of a pit to the outside of its sandbags, in blocks. */
export const PIT_BLOCKS = { flak: 5, nest: 4 } as const;

export type PitPlan = {
  /** Its middle, in blocks. */
  x: number;
  z: number;
  reach: number;
  /** Which side it is open on. */
  open: readonly [east: -1 | 0 | 1, south: -1 | 0 | 1];
};

/** A ring of sandbags on level ground. Whatever stood there before is gone. */
export function buildPit(world: VoxelWorld, { x, z, reach, open }: PitPlan): void {
  const low = world.groundAt(x, z);
  const high = low + 2;
  const inner = reach - 1;
  world.fill({ from: [x - reach, low, z - reach], to: [x + reach, low + 8, z + reach] }, Material.air);
  world.fill({ from: [x - reach, low - 1, z - reach], to: [x + reach, low, z + reach] }, Material.soil);
  world.fill({ from: [x - reach, low, z - reach], to: [x + reach, high, z + reach] }, Material.sandbag);
  world.fill({ from: [x - inner, low, z - inner], to: [x + inner, high, z + inner] }, Material.air);
  const [edgeX, edgeZ] = [x + open[0] * (reach - 0.5), z + open[1] * (reach - 0.5)];
  const [halfX, halfZ] = [open[0] === 0 ? 2 : 0.5, open[1] === 0 ? 2 : 0.5];
  world.fill({ from: [edgeX - halfX, low, edgeZ - halfZ], to: [edgeX + halfX, high, edgeZ + halfZ] }, Material.air);
}

/** What a piece of ground is covered with. It may differ from block to block. */
export type Cover = (x: number, z: number) => Material;

/** Paves a way of so many blocks' width from place to place, in blocks. */
export function paveWay(world: VoxelWorld, places: readonly FlatPlace[], width: number, cover: Cover): void {
  for (const [index, to] of places.entries()) {
    const from = places[index - 1];
    if (from !== undefined) {
      paveStraight(world, [from, to], width / 2, cover);
    }
  }
}

function paveStraight(world: VoxelWorld, ends: readonly [FlatPlace, FlatPlace], reach: number, cover: Cover): void {
  const [xs, zs] = [ends.map(([x]) => x), ends.map(([, z]) => z)];
  for (let z = Math.floor(Math.min(...zs) - reach); z <= Math.max(...zs) + reach; z += 1) {
    for (let x = Math.floor(Math.min(...xs) - reach); x <= Math.max(...xs) + reach; x += 1) {
      if (wayTo(ends, x + 0.5, z + 0.5) < reach) {
        pave(world, x, z, cover(x, z));
      }
    }
  }
}

/** How far a place is from the straight line between two others. */
export function wayTo([from, to]: readonly [FlatPlace, FlatPlace], x: number, z: number): number {
  const [alongX, alongZ] = [to[0] - from[0], to[1] - from[1]];
  const length = alongX ** 2 + alongZ ** 2;
  const share = length === 0 ? 0 : ((x - from[0]) * alongX + (z - from[1]) * alongZ) / length;
  const nearest = Math.min(1, Math.max(0, share));
  return Math.hypot(x - from[0] - alongX * nearest, z - from[1] - alongZ * nearest);
}

export function paveArea(world: VoxelWorld, from: FlatPlace, to: FlatPlace, cover: Cover): void {
  for (let z = from[1]; z < to[1]; z += 1) {
    for (let x = from[0]; x < to[0]; x += 1) {
      pave(world, x, z, cover(x, z));
    }
  }
}
