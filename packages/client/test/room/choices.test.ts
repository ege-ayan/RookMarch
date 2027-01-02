import { MapId } from "@rookmarch/shared/maps/game-map";
import { Hour } from "@rookmarch/shared/maps/hour";
import { BATTLE_MAP_IDS } from "@rookmarch/shared/maps/maps";
import { type RoomSettings, USUAL_LENGTH } from "@rookmarch/shared/room-plan";
import { MODES, Mode } from "@rookmarch/shared/rules";
import { describe, expect, it } from "vitest";

import { placeOf } from "#/room/plan-names.ts";
import {
  DIFFICULTY_CHOICES,
  GAME_CHOICES,
  HOUR_CHOICES,
  LENGTH_CHOICES,
  MAP_CHOICES,
  pointChoices,
} from "#/room/rule-choices.ts";

const SETTINGS: RoomSettings = {
  ...USUAL_LENGTH,
  ...{ mode: Mode.zones, map: null, hour: null, hasFriendlyFire: false, isOpen: true },
};

describe("what a host chooses from", () => {
  it("has a picture for every game and every map", () => {
    const games = GAME_CHOICES.flatMap(({ choices }) => choices);
    const maps = MAP_CHOICES.flatMap(({ choices }) => choices);
    expect(games.map(({ value }) => value)).toEqual(MODES);
    expect(maps.map(({ value }) => value)).toEqual([null, ...BATTLE_MAP_IDS]);
    expect([...games, ...maps].flatMap(({ pictures = [""] }) => pictures)).not.toContain("");
  });

  it("has a name for everything else", () => {
    for (const groups of [HOUR_CHOICES, LENGTH_CHOICES, DIFFICULTY_CHOICES, ...MODES.map(pointChoices)]) {
      const names = groups.flatMap(({ choices }) => choices.map(({ name }) => name));
      expect(names.length).toBeGreaterThan(1);
      expect(new Set(names).size).toBe(names.length);
    }
  });
});

describe("where a match takes place", () => {
  it("is one map, or the first of all of them", () => {
    const first = { map: MapId.berlin, hour: Hour.night };
    expect(placeOf({ ...SETTINGS, map: MapId.berlin }, first)).toBe("Berlin by night");
    const pitch = { map: MapId.dudPark, hour: Hour.day };
    expect(placeOf({ ...SETTINGS, mode: Mode.football }, pitch)).toBe("Dud Park");
    expect(placeOf({ ...SETTINGS, map: null }, { ...first, hour: Hour.day })).toBe("Berlin, then the others");
  });
});
