import { MapId } from "@rookmarch/shared/maps/game-map";
import { Hour } from "@rookmarch/shared/maps/hour";
import { Mode } from "@rookmarch/shared/rules";
import { describe, expect, it } from "vitest";

import { hoursFor, mapsFor } from "#/match/rotation.ts";

describe("the maps of a room", () => {
  it("are the one that was asked for", () => {
    expect(mapsFor({ mode: Mode.battle, map: MapId.crossroads }, () => 0.5)).toEqual([MapId.crossroads]);
  });

  it("are the large ones in turns, from any of them on", () => {
    const { stalingrad, elGuettar, berlin, mortain, prokhorovka, trieste } = MapId;
    const large = { mode: Mode.battle, map: null };
    expect(mapsFor(large, () => 0)).toEqual([stalingrad, elGuettar, berlin, mortain, prokhorovka, trieste]);
    expect(mapsFor(large, () => 0.999)).toEqual([trieste, stalingrad, elGuettar, berlin, mortain, prokhorovka]);
  });

  it("are never one without places for two teams", () => {
    expect(mapsFor({ mode: Mode.battle, map: MapId.vauclairMill }, () => 0)).toHaveLength(6);
  });

  it("are those with walls at night, or another one that has a night", () => {
    const atNight = (map: MapId | null): readonly MapId[] => mapsFor({ mode: Mode.night, map }, () => 0);
    const { vauclairMill, hollenfels, saltgrave } = MapId;
    expect(atNight(null)).toEqual([vauclairMill, hollenfels, saltgrave]);
    expect(atNight(MapId.berlin)).toEqual([vauclairMill, hollenfels, saltgrave]);
    expect(atNight(MapId.crossroads)).toEqual([MapId.crossroads]);
  });
});

describe("the times of day of a room", () => {
  it("are the one that was asked for", () => {
    expect(hoursFor({ mode: Mode.zones, hour: Hour.night }, () => 0)).toEqual([Hour.night]);
  });

  it("let every map come by day and by night when they take turns", () => {
    const hours = hoursFor({ mode: Mode.battle, hour: null }, () => 0.3);
    const maps = mapsFor({ mode: Mode.battle, map: null }, () => 0.3);
    const matches = Array.from({ length: hours.length * maps.length }, (_, turn) => {
      return `${String(maps[turn % maps.length])} ${String(hours[turn % hours.length])}`;
    });
    expect(new Set(matches).size).toBe(maps.length * 2);
  });

  it("are always night for the dead", () => {
    expect(hoursFor({ mode: Mode.night, hour: Hour.day }, () => 0)).toEqual([Hour.night]);
  });
});
