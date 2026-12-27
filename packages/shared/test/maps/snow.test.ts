import { describe, expect, it } from "vitest";

import { letItSnow } from "#/maps/snow.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const GROUND = 40;
const TOP = 43;
const COLUMNS = Array.from(
  { length: 400 },
  (_, number) => [100 + (number % 20), 100 + Math.floor(number / 20)] as const,
);

/** What a slab of a material on level ground is covered with after it has snowed. */
function topsOf(material: Material): readonly Material[] {
  const world = new VoxelWorld(() => GROUND);
  world.fill({ from: [100, 0, 100], to: [120, GROUND, 120] }, Material.soil);
  world.fill({ from: [100, GROUND, 100], to: [120, TOP, 120] }, material);
  letItSnow(world, [90, 90], [130, 130]);
  expect(COLUMNS.every(([x, z]) => world.topAt(x, z) === TOP)).toBe(true);
  return COLUMNS.map(([x, z]) => world.materialAt(x, TOP - 1, z));
}

describe("snow on what stands on the ground", () => {
  it("whitens most of a roof and makes it no higher", () => {
    const tops = topsOf(Material.roofTile);
    const white = tops.filter((top) => top === Material.snow).length;
    expect(white).toBeGreaterThan(tops.length / 2);
    expect(tops.every((top) => top === Material.snow || top === Material.roofTile)).toBe(true);
  });

  it("leaves lamps lit and the core unbreakable", () => {
    expect(new Set(topsOf(Material.lamp))).toEqual(new Set([Material.lamp]));
    expect(new Set(topsOf(Material.core))).toEqual(new Set([Material.core]));
  });
});
