import { describe, expect, it } from "vitest";

import { WORLD_BLOCKS } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

describe("the voxel world", () => {
  it("fills exactly the box it is given, across chunks", () => {
    const world = new VoxelWorld();
    world.fill({ from: [30, 60, 31], to: [70, 66, 35] }, Material.brick);
    let blocks = 0;
    for (let y = 55; y < 70; y += 1) {
      for (let z = 25; z < 40; z += 1) {
        for (let x = 25; x < 75; x += 1) {
          blocks += Number(world.materialAt(x, y, z) === Material.brick);
        }
      }
    }
    expect(blocks).toBe(40 * 6 * 4);
    expect(world.materialAt(30, 60, 31)).toBe(Material.brick);
    expect(world.materialAt(69, 65, 34)).toBe(Material.brick);
    expect(world.materialAt(70, 65, 34)).toBe(Material.air);
  });

  it("knows which chunks have one material", () => {
    const world = new VoxelWorld();
    world.fill({ from: [0, 0, 0], to: [64, 32, 32] }, Material.soil);
    world.fill({ from: [32, 0, 0], to: [33, 1, 1] }, Material.air);
    expect(world.uniformMaterial(0, 0, 0)).toBe(Material.soil);
    expect(world.uniformMaterial(1, 0, 0)).toBeNull();
    expect(world.materialAt(33, 0, 0)).toBe(Material.soil);
    expect(world.uniformMaterial(2, 0, 0)).toBe(Material.air);
  });

  it("is copied as it was built, and neither copy sees what the other loses", () => {
    const world = new VoxelWorld();
    world.fill({ from: [0, 0, 0], to: [40, 8, 40] }, Material.soil);
    world.setBlock({ place: [1, 1, 1], material: Material.air });
    const copy = world.copy();
    expect(copy.materialAt(1, 1, 1)).toBe(Material.soil);
    expect(copy.changedChunks).toEqual([]);
    copy.setBlock({ place: [2, 2, 2], material: Material.air });
    world.setBlock({ place: [3, 3, 3], material: Material.air });
    expect(world.isSolidAt(2, 2, 2)).toBe(true);
    expect(copy.isSolidAt(3, 3, 3)).toBe(true);
    copy.repair();
    expect(copy.checksum(0)).toBe(world.copy().checksum(0));
    expect(() => {
      copy.fill({ from: [0, 0, 0], to: [1, 1, 1] }, Material.brick);
    }).toThrow();
  });

  it("is the same when it was saved, which it can only be before anything in it changes", () => {
    const world = new VoxelWorld();
    world.fill({ from: [0, 0, 0], to: [70, 8, 40] }, Material.soil);
    world.fill({ from: [40, 8, 3], to: [41, 20, 4] }, Material.metal);
    const loaded = new VoxelWorld();
    loaded.load(world.save());
    expect([0, 1, 2].map((chunk) => loaded.checksum(chunk))).toEqual([0, 1, 2].map((chunk) => world.checksum(chunk)));
    world.setBlock({ place: [1, 1, 1], material: Material.air });
    expect(() => world.save()).toThrow();
  });

  it("is closed at the sides and beneath, and open above", () => {
    const world = new VoxelWorld();
    world.fill({ from: [-5, -5, -5], to: [WORLD_BLOCKS.x + 5, 1, WORLD_BLOCKS.z + 5] }, Material.soil);
    expect(world.materialAt(0, 0, 0)).toBe(Material.soil);
    expect(world.isSolidAt(-1, 50, 0)).toBe(true);
    expect(world.isSolidAt(WORLD_BLOCKS.x, 50, 0)).toBe(true);
    expect(world.isSolidAt(0, -1, 0)).toBe(true);
    expect(world.isSolidAt(0, WORLD_BLOCKS.y, 0)).toBe(false);
  });
});
