import { describe, expect, it } from "vitest";

import { MAP_IDS } from "#/maps/maps.ts";

describe("map ids", () => {
  it("leave no number out, as a packet names a map by its place in the list", () => {
    expect(MAP_IDS).toEqual(MAP_IDS.map((_, index) => index));
  });
});
