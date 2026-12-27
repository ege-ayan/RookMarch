import { MapId } from "@rookmarch/shared/maps/game-map";
import { describe, expect, it } from "vitest";

import { mapsFor } from "#/match/rotation.ts";

describe("the maps of a room", () => {
  it("are the one that was asked for", () => {
    expect(mapsFor(MapId.crossroads, () => 0.5)).toEqual([MapId.crossroads]);
  });

  it("are the large ones in turns, from any of them on", () => {
    const { sainteAurore, redFoundry, kasrElWadi, eisbruck } = MapId;
    expect(mapsFor(null, () => 0)).toEqual([sainteAurore, redFoundry, kasrElWadi, eisbruck]);
    expect(mapsFor(null, () => 0.999)).toEqual([eisbruck, sainteAurore, redFoundry, kasrElWadi]);
  });
});
