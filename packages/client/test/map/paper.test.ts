import { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { bareStage } from "@rookmarch/shared/maps/stage";
import { WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import { describe, expect, it } from "vitest";

import { AROUND_PIXELS, paperOf } from "#/map/paper.ts";
import { Heights, reliefAt } from "#/map/relief.ts";

describe("the paper of a map", () => {
  const { world } = bareStage(mapOf(MapId.trieste));
  world.fill({ from: [100, 0, 100], to: [120, 60, 120] }, Material.brick);
  const { terrain, around } = paperOf(world);

  it("has every pixel of both pictures from the start", () => {
    expect(terrain).toHaveLength(WORLD_BLOCKS.x * WORLD_BLOCKS.z * 4);
    expect(around).toHaveLength(AROUND_PIXELS.width * AROUND_PIXELS.height * 4);
  });

  it.each([
    [110, 110],
    [125, 125],
    [900, 700],
  ])("looks at %i %i as it is drawn again after a change", (x, z) => {
    const start = (x + z * WORLD_BLOCKS.x) * 4;
    const drawnAgain = new Uint8ClampedArray([...reliefAt(world, new Heights(world), [x, z]), 255]);
    expect(terrain.slice(start, start + 4)).toEqual(drawnAgain);
  });
});
