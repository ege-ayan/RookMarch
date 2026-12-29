import { CHUNK_BLOCKS, type ChunkPlace, chunkPlaceOf, WORLD_CHUNKS } from "@rookmarch/shared/world/dimensions";

import type { ChunkMesh } from "./chunk-mesh.ts";
import { FIRST_OF_ALL, RUNS } from "./runs.ts";

/** Chunks are drawn in tiles so many chunks wide and as high as the world: each tile is one call to the graphics card. */
export const TILE_CHUNKS = 2;
const TILE_COLUMNS = WORLD_CHUNKS.x / TILE_CHUNKS;

/** Each face has four corners of four bytes, and two triangles. */
const FACE_BYTES = 16;
const FACE_INDICES = 6;
/** So many corners can be numbered with two bytes. The last number has a meaning of its own to the graphics card. */
const MOST_SHORT = 0xffff;

/** Several chunk meshes as one. `lowest` and `highest` are blocks above the bottom of the world. */
export type TileMesh = Omit<ChunkMesh, "indices"> & {
  lowest: number;
  highest: number;
  indices: Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>;
  /** Where in `indices` each of `RUNS` begins, and where the last one ends. */
  runs: readonly number[];
};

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
  let bytes = 0;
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
    bytes += mesh.corners.length;
  }
  return { corners, surfaces, lowest, highest, ...sortedByRun(meshes, corners) };
}

/** The triangles of all these meshes, whose corners follow each other in `corners`, in the order of `RUNS`. */
function sortedByRun(meshes: readonly ChunkMesh[], corners: Uint8Array): Pick<TileMesh, "indices" | "runs"> {
  const lengths = lengthsOf(corners);
  const runs = startsOf(RUNS.map((direction) => lengths[direction] ?? 0));
  const total = runs.at(-1) ?? 0;
  const indices = corners.length / 4 <= MOST_SHORT ? new Uint16Array(total) : new Uint32Array(total);
  const starts = lengths.map((_, direction) => runs[RUNS.indexOf(direction, FIRST_OF_ALL)] ?? 0);
  const next = Array.from(starts);
  let first = 0;
  for (const mesh of meshes) {
    for (let at = 0; at < mesh.indices.length; at += FACE_INDICES) {
      const face = mesh.indices.subarray(at, at + FACE_INDICES);
      const direction = mesh.corners[(face[0] ?? 0) * 4 + 3] ?? 0;
      const to = next[direction] ?? 0;
      for (const [index, corner] of face.entries()) {
        indices[to + index] = corner + first;
      }
      next[direction] = to + FACE_INDICES;
    }
    first += mesh.corners.length / 4;
  }
  for (const [run, direction] of RUNS.slice(0, FIRST_OF_ALL).entries()) {
    const from = starts[direction] ?? 0;
    indices.copyWithin(runs[run] ?? 0, from, next[direction]);
  }
  return { indices, runs };
}

/** Where each of several things in a row begins, and where the last one ends. */
function startsOf(lengths: readonly number[]): readonly number[] {
  let end = 0;
  return [
    0,
    ...lengths.map((length) => {
      end += length;
      return end;
    }),
  ];
}

/** How many indices the faces of each direction have. */
function lengthsOf(corners: Uint8Array): readonly number[] {
  const lengths = [0, 0, 0, 0, 0, 0];
  for (let at = 3; at < corners.length; at += FACE_BYTES) {
    const direction = corners[at] ?? 0;
    lengths[direction] = (lengths[direction] ?? 0) + FACE_INDICES;
  }
  return lengths;
}

function sum(numbers: readonly number[]): number {
  return numbers.reduce((total, number) => total + number, 0);
}
