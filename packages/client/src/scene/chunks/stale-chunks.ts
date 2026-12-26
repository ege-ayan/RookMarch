import {
  CHUNK_BLOCKS,
  type ChunkPlace,
  chunkNumber,
  chunkPlaceOf,
  WORLD_CHUNKS,
} from "@rookmarch/shared/world/dimensions";
import type { Block } from "@rookmarch/shared/world/voxel-world";

const AROUND = [-1, 0, 1] as const;

/** The chunks that look different once these blocks have changed. A face is shaded by blocks of the next chunk too. */
export function chunksShowing(blocks: readonly Block[]): Set<number> {
  return new Set(
    blocks
      .flatMap(({ place: [x, y, z] }) =>
        neighbours([x, y, z]).map(([nextX, nextY, nextZ]): ChunkPlace => {
          return [Math.floor(nextX / CHUNK_BLOCKS), Math.floor(nextY / CHUNK_BLOCKS), Math.floor(nextZ / CHUNK_BLOCKS)];
        }),
      )
      .flatMap(numberOf),
  );
}

/** Whole chunks and all that touch them. */
export function chunksAround(chunks: readonly number[]): Set<number> {
  return new Set(chunks.flatMap((chunk) => neighbours(chunkPlaceOf(chunk)).flatMap(numberOf)));
}

function neighbours([x, y, z]: readonly [number, number, number]): ChunkPlace[] {
  return AROUND.flatMap((up) =>
    AROUND.flatMap((south) => AROUND.map((east) => [x + east, y + up, z + south] as const)),
  );
}

/** Nothing for a place outside of the world. */
function numberOf([x, y, z]: ChunkPlace): number[] {
  const isInside = x >= 0 && y >= 0 && z >= 0 && x < WORLD_CHUNKS.x && y < WORLD_CHUNKS.y && z < WORLD_CHUNKS.z;
  return isInside ? [chunkNumber([x, y, z])] : [];
}
