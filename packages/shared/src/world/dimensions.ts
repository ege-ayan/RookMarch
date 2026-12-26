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
