import { describe, expect, it } from "vitest";

import type { EngineSite, FlatPlace } from "#/maps/game-map.ts";
import { MAP_IDS, mapOf } from "#/maps/maps.ts";
import { buildStage, type Stage } from "#/maps/stage.ts";
import { OFFERS } from "#/night/stores.ts";
import { BLOCK_METRES } from "#/world/dimensions.ts";

const NIGHTS = MAP_IDS.map(mapOf).flatMap((map) => (map.night === null ? [] : [{ map, night: map.night }]));

/** Whether somebody can stand there: on something, and with nothing in the way of their body. */
function isFreeAt({ map, world }: Stage, [x, z]: FlatPlace): boolean {
  const [column, row] = [Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)];
  const ground = map.ground(column, row);
  const isRoomy = [0, 1, 2, 3].every((up) => !world.isSolidAt(column, ground + up, row));
  return isRoomy && world.isSolidAt(column, ground - 1, row);
}

/** Places that are half a metre apart, all over what a trap closes. */
function placesIn({ from, to }: NonNullable<EngineSite["reach"]>): FlatPlace[] {
  const steps = (start: number, end: number): number[] =>
    Array.from({ length: Math.ceil((end - start) * 2) }, (_, step) => start + step / 2 + 0.1);
  return steps(from[0], to[0]).flatMap((x) => steps(from[2], to[2]).map((z): FlatPlace => [x, z]));
}

describe.each(NIGHTS)("what there is to pay for in a night on $map.name", ({ map, night }) => {
  const stage = buildStage(map);

  it("stands on free ground", () => {
    expect(night.stores.filter(({ at }) => !isFreeAt(stage, at))).toEqual([]);
    expect(night.engines.filter(({ at }) => !isFreeAt(stage, at))).toEqual([]);
  });

  it("closes ways that are open", () => {
    const blocked = night.engines.filter(({ reach }) => {
      return reach !== undefined && placesIn(reach).some((place) => !isFreeAt(stage, place));
    });
    expect(blocked).toEqual([]);
  });

  it("brings somebody in a cart to a free place", () => {
    const exits = night.engines.flatMap(({ exit }) => (exit === undefined ? [] : [exit]));
    expect(exits.filter(([x, , z]) => !isFreeAt(stage, [x, z]))).toEqual([]);
  });

  it("is never so near to another thing that nobody can tell what a key pays for", () => {
    const places = [...night.stores, ...night.doors, ...night.engines].map(({ at }) => at);
    const near = places.flatMap((one, index) =>
      places
        .slice(index + 1)
        .filter((other) => Math.hypot(one[0] - other[0], one[1] - other[1]) < 2)
        .map((other) => [one, other]),
    );
    expect(near).toEqual([]);
  });
});

describe("a store", () => {
  it("has something to sell, and no more than there are number keys", () => {
    for (const offers of Object.values(OFFERS)) {
      expect(offers.length).toBeGreaterThan(0);
      expect(offers.length).toBeLessThanOrEqual(9);
    }
  });
});
