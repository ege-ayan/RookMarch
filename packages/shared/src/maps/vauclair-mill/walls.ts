import { Material } from "#/world/material.ts";

import type { DoorSite, FlatPlace } from "../game-map.ts";
import { doorIn, hangDoor, type Run, raiseRun, setGrate, WALL_THICK, type WallLook, Way } from "../kit/ramparts.ts";
import { STREAM, streamAt } from "./lie-of-the-land.ts";
import { ORIGIN, SIDE, type Village } from "./village.ts";

/** In blocks. More than somebody can get over from an upper floor, and no more than the dead can climb. */
const WALL = { height: 9, low: 6, farm: 5 } as const;

const LOOK: WallLook = { stone: Material.stone, crown: Material.stone };

/** Where the walls between the quarters begin, in metres. */
export const LINES = { north: 33, south: 68, middle: 46, hill: 50 } as const;

const [NORTH, SOUTH] = [-0.5, SIDE - 0.5];
const FARM = LINES.south + WALL_THICK;

const RUNS: readonly Run[] = [
  // Around the village, with low pieces where the dead get in sooner.
  wall([NORTH, NORTH], [38, 1]),
  wall([38, NORTH], [43, 1], WALL.low),
  wall([43, NORTH], [61, 1]),
  wall([61, NORTH], [66, 1], WALL.low),
  wall([66, NORTH], [SIDE + 0.5, 1]),
  wall([NORTH, 1], [1, 10]),
  wall([NORTH, 10], [1, 14], WALL.low),
  wall([NORTH, 14], [1, 53]),
  wall([NORTH, 57], [1, FARM]),
  wall([SIDE - 1, 1], [SIDE + 0.5, 13]),
  wall([SIDE - 1, 18], [SIDE + 0.5, 46]),
  wall([SIDE - 1, 50], [SIDE + 0.5, FARM]),
  // Between the quarters.
  wall([1, LINES.north], [SIDE - 1, LINES.north + WALL_THICK]),
  wall([1, LINES.south], [SIDE - 1, FARM]),
  wall([LINES.middle, LINES.north + WALL_THICK], [LINES.middle + WALL_THICK, LINES.south]),
  wall([LINES.hill, 1], [LINES.hill + WALL_THICK, LINES.north]),
  // Around the farm, whose walls break. The road and the sunken lane come in through the gaps.
  { from: [0, FARM], to: [1, 87], height: WALL.farm, isFirm: false },
  { from: [0, 91], to: [1, SIDE], height: WALL.farm, isFirm: false },
  { from: [SIDE - 1, FARM], to: [SIDE, 76], height: WALL.farm, isFirm: false },
  { from: [SIDE - 1, 79], to: [SIDE, SIDE], height: WALL.farm, isFirm: false },
  { from: [1, SOUTH - 0.5], to: [27, SIDE], height: WALL.farm, isFirm: false },
  { from: [33, SOUTH - 0.5], to: [58, SIDE], height: WALL.farm, isFirm: false },
  { from: [60, SOUTH - 0.5], to: [78, SIDE], height: WALL.farm, isFirm: false },
  { from: [84, SOUTH - 0.5], to: [SIDE - 1, SIDE], height: WALL.farm, isFirm: false },
];

function wall(from: FlatPlace, to: FlatPlace, height: number = WALL.height): Run {
  return { from, to, height, isFirm: true };
}

/** Barred openings in the outer wall: to be shot through, and climbed over by the dead. Along z. */
const GRATES: readonly { from: FlatPlace; length: number }[] = [
  { from: [0, 53], length: 4 },
  { from: [SIDE - 1, 13], length: 5 },
  { from: [SIDE - 1, 46], length: 4 },
];

/** What it costs a team of four to open them. */
const PRICES = { near: 750, middle: 1000, far: 1500 } as const;

export const DOORS: readonly DoorSite[] = [
  door("Street gate", [20, LINES.south], Way.east, PRICES.near),
  door("Yard gate", [71, LINES.south], Way.east, PRICES.far),
  door("Mill gate", [LINES.middle, 54], Way.south, PRICES.near),
  door("Churchyard gate", [29, LINES.north], Way.east, PRICES.middle),
  door("Bridge gate", [80, LINES.north], Way.east, PRICES.middle),
  door("Orchard gate", [LINES.hill, 22], Way.south, PRICES.middle),
];

function door(name: string, at: FlatPlace, way: Way, price: number): DoorSite {
  return doorIn(ORIGIN, { name, price, at, way });
}

export function raiseWalls(village: Village): void {
  for (const run of RUNS) {
    raiseRun(village, run, LOOK);
  }
  for (const { from, length } of GRATES) {
    setGrate(village, from, { length, top: WALL.low });
  }
  for (const east of [0, SIDE - 1]) {
    openForStream(village, east);
  }
  for (const { box } of DOORS) {
    hangDoor(village, box);
  }
}

/** The stream passes below a grate as well. */
function openForStream(village: Village, east: number): void {
  const south = Math.round(streamAt(east)) - STREAM.halfWidth;
  const length = STREAM.halfWidth * 2;
  const outside = east === 0 ? [-0.5, 1] : [SIDE - 1, SIDE + 0.5];
  village.fill(
    [outside[0] ?? 0, -STREAM.depth, south],
    [outside[1] ?? 0, WALL.height + 1, south + length],
    Material.air,
  );
  setGrate(village, [east, south], { length, bottom: -STREAM.depth, top: WALL.low });
}
