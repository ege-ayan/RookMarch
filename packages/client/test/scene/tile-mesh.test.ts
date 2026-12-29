import { chunkNumber } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { buildChunkMesh, type ChunkMesh } from "#/scene/chunks/chunk-mesh.ts";
import { chunkVolume } from "#/scene/chunks/chunk-volume.ts";
import { RUNS } from "#/scene/chunks/runs.ts";
import { cornerOf, mergeChunks, tileOf } from "#/scene/chunks/tile-mesh.ts";

describe("a tile", () => {
  it("shows each of its chunks where that belongs", () => {
    const world = new VoxelWorld();
    // One block in the first chunk of a tile, and one in the chunk above and to the south-east of it.
    world.fill({ from: [65, 3, 130], to: [66, 4, 131] }, Material.stone);
    world.fill({ from: [100, 40, 170], to: [101, 41, 171] }, Material.brick);
    const places = [
      [2, 0, 4],
      [3, 1, 5],
    ] as const;
    const meshes = new Map(
      places.map((place): [number, ChunkMesh] => [
        chunkNumber(place),
        buildChunkMesh(chunkVolume(world, place) ?? new Uint8Array()),
      ]),
    );
    const [tile = -1, ...others] = new Set(Array.from(meshes.keys(), tileOf));
    expect(others).toEqual([]);
    expect(cornerOf(tile)).toEqual([2, 0, 4]);
    const { corners, surfaces, indices, runs, lowest, highest } = mergeChunks(tile, meshes);
    expect([lowest, highest]).toEqual([3, 41]);
    expect(corners).toHaveLength(2 * 6 * 4 * 4);
    expect(indices).toHaveLength(2 * RUNS.length * 6);
    expect(Math.max(...indices)).toBe(2 * 6 * 4 - 1);
    const looks = Array.from(RUNS, (_, run) =>
      Array.from(indices.subarray(runs[run], runs[run + 1]), (corner) => corners[corner * 4 + 3]),
    );
    expect(looks).toEqual(RUNS.map((direction) => Array.from({ length: 12 }, () => direction)));
    const brick = Array.from({ length: corners.length / 4 }, (_, index) => index * 4).filter(
      (at) => surfaces[at] === Material.brick,
    );
    const reach = [0, 1, 2].map((axis) => Math.min(...brick.map((at) => corners[at + axis] ?? 0)));
    expect(reach).toEqual([100 - 64, 40, 170 - 128]);
  });
});
