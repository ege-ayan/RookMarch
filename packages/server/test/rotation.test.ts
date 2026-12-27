import { MapId } from "@rookmarch/shared/maps/game-map";
import { Mode } from "@rookmarch/shared/rules";
import { describe, expect, it } from "vitest";

import { mapsFor } from "#/match/rotation.ts";

describe("the maps of a room", () => {
  it("are the one that was asked for", () => {
    expect(mapsFor({ mode: Mode.battle, map: MapId.crossroads }, () => 0.5)).toEqual([MapId.crossroads]);
  });

  it("are the large ones in turns, from any of them on", () => {
    const { sainteAurore, redFoundry, kasrElWadi } = MapId;
    expect(mapsFor({ mode: Mode.battle, map: null }, () => 0)).toEqual([sainteAurore, redFoundry, kasrElWadi]);
    expect(mapsFor({ mode: Mode.battle, map: null }, () => 0.999)).toEqual([kasrElWadi, sainteAurore, redFoundry]);
  });
});
