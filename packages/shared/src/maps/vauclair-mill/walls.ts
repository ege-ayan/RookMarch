import { Material } from "#/world/material.ts";
import type { BlockBox } from "#/world/voxel-world.ts";

import type { DoorSite, FlatPlace } from "../game-map.ts";
import { scatter } from "../terrain.ts";
import { STREAM, streamAt } from "./lie-of-the-land.ts";
import { boxBetween, inWorld, SIDE, type Spot, type Village } from "./village.ts";

/**
 * The walls keep people where they have paid to be, while the dead climb over them. Their heart is of core, or
 * the first rocket would open every door. Only the farm has walls that break.
 */

/** In blocks. More than somebody can get over from an upper floor, and no more than the dead can climb. */
const WALL = { height: 9, low: 6, farm: 5 } as const;
/** Metres. */
const THICK = 1.5;

/** Where the walls between the quarters begin, in metres. */
export const LINES = { north: 33, south: 68, middle: 46, hill: 50 } as const;

type Run = {
  from: FlatPlace;
  to: FlatPlace;
  height: number;
  /** Whether something in it never breaks. */
  isFirm: boolean;
};

const [NORTH, SOUTH] = [-0.5, SIDE - 0.5];
const FARM = LINES.south + THICK;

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
  wall([1, LINES.north], [SIDE - 1, LINES.north + THICK]),
  wall([1, LINES.south], [SIDE - 1, FARM]),
  wall([LINES.middle, LINES.north + THICK], [LINES.middle + THICK, LINES.south]),
  wall([LINES.hill, 1], [LINES.hill + THICK, LINES.north]),
  // Around the farm. The road and the sunken lane come in through the gaps.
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

/** Metres. */
const DOOR = { width: 4, height: 8 } as const;

const Way = { east: 0, south: 1 } as const;
type Way = (typeof Way)[keyof typeof Way];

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

/** `way` is the one that its wall runs. */
function door(name: string, [east, south]: FlatPlace, way: Way, price: number): DoorSite {
  const [spanX, spanZ] = way === Way.east ? [DOOR.width, THICK] : [THICK, DOOR.width];
  return {
    name,
    price,
    at: inWorld([east + spanX / 2, south + spanZ / 2]),
    box: boxBetween([east, 0, south], [east + spanX, DOOR.height, south + spanZ]),
  };
}

export function raiseWalls(village: Village): void {
  for (const run of RUNS) {
    raiseRun(village, run);
  }
  for (const { from, length } of GRATES) {
    setGrate(village, from, length);
  }
  for (const east of [0, SIDE - 1]) {
    openForStream(village, east);
  }
  for (const { box } of DOORS) {
    hangDoor(village, box);
  }
}

function raiseRun(village: Village, { from: [fromX, fromZ], to: [toX, toZ], height, isFirm }: Run): void {
  const isAlongEast = toX - fromX > toZ - fromZ;
  village.fill([fromX, -4, fromZ], [toX, height, toZ], Material.stone);
  if (isFirm) {
    const [asideX, asideZ] = isAlongEast ? [0, 0.5] : [0.5, 0];
    village.fill([fromX + asideX, -4, fromZ + asideZ], [toX - asideX, height - 1, toZ - asideZ], Material.core);
  }
  const length = isAlongEast ? toX - fromX : toZ - fromZ;
  for (let along = 0; along < length; along += 1.5) {
    const isWorn = scatter(Math.round((fromX + along) * 2), Math.round((fromZ + along) * 2)) % 3 === 0;
    const start: Spot = isAlongEast ? [fromX + along, 0, fromZ] : [fromX, 0, fromZ + along];
    if (isWorn) {
      crown(
        village,
        start,
        isAlongEast ? [Math.min(1.5, length - along), toZ - fromZ] : [toX - fromX, Math.min(1.5, length - along)],
        height,
        isFirm,
      );
    }
  }
}

/** Some stones stand higher than the rest, and low walls have lost a few. */
function crown(
  village: Village,
  [x, , z]: Spot,
  [spanX, spanZ]: readonly [number, number],
  height: number,
  isFirm: boolean,
): void {
  if (isFirm) {
    village.fill([x, height, z], [x + spanX, height + 1, z + spanZ], Material.stone);
  } else {
    village.fill([x, height - 1, z], [x + spanX, height, z + spanZ], Material.air);
  }
}

/** Posts of iron that nothing breaks, so close that nobody gets through between them. */
function setGrate(village: Village, [east, south]: FlatPlace, length: number, bottom = 0): void {
  village.fill([east, -4, south], [east + 1, bottom, south + length], Material.stone);
  for (let along = 0; along < length; along += 1) {
    village.post([east + 0.5, bottom, south + along], WALL.low - bottom, Material.core);
  }
  village.fill([east + 0.5, WALL.low - 1, south], [east + 1, WALL.low, south + length], Material.rust);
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
  setGrate(village, [east, south], length, -STREAM.depth);
}

/** Planks on both sides of a heart of iron, under a beam. */
function hangDoor({ world }: Village, { from, to }: BlockBox): void {
  const [spanX, spanZ] = [to[0] - from[0], to[2] - from[2]];
  const [inX, inZ] = spanX > spanZ ? [0, 1] : [1, 0];
  world.fill(
    { from: [from[0] - 1 + inX, to[1], from[2] - 1 + inZ], to: [to[0] + 1 - inX, to[1] + 1, to[2] + 1 - inZ] },
    Material.wood,
  );
  world.fill({ from, to }, Material.wood);
  world.fill({ from: [from[0] + inX, from[1], from[2] + inZ], to: [to[0] - inX, to[1], to[2] - inZ] }, Material.core);
  for (const up of [1, 5]) {
    world.fill({ from: [from[0], from[1] + up, from[2]], to: [to[0], from[1] + up + 1, to[2]] }, Material.rust);
  }
}
