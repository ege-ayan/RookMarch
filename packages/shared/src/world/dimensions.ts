export const BLOCK_METRES = 0.5;

/** Chunks are cubes this many blocks long. */
export const CHUNK_BLOCKS = 32;

/** The size of the world. `y` is up. */
export const WORLD_CHUNKS = { x: 16, y: 4, z: 16 } as const;
export const WORLD_BLOCKS = {
  x: WORLD_CHUNKS.x * CHUNK_BLOCKS,
  y: WORLD_CHUNKS.y * CHUNK_BLOCKS,
  z: WORLD_CHUNKS.z * CHUNK_BLOCKS,
} as const;

export const CHUNK_COUNT = WORLD_CHUNKS.x * WORLD_CHUNKS.y * WORLD_CHUNKS.z;

export type ChunkPlace = readonly [chunkX: number, chunkY: number, chunkZ: number];

/** Every chunk has a number, from 0 up to but not including `CHUNK_COUNT`. */
export function chunkNumber([chunkX, chunkY, chunkZ]: ChunkPlace): number {
  return chunkX + (chunkZ + chunkY * WORLD_CHUNKS.z) * WORLD_CHUNKS.x;
}

export function chunkPlaceOf(chunk: number): ChunkPlace {
  const { x, z } = WORLD_CHUNKS;
  return [chunk % x, Math.floor(chunk / (x * z)), Math.floor(chunk / x) % z];
}
