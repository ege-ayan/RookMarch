import { Box3, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { directionsTowards, FIRST_OF_ALL, RUNS, runsWith, SHADED } from "#/scene/chunks/runs.ts";

const [EAST, WEST, UP, DOWN, SOUTH, NORTH] = [0, 1, 2, 3, 4, 5];
const BOX = new Box3(new Vector3(32, 10, 32), new Vector3(64, 30, 64));

function drawnFrom(place: readonly [number, number, number]): readonly number[] {
  return RUNS.slice(...runsWith(directionsTowards(place, BOX))).toSorted((one, other) => one - other);
}

describe("the runs of a tile", () => {
  it("have everything that can be seen, once, wherever it is seen from", () => {
    for (const x of [0, 48, 100]) {
      for (const y of [0, 20, 100]) {
        for (const z of [0, 48, 100]) {
          const drawn = drawnFrom([x, y, z]);
          const seen = [x > 32 && EAST, x < 64 && WEST, y > 10 && UP, y < 30 && DOWN, z > 32 && SOUTH, z < 64 && NORTH];
          expect(drawn).toEqual(expect.arrayContaining(seen.filter((direction) => direction !== false)));
          expect(new Set(drawn).size).toBe(drawn.length);
        }
      }
    }
  });

  it("leave out what is turned away", () => {
    expect(drawnFrom([0, 20, 0])).toEqual([WEST, UP, DOWN, NORTH]);
    expect(drawnFrom([100, 20, 0])).toEqual([EAST, UP, DOWN, NORTH]);
    expect(drawnFrom([100, 20, 100])).toEqual([EAST, UP, DOWN, SOUTH]);
    expect(drawnFrom([0, 20, 100])).toEqual([WEST, UP, DOWN, SOUTH]);
  });

  it("have only what the sun does not reach in one piece", () => {
    expect(RUNS.slice(...runsWith(SHADED)).toSorted((one, other) => one - other)).toEqual([WEST, DOWN, NORTH]);
  });

  it("begin again with everything", () => {
    expect(RUNS.slice(FIRST_OF_ALL).toSorted((one, other) => one - other)).toEqual([
      EAST,
      WEST,
      UP,
      DOWN,
      SOUTH,
      NORTH,
    ]);
  });
});
