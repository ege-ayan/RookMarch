import { CHUNK_BLOCKS, type ChunkPlace, chunkPlaceOf, WORLD_CHUNKS } from "@rookmarch/shared/world/dimensions";

import type { ChunkMesh } from "./chunk-mesh.ts";

/** Chunks are drawn in tiles so many chunks wide and as high as the world: each tile is one call to the graphics card. */
export const TILE_CHUNKS = 2;
const TILE_COLUMNS = WORLD_CHUNKS.x / TILE_CHUNKS;

/** Several chunk meshes as one. `lowest` and `highest` are blocks above the bottom of the world. */
export type TileMesh = ChunkMesh & { lowest: number; highest: number };

/** Tiles are numbered from 0, eastwards and then southwards. */
export function tileOf(chunk: number): number {
  const [x, , z] = chunkPlaceOf(chunk);
  return Math.floor(x / TILE_CHUNKS) + Math.floor(z / TILE_CHUNKS) * TILE_COLUMNS;
}

/** The first chunk of a tile. */
export function cornerOf(tile: number): ChunkPlace {
  return [(tile % TILE_COLUMNS) * TILE_CHUNKS, 0, Math.floor(tile / TILE_COLUMNS) * TILE_CHUNKS];
}

/** Puts the chunks of a tile together, each at its place from the corner of the tile. */
export function mergeChunks(tile: number, chunks: ReadonlyMap<number, ChunkMesh>): TileMesh {
  const meshes = Array.from(chunks.values());
  const [cornerX, , cornerZ] = cornerOf(tile);
  const corners = new Uint8Array(sum(meshes.map((mesh) => mesh.corners.length)));
  const surfaces = new Uint8Array(corners.length);
  const indices = new Uint32Array(sum(meshes.map((mesh) => mesh.indices.length)));
  let [bytes, triangleCorners] = [0, 0];
  let [lowest, highest] = [Number.POSITIVE_INFINITY, 0];
  for (const [chunk, mesh] of chunks) {
    const [x, y, z] = chunkPlaceOf(chunk);
    const [east, up, south] = [(x - cornerX) * CHUNK_BLOCKS, y * CHUNK_BLOCKS, (z - cornerZ) * CHUNK_BLOCKS];
    for (let at = 0; at < mesh.corners.length; at += 4) {
      const height = (mesh.corners[at + 1] ?? 0) + up;
      corners[bytes + at] = (mesh.corners[at] ?? 0) + east;
      corners[bytes + at + 1] = height;
      corners[bytes + at + 2] = (mesh.corners[at + 2] ?? 0) + south;
      corners[bytes + at + 3] = mesh.corners[at + 3] ?? 0;
      lowest = Math.min(lowest, height);
      highest = Math.max(highest, height);
    }
    surfaces.set(mesh.surfaces, bytes);
    for (const [at, corner] of mesh.indices.entries()) {
      indices[triangleCorners + at] = corner + bytes / 4;
    }
    bytes += mesh.corners.length;
    triangleCorners += mesh.indices.length;
  }
  return { corners, surfaces, indices, lowest, highest };
}

function sum(numbers: readonly number[]): number {
  return numbers.reduce((total, number) => total + number, 0);
}
