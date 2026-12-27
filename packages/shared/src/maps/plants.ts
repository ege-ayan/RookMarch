import { Material } from "../world/material.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { scatter } from "./terrain.ts";

/** Two blocks square and as high as a soldier. Many in a row are a hedge. */
export function growBush(world: VoxelWorld, x: number, z: number): void {
  const ground = world.groundAt(x, z);
  const height = 3 + (scatter(x, z) % 2);
  world.fill({ from: [x, ground, z], to: [x + 2, ground + height, z + 2] }, Material.foliage);
}

export function growTree(world: VoxelWorld, x: number, z: number): void {
  const ground = world.groundAt(x, z);
  const crown = ground + 7 + (scatter(x, z) % 4);
  world.fill({ from: [x - 3, crown, z - 3], to: [x + 5, crown + 4, z + 5] }, Material.foliage);
  world.fill({ from: [x - 4, crown + 1, z - 2], to: [x + 6, crown + 3, z + 4] }, Material.foliage);
  world.fill({ from: [x - 2, crown + 1, z - 4], to: [x + 4, crown + 3, z + 6] }, Material.foliage);
  world.fill({ from: [x - 1, crown + 4, z - 1], to: [x + 3, crown + 6, z + 3] }, Material.foliage);
  world.fill({ from: [x, ground, z], to: [x + 2, crown + 2, z + 2] }, Material.wood);
}

/** A small tree of an orchard, low enough to hide what stands under it from above. */
export function growFruitTree(world: VoxelWorld, x: number, z: number): void {
  const ground = world.groundAt(x, z);
  const crown = ground + 5;
  world.fill({ from: [x, ground, z], to: [x + 1, crown + 1, z + 1] }, Material.wood);
  world.fill({ from: [x - 2, crown, z - 2], to: [x + 3, crown + 3, z + 3] }, Material.foliage);
  world.fill({ from: [x - 1, crown + 3, z - 1], to: [x + 2, crown + 4, z + 2] }, Material.foliage);
}

/** A hedge on a bank of earth, too high to look or to jump over. Straight, from one place to another in blocks. */
export function growHedge(world: VoxelWorld, from: readonly [number, number], to: readonly [number, number]): void {
  const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
  for (let step = 0; step < steps; step += 1) {
    const x = from[0] + Math.round(((to[0] - from[0]) * step) / steps);
    const z = from[1] + Math.round(((to[1] - from[1]) * step) / steps);
    const ground = world.groundAt(x, z);
    const height = 5 + (scatter(x >> 2, z >> 2) % 3);
    world.fill({ from: [x, ground, z], to: [x + 2, ground + 1, z + 2] }, Material.soil);
    world.fill({ from: [x, ground + 1, z], to: [x + 2, ground + height, z + 2] }, Material.foliage);
  }
}

const FRONDS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
] as const;

/** A date palm: a bare trunk, and leaves that hang down from its top. */
export function growPalm(world: VoxelWorld, x: number, z: number): void {
  const top = world.groundAt(x, z) + 10 + (scatter(x, z) % 5);
  world.fill({ from: [x, world.groundAt(x, z), z], to: [x + 1, top, z + 1] }, Material.wood);
  world.fill({ from: [x - 1, top, z - 1], to: [x + 2, top + 1, z + 2] }, Material.foliage);
  for (const [east, south] of FRONDS) {
    for (let out = 1; out <= 5; out += 1) {
      const from = [x + east * out, top - Math.floor((out * out) / 9), z + south * out] as const;
      world.fill({ from, to: [from[0] + 1, from[1] + 1, from[2] + 1] }, Material.foliage);
    }
  }
}
