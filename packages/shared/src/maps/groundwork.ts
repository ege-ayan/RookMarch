import { WORLD_BLOCKS } from "../world/dimensions.ts";
import { Material } from "../world/material.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";

/** Everything below is core on every map: a chunk of a single material takes no memory. */
const CORE_BLOCKS = 32;

/** What a piece of ground is covered with. It may differ from block to block. */
export type Cover = (x: number, z: number) => Material;

/** Fills the world up to its ground. */
export function layGround(world: VoxelWorld, { surface, below }: { surface: Material | Cover; below: Material }): void {
  const coverAt: Cover = typeof surface === "number" ? () => surface : surface;
  world.fill({ from: [0, 0, 0], to: [WORLD_BLOCKS.x, CORE_BLOCKS, WORLD_BLOCKS.z] }, Material.core);
  world.layGround(CORE_BLOCKS, coverAt, below);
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
