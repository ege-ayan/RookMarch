import { MapId } from "@rookmarch/shared/maps/game-map";
import { Mode } from "@rookmarch/shared/rules";
import { describe, expect, it } from "vitest";

import { mapsFor } from "#/match/rotation.ts";

describe("the maps of a room", () => {
  it("are the one that was asked for", () => {
    expect(mapsFor({ mode: Mode.battle, map: MapId.crossroads }, () => 0.5)).toEqual([MapId.crossroads]);
  });

  it("are the large ones in turns, from any of them on", () => {
    const { sainteAurore, redFoundry, kasrElWadi, eisbruck } = MapId;
    const large = { mode: Mode.battle, map: null };
    expect(mapsFor(large, () => 0)).toEqual([sainteAurore, redFoundry, kasrElWadi, eisbruck]);
    expect(mapsFor(large, () => 0.999)).toEqual([eisbruck, sainteAurore, redFoundry, kasrElWadi]);
  });

  it("are never one without places for two teams", () => {
    expect(mapsFor({ mode: Mode.battle, map: MapId.vauclairMill }, () => 0)).toHaveLength(4);
  });

  it("are the mill at night, or another one that has a night", () => {
    const atNight = (map: MapId | null): readonly MapId[] => mapsFor({ mode: Mode.night, map }, () => 0);
    expect(atNight(null)).toEqual([MapId.vauclairMill]);
    expect(atNight(MapId.redFoundry)).toEqual([MapId.vauclairMill]);
    expect(atNight(MapId.crossroads)).toEqual([MapId.crossroads]);
  });
});
