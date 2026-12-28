import { Material } from "#/world/material.ts";

import type { DoorSite, FlatPlace } from "../game-map.ts";
import { doorIn, hangDoor, type Run, raiseRun, WALL_THICK, type WallLook, Way } from "../kit/ramparts.ts";
import { type Island, LAND, ORIGIN } from "./island.ts";

/** In blocks. More than somebody can get over, and no more than the dead can climb. */
const HEIGHT = 9;
const LOOK: WallLook = { stone: Material.brick, crown: Material.concrete, isEmbattled: true, footing: 7 };

/** So far a wall goes on over the sea, or people would jump around its end. In metres. */
const BEYOND = 3;
const THICK = WALL_THICK;

/** Where the walls between the quarters begin, in metres. The dead come over the quays, so that these are all there are. */
export const LINES = { north: 38, cannery: 32, boatyard: 66.5, rock: 72 } as const;

const RUNS: readonly Run[] = [
  wall([LAND.west - BEYOND, LINES.north], [LAND.east + BEYOND, LINES.north + THICK]),
  wall([LINES.cannery, LINES.north + THICK], [LINES.cannery + THICK, LAND.south + BEYOND]),
  wall([LINES.boatyard, LINES.north + THICK], [LINES.boatyard + THICK, LAND.south + BEYOND]),
  wall([LINES.rock, LAND.north - BEYOND], [LINES.rock + THICK, LINES.north]),
  // Along the berth of the freighter, or its deck would be a way in.
  wall([LAND.west, 12], [LAND.west + THICK, LINES.north]),
  wall([LAND.west, LINES.north + THICK], [LAND.west + THICK, LAND.south]),
];

function wall(from: FlatPlace, to: FlatPlace): Run {
  return { from, to, height: HEIGHT, isFirm: true };
}

/** What it costs a team of four to open them. */
const PRICES = { near: 750, middle: 1000, far: 1500 } as const;

export const DOORS: readonly DoorSite[] = [
  door("Cannery gate", [LINES.cannery, 56], Way.south, PRICES.near),
  door("Boatyard gate", [LINES.boatyard, 56], Way.south, PRICES.near),
  door("Market gate", [48, LINES.north], Way.east, PRICES.middle),
  door("Smokehouse gate", [14, LINES.north], Way.east, PRICES.middle),
  door("Rock gate", [LINES.rock, 18], Way.south, PRICES.middle),
  door("Light keeper's gate", [84, LINES.north], Way.east, PRICES.far),
  door("Gangway", [LAND.west, 40], Way.south, PRICES.near),
];

function door(name: string, at: FlatPlace, way: Way, price: number): DoorSite {
  return doorIn(ORIGIN, { name, price, at, way });
}

export function raiseWalls(island: Island): void {
  for (const run of RUNS) {
    raiseRun(island, run, LOOK);
  }
  for (const { box } of DOORS) {
    hangDoor(island, box);
  }
}
