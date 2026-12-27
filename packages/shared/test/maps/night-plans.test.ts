import { describe, expect, it } from "vitest";

import { MAP_IDS, mapOf } from "#/maps/maps.ts";
import { buildStage } from "#/maps/stage.ts";
import { OFFERS } from "#/night/stores.ts";
import { BLOCK_METRES } from "#/world/dimensions.ts";

const NIGHTS = MAP_IDS.map(mapOf).flatMap((map) => (map.night === null ? [] : [{ map, night: map.night }]));

describe("the stores of a night", () => {
  it.each(NIGHTS)("stand on free ground on $map.name", ({ map, night }) => {
    const { world } = buildStage(map);
    const blocked = night.stores.filter(({ at: [x, z] }) => {
      const [column, row] = [Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)];
      const ground = map.ground(column, row);
      const isFree = [0, 1, 2, 3].every((up) => !world.isSolidAt(column, ground + up, row));
      return !(isFree && world.isSolidAt(column, ground - 1, row));
    });
    expect(blocked).toEqual([]);
  });

  it("have something for each number key at most", () => {
    for (const offers of Object.values(OFFERS)) {
      expect(offers.length).toBeGreaterThan(0);
      expect(offers.length).toBeLessThanOrEqual(9);
    }
  });
});
