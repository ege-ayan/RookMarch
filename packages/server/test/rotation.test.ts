import { MapId } from "@rookmarch/shared/maps/game-map";
import { Hour } from "@rookmarch/shared/maps/hour";
import { USUAL_FOOTBALL_LENGTH, USUAL_LENGTH } from "@rookmarch/shared/room-plan";
import { Mode } from "@rookmarch/shared/rules";
import { describe, expect, it } from "vitest";

import { changedSettings, hoursFor, mapsFor } from "#/match/rotation.ts";

describe("the maps of a room", () => {
  it("are the one that was asked for", () => {
    expect(mapsFor({ mode: Mode.battle, map: MapId.trieste }, () => 0.5)).toEqual([MapId.trieste]);
  });

  it("are the large ones in turns, from any of them on", () => {
    const { stalingrad, elGuettar, berlin, mortain, prokhorovka, trieste } = MapId;
    const large = { mode: Mode.battle, map: null };
    expect(mapsFor(large, () => 0)).toEqual([stalingrad, elGuettar, berlin, mortain, prokhorovka, trieste]);
    expect(mapsFor(large, () => 0.999)).toEqual([trieste, stalingrad, elGuettar, berlin, mortain, prokhorovka]);
  });
});

describe("the settings of a room", () => {
  const battle = {
    ...{ mode: Mode.battle, map: MapId.berlin, hour: null },
    ...{ hasFriendlyFire: true, isOpen: false, ...USUAL_LENGTH },
  } as const;

  it("have another map and count goals for football, and points again after it", () => {
    const football = changedSettings(battle, { mode: Mode.football });
    expect(football).toEqual({ ...battle, mode: Mode.football, map: null, ...USUAL_FOOTBALL_LENGTH });
    expect(mapsFor(football, () => 0)).toEqual([MapId.dudPark]);
    expect(changedSettings(football, { mode: Mode.zones })).toEqual({ ...battle, mode: Mode.zones, map: null });
  });

  it("take no number of points that the game does not know", () => {
    const football = changedSettings(battle, { mode: Mode.football, pointsToWin: 3 });
    expect(football.pointsToWin).toBe(3);
    expect(changedSettings(football, { pointsToWin: USUAL_LENGTH.pointsToWin })).toMatchObject(USUAL_FOOTBALL_LENGTH);
    expect(changedSettings(battle, { map: MapId.dudPark }).map).toBeNull();
  });
});

describe("the maps of a last stand", () => {
  it("are those with a position to hold", () => {
    expect(mapsFor({ mode: Mode.lastStand, map: null }, () => 0)).toEqual([MapId.mortain]);
    expect(mapsFor({ mode: Mode.lastStand, map: MapId.berlin }, () => 0)).toEqual([MapId.mortain]);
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
    expect(hoursFor({ mode: Mode.lastStand, hour: Hour.day }, () => 0)).toEqual([Hour.night]);
  });
});
