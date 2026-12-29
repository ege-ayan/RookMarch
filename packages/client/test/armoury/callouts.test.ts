import { describe, expect, it } from "vitest";

import { spread } from "#/armoury/callouts.ts";

const ROOM = 300;

function gapsOf(tops: readonly number[], height: number): readonly number[] {
  return tops.slice(1).map((top, index) => top - (tops[index] ?? 0) - height);
}

describe("labels beside a model", () => {
  it("stay where they belong when there is room", () => {
    expect(spread([20, 100, 200], [30, 30, 30], ROOM)).toEqual([20, 100, 200]);
  });

  it("move apart where they would lie on top of each other", () => {
    const tops = spread([100, 105, 110], [30, 30, 30], ROOM);
    expect(Math.min(...gapsOf(tops, 30))).toBeGreaterThanOrEqual(0);
  });

  it("stay in the picture at both ends", () => {
    const tops = spread([-50, 280, 290], [30, 30, 30], ROOM);
    expect(tops[0]).toBeGreaterThanOrEqual(0);
    expect((tops.at(-1) ?? ROOM) + 30).toBeLessThanOrEqual(ROOM);
    expect(Math.min(...gapsOf(tops, 30))).toBeGreaterThanOrEqual(0);
  });
});
