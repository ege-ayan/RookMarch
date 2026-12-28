import { Material } from "../world/material.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import type { FlatPlace } from "./game-map.ts";
import { rolling, scatter } from "./terrain.ts";

/** What stays as it is. Trees bring their own snow, and what nothing breaks must go on doing so. */
const BARE: ReadonlySet<Material> = new Set([
  Material.snow,
  Material.ice,
  Material.core,
  Material.lamp,
  Material.foliage,
]);

/** In blocks, as wide as a chunk. */
const TILE = 32;
/** From 0 to 1: how much of what lies open to the sky is white. */
const COVERED = 0.8;

/**
 * Whitens the top of all that stands on the ground between two places, in blocks. Nothing gets higher by that,
 * so that cover stays as high as it was built.
 */
export function letItSnow(world: VoxelWorld, from: FlatPlace, to: FlatPlace): void {
  // A chunk after the other: they are packed again when too many are in use at once.
  for (let z = from[1]; z < to[1]; z += TILE) {
    for (let x = from[0]; x < to[0]; x += TILE) {
      snowOn(world, [x, z], [Math.min(to[0], x + TILE), Math.min(to[1], z + TILE)]);
    }
  }
}

function snowOn(world: VoxelWorld, from: FlatPlace, to: FlatPlace): void {
  for (let z = from[1]; z < to[1]; z += 1) {
    for (let x = from[0]; x < to[0]; x += 1) {
      const top = world.topAt(x, z) - 1;
      const isOnGround = top < world.groundAt(x, z);
      if (!(isOnGround || BARE.has(world.materialAt(x, top, z))) && isWhite(x, z)) {
        world.fill({ from: [x, top, z], to: [x + 1, top + 1, z + 1] }, Material.snow);
      }
    }
  }
}

/** Whole patches have slid off or were blown away. */
function isWhite(x: number, z: number): boolean {
  return rolling(x + 200, z + 600, 7) * 0.85 + (scatter(x, z) % 100) * 0.0015 < COVERED;
}
