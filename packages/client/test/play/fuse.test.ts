import { describe, expect, it } from "vitest";

import { Fuse } from "#/play/fuse.ts";

const FRAME = 1 / 60;

/** How often it ticks within so many seconds. */
function ticksWith(strain: number, seconds = 5, framesPerSecond = 60): number {
  const fuse = new Fuse();
  const frames = Array.from({ length: seconds * framesPerSecond }, () => 1 / framesPerSecond);
  return frames
    .map((frame) => fuse.advance({ place: [0, 0, 0], strain }, frame))
    .filter((racket) => racket?.ticks === true).length;
}

describe("a bomb", () => {
  it("ticks more and more often the more it has taken", () => {
    const counts = [10, 30, 60, 95].map((strain) => ticksWith(strain));
    expect(counts[0]).toBe(0);
    expect(counts.toSorted((one, other) => one - other)).toEqual(counts);
    expect(new Set(counts).size).toBe(counts.length);
  });

  it("ticks as often with few frames as with many", () => {
    const counts = [30, 60, 144].map((framesPerSecond) => ticksWith(95, 20, framesPerSecond));
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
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
