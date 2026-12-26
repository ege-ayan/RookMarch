import { describe, expect, it } from "vitest";

import { sandbagWall } from "#/building/sandbags.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const EAST = -Math.PI / 2;

function meadow(): VoxelWorld {
  const world = new VoxelWorld();
  world.fill({ from: [0, 0, 0], to: [64, 10, 64] }, Material.soil);
  return world;
}

describe("a wall of sandbags", () => {
  it("stands across the way that its builder looks, and is a metre high", () => {
    const places = sandbagWall(meadow(), [10.2, 5, 10.2], EAST + 0.3).map(({ place }) => place);
    expect(places).toHaveLength(6);
    expect(new Set(places.map(([x]) => x))).toEqual(new Set([23]));
    expect(new Set(places.map(([, y]) => y))).toEqual(new Set([10, 11]));
    expect(new Set(places.map(([, , z]) => z))).toEqual(new Set([19, 20, 21]));
  });

  it("follows the ground, and leaves out what is taken", () => {
    const world = meadow();
    world.fill({ from: [23, 10, 19], to: [24, 11, 20] }, Material.stone);
    world.fill({ from: [23, 10, 21], to: [24, 20, 22] }, Material.brick);
    const places = sandbagWall(world, [10.2, 5, 10.2], EAST).map(({ place }) => place);
    expect(places.filter(([, , z]) => z === 19).map(([, y]) => y)).toEqual([11, 12]);
    expect(places.filter(([, , z]) => z === 21)).toEqual([]);
  });

  it("is nowhere without ground in front", () => {
    const world = new VoxelWorld();
    world.fill({ from: [0, 0, 0], to: [22, 10, 64] }, Material.soil);
    expect(sandbagWall(world, [10.2, 5, 10.2], EAST)).toEqual([]);
  });

  it("is told as a change of its chunk, and gone once the world is repaired", () => {
    const [world, other] = [meadow(), meadow()];
    for (const block of sandbagWall(world, [10.2, 5, 10.2], EAST)) {
      world.setBlock(block);
    }
    world.setBlock({ place: [5, 9, 5], material: Material.air });
    for (const chunk of world.changedChunks) {
      other.setChanges(chunk, world.changesTo(chunk));
      expect(other.checksum(chunk)).toBe(world.checksum(chunk));
    }
    expect(other.materialAt(23, 11, 20)).toBe(Material.sandbag);
    expect(other.materialAt(5, 9, 5)).toBe(Material.air);
    other.repair();
    expect(other.materialAt(23, 11, 20)).toBe(Material.air);
  });
});
