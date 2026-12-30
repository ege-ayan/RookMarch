import { describe, expect, it } from "vitest";

import type { EngineSite, FlatPlace } from "#/maps/game-map.ts";
import { MAP_IDS, mapOf } from "#/maps/maps.ts";
import { buildStage, type Stage } from "#/maps/stage.ts";
import { OFFERS } from "#/night/stores.ts";
import { BLOCK_METRES } from "#/world/dimensions.ts";

const NIGHTS = MAP_IDS.map(mapOf).flatMap((map) => (map.night === null ? [] : [{ map, night: map.night }]));

/** Whether somebody can stand there: on something, and with nothing in the way of their body. */
function isFreeAt({ map, world }: Stage, { at: [x, z], level }: { at: FlatPlace; level?: number }): boolean {
  const [column, row] = [Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)];
  const ground = level === undefined ? map.ground(column, row) : level / BLOCK_METRES;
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
    expect(night.stores.filter((site) => !isFreeAt(stage, site))).toEqual([]);
    expect(night.engines.filter((site) => !isFreeAt(stage, site))).toEqual([]);
  });

  it("lets the dead in from more than one side of everybody", () => {
    expect(night.breaches.length).toBeGreaterThan(10);
    const [first = [0, 0] as const] = night.start.places;
    const near = night.breaches.filter(({ feet }) => Math.hypot(feet[0] - first[0], feet[2] - first[1]) < 24);
    const sides = new Set(
      near.map(({ feet }) => Math.round(Math.atan2(feet[2] - first[1], feet[0] - first[0]) * 1.27) & 7),
    );
    expect(sides.size).toBeGreaterThan(3);
  });

  it("closes ways that are open", () => {
    const blocked = night.engines.filter(({ reach }) => {
      return reach !== undefined && placesIn(reach).some((at) => !isFreeAt(stage, { at, level: reach.from[1] }));
    });
    expect(blocked).toEqual([]);
  });

  it("brings somebody in a lift to a free place", () => {
    const exits = night.engines.flatMap(({ exit }) => (exit === undefined ? [] : [exit]));
    expect(exits.filter(([x, level, z]) => !isFreeAt(stage, { at: [x, z], level }))).toEqual([]);
  });

  it("is never so near to another thing that nobody can tell what a key pays for", () => {
    const places = [...night.stores, ...night.doors, ...night.engines].map(
      ({ at, level = 0 }) => [at[0], level, at[1]] as const,
    );
    const near = places.flatMap((one, index) =>
      places
        .slice(index + 1)
        .filter((other) => Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]) < 1.9)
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
