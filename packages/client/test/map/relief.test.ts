import { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { bareStage } from "@rookmarch/shared/maps/stage";
import { Material } from "@rookmarch/shared/world/material";
import { expect, it } from "vitest";

import { Heights, lidOver } from "#/map/relief.ts";

const HOUSE = { area: { x: 50, z: 50, width: 10, depth: 10 }, ceilings: [24, 28] };

it("shows the floor that somebody is on instead of the roof", () => {
  const { world } = bareStage(mapOf(MapId.trieste));
  world.fill({ from: [100, 44, 100], to: [120, 45, 120] }, Material.wood);
  world.fill({ from: [100, 52, 100], to: [120, 53, 120] }, Material.wood);
  world.fill({ from: [100, 60, 100], to: [140, 61, 120] }, Material.brick);
  const heights = new Heights(world);
  expect(heights.topAt(110, 110)).toBe(61);
  heights.lift(lidOver(HOUSE, 22.5));
  expect(heights.topAt(110, 110)).toBe(45);
  heights.lift(lidOver(HOUSE, 26.5));
  expect(heights.topAt(110, 110)).toBe(53);
  // Nothing is left out beside the house, and whoever is above all ceilings sees the highest floor.
  expect(heights.topAt(130, 110)).toBe(61);
  heights.lift(lidOver(HOUSE, 40));
  expect(heights.topAt(110, 110)).toBe(53);
});
