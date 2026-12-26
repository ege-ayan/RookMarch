import { CHUNK_BLOCKS } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** A chunk's blocks and one more on every side, which is what its faces and their shading depend on. */
export const VOLUME_BLOCKS = CHUNK_BLOCKS + 2;

/** How far apart neighbours along x, y and z are in a volume. */
export const VOLUME_STRIDES = [1, VOLUME_BLOCKS * VOLUME_BLOCKS, VOLUME_BLOCKS] as const;

/** Where the chunk's own first block is in a volume. */
export const VOLUME_ORIGIN = VOLUME_STRIDES[0] + VOLUME_STRIDES[1] + VOLUME_STRIDES[2];

export type ChunkPlace = readonly [chunkX: number, chunkY: number, chunkZ: number];

/** The blocks to build a chunk's mesh from, or null when it cannot have any visible face. */
export function chunkVolume(world: VoxelWorld, place: ChunkPlace): Uint8Array<ArrayBuffer> | null {
  if (world.uniformMaterial(...place) === Material.air) {
    return null;
  }
  const startX = place[0] * CHUNK_BLOCKS - 1;
  const startY = place[1] * CHUNK_BLOCKS - 1;
  const startZ = place[2] * CHUNK_BLOCKS - 1;
  const volume = new Uint8Array(VOLUME_BLOCKS ** 3);
  let index = 0;
  let hasAir = false;
  for (let y = startY; y < startY + VOLUME_BLOCKS; y += 1) {
    for (let z = startZ; z < startZ + VOLUME_BLOCKS; z += 1) {
      for (let x = startX; x < startX + VOLUME_BLOCKS; x += 1) {
        const material = world.materialAt(x, y, z);
        volume[index] = material;
        hasAir ||= material === Material.air;
        index += 1;
      }
    }
  }
  return hasAir ? volume : null;
}
