import { describe, expect, it } from "vitest";

import { BATTLE_MAP_IDS, MAP_IDS, mapOf } from "#/maps/maps.ts";

describe("map ids", () => {
  it("leave no number out, as a packet names a map by its place in the list", () => {
    expect(MAP_IDS).toEqual(MAP_IDS.map((_, index) => index));
  });
});

describe("strongholds", () => {
  it("are one or two on every battle map, and never the same ones", () => {
    const kinds = BATTLE_MAP_IDS.map((id) => mapOf(id).strongholds.map(({ kind }) => kind));
    for (const ofMap of kinds) {
      expect(ofMap.length).toBeGreaterThan(0);
      expect(ofMap.length).toBeLessThanOrEqual(2);
      expect(new Set(ofMap).size).toBe(ofMap.length);
    }
    expect(new Set(kinds.map((ofMap) => ofMap.toSorted((one, other) => one - other).join())).size).toBe(kinds.length);
  });
});
