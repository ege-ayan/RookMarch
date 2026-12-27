import { describe, expect, it } from "vitest";

import { landColumn } from "#/maps/landscape.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const FAR_COLUMNS = Array.from({ length: 900 }, (_, number) => [-10 - (number % 30), Math.floor(number / 30)] as const);

function woodsAround(world: VoxelWorld): number {
  return FAR_COLUMNS.filter(([column, row]) => landColumn(world, column, row).isWood).length;
}

describe("the land around a map", () => {
  it("has woods, but none around a desert", () => {
    expect(woodsAround(new VoxelWorld(() => 40))).toBeGreaterThan(0);
    expect(woodsAround(new VoxelWorld(() => 40, false))).toBe(0);
    expect(woodsAround(new VoxelWorld(() => 40, false).copy())).toBe(0);
  });
});
