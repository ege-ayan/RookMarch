import type { GameMap } from "@rookmarch/shared/maps/game-map";
import * as castle from "@rookmarch/shared/maps/hollenfels/castle";
import { HOLLENFELS } from "@rookmarch/shared/maps/hollenfels/hollenfels";
import { ORIGIN as ISLAND } from "@rookmarch/shared/maps/saltgrave/island";
import { SALTGRAVE } from "@rookmarch/shared/maps/saltgrave/saltgrave";
import { atNight, buildStage } from "@rookmarch/shared/maps/stage";
import { VAUCLAIR_MILL } from "@rookmarch/shared/maps/vauclair-mill/vauclair-mill";
import { ORIGIN } from "@rookmarch/shared/maps/vauclair-mill/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import { describe, expect, it } from "vitest";

import { HordeGrid } from "#/night/horde-grid.ts";

/** What somebody gets over without a ladder, in metres. */
const VAULT = 1.5;

type Origin = typeof castle.GATE_WARD;
/** Metres east, blocks up and metres south from there. */
type Place = readonly [from: Origin, east: number, up: number, south: number];

type Case = {
  name: string;
  map: GameMap;
  /** What only an open door leads to. */
  quarters: Readonly<Record<string, Place>>;
  /** Above and below, where the dead have to get to as well. */
  floors: Readonly<Record<string, Place>>;
  /** Those of them that people climb a ladder to. */
  ladders: readonly string[];
};

const CASES: readonly Case[] = [
  {
    name: "Vauclair Mill",
    map: VAUCLAIR_MILL,
    quarters: {
      street: [ORIGIN, 28, 0, 57],
      workshop: [ORIGIN, 74, 0, 60],
      churchyard: [ORIGIN, 27, 0, 24],
      hill: [ORIGIN, 56, 0, 24],
    },
    floors: {
      tunnel: [ORIGIN, 4.5, -8, 50.5],
      belfry: [ORIGIN, 10.5, 22, 10.5],
      inn: [ORIGIN, 30.5, 6, 50.5],
      mill: [ORIGIN, 62.5, 6, 50.5],
    },
    ladders: ["belfry", "mill"],
  },
  {
    name: "Hollenfels",
    map: HOLLENFELS,
    quarters: {
      kitchens: [castle.MIDDLE_WARD, 16, 0, 50],
      hall: [castle.MIDDLE_WARD, 47.5, 0, 50],
      armoury: [castle.MIDDLE_WARD, 78, 0, 55],
      chapel: [castle.UPPER_WARD, 20, 0, 20],
      keep: [castle.UPPER_WARD, 60, 0, 18],
    },
    floors: {
      walk: [castle.GATE_WARD, 20.5, 6, 93.5],
      gallery: [castle.MIDDLE_WARD, 45.5, 8, 36.5],
      "first floor of the keep": [castle.UPPER_WARD, 73.5, 8, 9.5],
      "second floor of the keep": [castle.UPPER_WARD, 73.5, 16, 9.5],
      "roof of the keep": [castle.UPPER_WARD, 74.5, 24, 15.5],
    },
    ladders: [],
  },
  {
    name: "Saltgrave",
    map: SALTGRAVE,
    quarters: {
      cannery: [ISLAND, 24, 0, 73],
      boatyard: [ISLAND, 80, 0, 60],
      village: [ISLAND, 50, 0, 26],
      rock: [ISLAND, 78, 0, 34],
    },
    floors: {
      "hold of the freighter": [ISLAND, -6, -6, 36],
      "deck of the freighter": [ISLAND, -9, 0, 42],
      "loft of the cannery": [ISLAND, 24, 7, 50],
      tavern: [ISLAND, 36, 6, 12],
      lighthouse: [ISLAND, 82, 49, 19],
    },
    ladders: ["lighthouse"],
  },
];

function placed([{ x, z, level }, east, up, south]: Place): Position {
  return [x + east, (level + up) * BLOCK_METRES, z + south];
}

function nightOf({ night }: GameMap): NonNullable<GameMap["night"]> {
  if (night === null) {
    throw new Error("Nobody can play it at night.");
  }
  return night;
}

function gridOf(map: GameMap, isOpen: boolean): HordeGrid {
  const { area, doors } = nightOf(map);
  const { world } = atNight(buildStage(map));
  for (const { box } of isOpen ? doors : []) {
    world.fill(box, Material.air);
  }
  return new HordeGrid(world, area);
}

/** On the ground of the map, before anything was built on it. */
function onGround({ ground }: GameMap, [x, z]: readonly [number, number]): Position {
  return [x, ground(Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)) * BLOCK_METRES, z];
}

function startOf(map: GameMap): Position {
  const [first = [0, 0] as const] = nightOf(map).start.places;
  return onGround(map, first);
}

/** Every node that can be got to from a place, by ways that rise no more than so many metres at once. */
function reachedFrom(grid: HordeGrid, place: Position, rise: number): ReadonlySet<number> {
  const reached = new Set([grid.nodeNear(place)]);
  for (const node of reached) {
    for (const { to } of grid.waysFrom(node)) {
      if (grid.heightOf(to) - grid.heightOf(node) <= rise) {
        reached.add(to);
      }
    }
  }
  return reached;
}

/** The names of those that are, or are not, among what was reached. */
function namesOf(places: Readonly<Record<string, Place>>, isAmong: (place: Position) => boolean): string[] {
  return Object.entries(places).flatMap(([name, place]) => (isAmong(placed(place)) ? [name] : []));
}

describe.each(CASES)("$name", ({ map, quarters, floors, ladders }) => {
  it("lets the dead get everywhere from outside, whatever is still shut", () => {
    const { area, stores, doors, engines } = nightOf(map);
    const grid = gridOf(map, false);
    const reached = reachedFrom(grid, onGround(map, [area.x + 2, area.z + 2]), Number.POSITIVE_INFINITY);
    const isMissed = (place: Position): boolean => !reached.has(grid.nodeNear(place));
    expect(isMissed(startOf(map))).toBe(false);
    expect([...stores, ...doors, ...engines].filter(({ at }) => isMissed(onGround(map, at)))).toEqual([]);
    expect(namesOf({ ...quarters, ...floors }, isMissed)).toEqual([]);
  });

  it("keeps people where they start until they open a door", () => {
    const grid = gridOf(map, false);
    const reached = reachedFrom(grid, startOf(map), VAULT);
    expect(namesOf(quarters, (place) => reached.has(grid.nodeNear(place)))).toEqual([]);
  });

  it("lets people walk everywhere once all doors are open", () => {
    const grid = gridOf(map, true);
    const reached = reachedFrom(grid, startOf(map), VAULT);
    expect(namesOf({ ...quarters, ...floors }, (place) => !reached.has(grid.nodeNear(place)))).toEqual(ladders);
  });
});
