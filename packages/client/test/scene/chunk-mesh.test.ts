import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { buildChunkMesh, type ChunkMesh } from "#/scene/chunks/chunk-mesh.ts";
import { chunkVolume } from "#/scene/chunks/chunk-volume.ts";

type Point = [x: number, y: number, z: number];

const OUTWARD: readonly Point[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

/** A world above whose floor boxes can be put into the chunk at (1, 1, 1), which starts at block 32. */
function meshOf(...boxes: Parameters<VoxelWorld["fill"]>[]): ChunkMesh {
  const world = new VoxelWorld();
  for (const box of boxes) {
    world.fill(...box);
  }
  const volume = chunkVolume(world, [1, 1, 1]);
  if (volume === null) {
    throw new Error("The chunk has no visible faces.");
  }
  return buildChunkMesh(volume);
}

function trianglesOf(mesh: ChunkMesh) {
  const pointAt = (index: number): Point => {
    const [x = 0, y = 0, z = 0] = mesh.corners.subarray((mesh.indices[index] ?? 0) * 4);
    return [x, y, z];
  };
  return Array.from({ length: mesh.indices.length / 3 }, (_, triangle) => {
    const [a, b, c] = [pointAt(triangle * 3), pointAt(triangle * 3 + 1), pointAt(triangle * 3 + 2)];
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cross: Point = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    return { cross, direction: mesh.corners[(mesh.indices[triangle * 3] ?? 0) * 4 + 3] ?? -1 };
  });
}

function areaOf(mesh: ChunkMesh): number {
  return trianglesOf(mesh).reduce((area, { cross }) => area + Math.hypot(...cross) / 2, 0);
}

describe("chunk meshes", () => {
  it("wrap a lone box in six rectangles that face outward", () => {
    const mesh = meshOf([{ from: [40, 40, 40], to: [44, 42, 47] }, Material.brick]);
    expect(mesh.indices.length).toBe(6 * 6);
    expect(areaOf(mesh)).toBe(2 * (4 * 2 + 4 * 7 + 2 * 7));
    for (const { cross, direction } of trianglesOf(mesh)) {
      const length = Math.hypot(...cross);
      expect(cross.map((part) => part / length + 0)).toEqual(OUTWARD[direction]);
    }
  });

  it("leave out faces between blocks, also across the edge of the chunk", () => {
    const mesh = meshOf([{ from: [20, 40, 40], to: [40, 41, 41] }, Material.brick]);
    // Eight blocks lie in this chunk: four long sides and one end.
    expect(areaOf(mesh)).toBe(4 * 8 + 1);
  });

  it("keep different materials apart", () => {
    const mesh = meshOf(
      [{ from: [40, 40, 40], to: [41, 41, 41] }, Material.brick],
      [{ from: [41, 40, 40], to: [42, 41, 41] }, Material.stone],
    );
    expect(areaOf(mesh)).toBe(10);
    expect(new Set(mesh.surfaces.filter((_, index) => index % 4 === 0))).toEqual(
      new Set([Material.brick, Material.stone]),
    );
  });

  it("darken the ground next to a wall and nowhere else", () => {
    const mesh = meshOf(
      [{ from: [30, 32, 30], to: [66, 40, 66] }, Material.soil],
      [{ from: [50, 40, 30], to: [51, 50, 66] }, Material.brick],
    );
    const groundLight = new Map<number, Set<number>>();
    for (let vertex = 0; vertex < mesh.corners.length; vertex += 4) {
      const [x = 0, y = 0, , direction = 0] = mesh.corners.subarray(vertex);
      if (direction === 2 && y === 8) {
        groundLight.set(x, (groundLight.get(x) ?? new Set()).add(mesh.surfaces[vertex + 1] ?? -1));
      }
    }
    expect(groundLight.get(18)).toEqual(new Set([1]));
    expect(groundLight.get(17)).toEqual(new Set([3]));
    expect(groundLight.get(0)).toEqual(new Set([3]));
  });

  it("are not built where nothing can be seen", () => {
    const world = new VoxelWorld();
    world.fill({ from: [0, 0, 0], to: [96, 96, 96] }, Material.soil);
    expect(chunkVolume(world, [1, 1, 1])).toBeNull();
    expect(chunkVolume(world, [5, 1, 5])).toBeNull();
    expect(chunkVolume(world, [2, 1, 1])).not.toBeNull();
  });
});
