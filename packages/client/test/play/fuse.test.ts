import { describe, expect, it } from "vitest";

import { Fuse } from "#/play/fuse.ts";

const FRAME = 1 / 60;

/** How often it ticks within five seconds. */
function ticksWith(strain: number): number {
  const fuse = new Fuse();
  return Array.from({ length: 300 }, () => fuse.advance({ place: [0, 0, 0], strain }, FRAME)).filter(
    (racket) => racket?.ticks === true,
  ).length;
}

describe("a bomb", () => {
  it("ticks more and more often the more it has taken", () => {
    const counts = [10, 30, 60, 95].map(ticksWith);
    expect(counts[0]).toBe(0);
    expect(counts.toSorted((one, other) => one - other)).toEqual(counts);
    expect(new Set(counts).size).toBe(counts.length);
  });

  it("is heard when something hits it, and not while it rolls", () => {
    const fuse = new Fuse();
    const knocks = Array.from({ length: 60 }, (_, frame) => {
      // It rolls along, and is thrown back by something halfway.
      const x = frame < 30 ? frame * 0.1 : 3 - (frame - 30) * 0.05;
      return fuse.advance({ place: [x, 0, 0], strain: 0 }, FRAME)?.knock ?? 0;
    });
    // From a stand to rolling is a knock as well.
    expect(knocks.filter((knock) => knock > 0)).toHaveLength(2);
  });
});
