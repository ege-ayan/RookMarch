import { MapId } from "@rookmarch/shared/maps/game-map";
import { describe, expect, it } from "vitest";

import { mapsFor, nightMapsFor } from "#/match/rotation.ts";

describe("the maps of a room", () => {
  it("are the one that was asked for", () => {
    expect(mapsFor(MapId.crossroads, () => 0.5)).toEqual([MapId.crossroads]);
  });

  it("are the large ones in turns, from any of them on", () => {
    const { sainteAurore, redFoundry, kasrElWadi } = MapId;
    expect(mapsFor(null, () => 0)).toEqual([sainteAurore, redFoundry, kasrElWadi]);
    expect(mapsFor(null, () => 0.999)).toEqual([kasrElWadi, sainteAurore, redFoundry]);
  });

  it("are never one without places for two teams", () => {
    expect(mapsFor(MapId.vauclairMill, () => 0)).toHaveLength(3);
  });

  it("are the mill at night, or another one that has a night", () => {
    expect(nightMapsFor(null)).toEqual([MapId.vauclairMill]);
    expect(nightMapsFor(MapId.redFoundry)).toEqual([MapId.vauclairMill]);
    expect(nightMapsFor(MapId.crossroads)).toEqual([MapId.crossroads]);
  });
});
