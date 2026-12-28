import { describe, expect, it } from "vitest";

import { scatter } from "#/maps/terrain.ts";
import { Material } from "#/world/material.ts";
import { CHUNK_VOLUME, isUniform, PackedChunk } from "#/world/packed-chunk.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

/** Ground with so many materials in it, and air above. */
function chunkOf(materials: number): Uint8Array {
  return Uint8Array.from({ length: CHUNK_VOLUME }, (_, index) => {
    const height = 12 + (scatter(index & 1023, 3) % 4);
    return index >> 10 < height ? 1 + (scatter(index, 7) % materials) : Material.air;
  });
}

describe("a packed chunk", () => {
  it.each([1, 2, 15, 26])("gives back every block of %i materials", (materials) => {
    const blocks = chunkOf(materials);
    const packed = new PackedChunk(blocks);
    expect(packed.unpacked()).toEqual(blocks);
    expect(blocks.every((material, index) => packed.at(index) === material)).toBe(true);
    expect(packed.bytes).toBeLessThan(CHUNK_VOLUME / 2);
  });

  it("knows a chunk of a single material, wherever another one hides", () => {
    const blocks = new Uint8Array(CHUNK_VOLUME).fill(Material.soil);
    expect(isUniform(blocks)).toBe(true);
    for (const index of [0, 1, 2, 3, 4097, CHUNK_VOLUME - 1]) {
      const other = blocks.slice();
      other[index] = Material.stone;
      expect(isUniform(other)).toBe(false);
    }
  });
});

describe("a packed world", () => {
  it("can be built on, broken and repaired like any other", () => {
    const world = new VoxelWorld();
    world.fill({ from: [0, 0, 0], to: [64, 20, 64] }, Material.soil);
    world.pack();
    world.fill({ from: [4, 20, 4], to: [8, 24, 8] }, Material.brick);
    const copy = world.copy();
    expect(copy.materialAt(5, 21, 5)).toBe(Material.brick);
    expect(copy.materialAt(40, 19, 40)).toBe(Material.soil);
    copy.setBlock({ place: [5, 21, 5], material: Material.air });
    expect(copy.isSolidAt(5, 21, 5)).toBe(false);
    expect(world.materialAt(5, 21, 5)).toBe(Material.brick);
    expect(copy.repair()).toHaveLength(1);
    expect(copy.materialAt(5, 21, 5)).toBe(Material.brick);
  });
});
