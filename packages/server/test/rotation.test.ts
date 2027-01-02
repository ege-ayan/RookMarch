import { MapId } from "@rookmarch/shared/maps/game-map";
import { Hour } from "@rookmarch/shared/maps/hour";
import { describe, expect, it } from "vitest";

import { hoursFor, mapsFor } from "#/match/rotation.ts";

describe("the maps of a room", () => {
  it("are the one that was asked for", () => {
    expect(mapsFor({ map: MapId.trieste }, () => 0.5)).toEqual([MapId.trieste]);
  });

  it("are the large ones in turns, from any of them on", () => {
    const { stalingrad, elGuettar, berlin, mortain, prokhorovka, trieste } = MapId;
    const large = { map: null };
    expect(mapsFor(large, () => 0)).toEqual([stalingrad, elGuettar, berlin, mortain, prokhorovka, trieste]);
    expect(mapsFor(large, () => 0.999)).toEqual([trieste, stalingrad, elGuettar, berlin, mortain, prokhorovka]);
  });
});

describe("the times of day of a room", () => {
  it("are the one that was asked for", () => {
    expect(hoursFor({ hour: Hour.night }, () => 0)).toEqual([Hour.night]);
  });

  it("let every map come by day and by night when they take turns", () => {
    const hours = hoursFor({ hour: null }, () => 0.3);
    const maps = mapsFor({ map: null }, () => 0.3);
    const matches = Array.from({ length: hours.length * maps.length }, (_, turn) => {
      return `${String(maps[turn % maps.length])} ${String(hours[turn % hours.length])}`;
    });
    expect(new Set(matches).size).toBe(maps.length * 2);
  });
});
