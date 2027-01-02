import { describe, expect, it } from "vitest";

import { WORLD_BLOCKS } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const world = new VoxelWorld();
world.fill({ from: [0, 0, 0], to: [64, 10, 64] }, Material.soil);
world.fill({ from: [5, 10, 7], to: [6, 40, 8] }, Material.brick);
world.setBlock({ place: [33, 50, 2], material: Material.lamp });

describe("a survey of the world", () => {
  const tops = world.tops();

  it("tells how high every column is", () => {
    const places = [
      [0, 0],
      [5, 7],
      [33, 2],
      [63, 63],
      [64, 64],
    ] as const;
    expect(places.map(([x, z]) => tops[x + z * WORLD_BLOCKS.x])).toEqual([10, 40, 51, 10, 0]);
    expect(tops).toHaveLength(WORLD_BLOCKS.x * WORLD_BLOCKS.z);
  });

  it("finds all blocks of a material", () => {
    expect(world.placesOf(Material.lamp)).toEqual([[33, 50, 2]]);
    expect(world.placesOf(Material.brick)).toHaveLength(30);
    expect(world.placesOf(Material.copper)).toEqual([]);
  });

  it("knows which chunks are of one material", () => {
    expect(world.uniformMaterial(3, 3, 3)).toBe(Material.air);
    expect(world.uniformMaterial(0, 0, 0)).toBeNull();
  });
});
