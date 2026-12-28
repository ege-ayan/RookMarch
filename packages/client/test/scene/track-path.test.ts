import { describe, expect, it } from "vitest";

import { TrackPath } from "#/scene/tanks/track-path.ts";

const GEAR = { z: [-20, 20], top: 10, cut: 4 } as const;

describe("the links of a track", () => {
  const path = new TrackPath(GEAR);
  const places = Array.from({ length: path.links }, (_, link) => path.at(link, 0));

  it("go all the way around, as far from each other everywhere", () => {
    const gaps = places.map(({ y, z }, index) => {
      const next = places[(index + 1) % places.length] ?? { y, z };
      return Math.hypot(next.y - y, next.z - z);
    });
    expect(Math.max(...gaps)).toBeLessThan(2.6);
    expect(Math.min(...places.map(({ y }) => y))).toBe(0);
    expect(Math.max(...places.map(({ y }) => y))).toBe(GEAR.top);
  });

  it("stay where they are on the ground while the tank rolls ahead over them", () => {
    const onGround = places.findIndex(({ y, z }) => y === 0 && Math.abs(z) < 5);
    const before = path.at(onGround, 0);
    expect(path.at(onGround, 3).z).toBeCloseTo(before.z + 3);
    expect(path.at(onGround, -3).z).toBeCloseTo(before.z - 3);
  });

  it("come back to where they were after a whole round", () => {
    const { y, z } = path.at(4, 0);
    const [first, second] = [path.at(0, 0), path.at(1, 0)];
    const round = Math.hypot(second.y - first.y, second.z - first.z) * path.links;
    const after = path.at(4, round);
    expect(after.y).toBeCloseTo(y);
    expect(after.z).toBeCloseTo(z);
  });
});
