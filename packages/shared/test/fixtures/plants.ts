import { scatter } from "#/maps/terrain.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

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
