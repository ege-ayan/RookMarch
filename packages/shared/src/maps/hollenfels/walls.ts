import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { DoorSite, FlatPlace } from "../game-map.ts";
import type { Origin } from "../kit/grounds.ts";
import { disc } from "../kit/landmarks.ts";
import { doorIn, hangDoor, type Run, raiseRun, WALL_THICK, type WallLook, Way } from "../kit/ramparts.ts";
import { BLOCKS } from "../layout.ts";
import { type Castle, CORNER, EDGES, MIDDLE_WARD, SIDE, UPPER_WARD } from "./castle.ts";
import { ground } from "./lie-of-the-land.ts";

/** In blocks above the ward behind it. More than somebody can get over, and no more than the dead can climb. */
const WALL = { height: 9, low: 6 } as const;
/** The walls between two terraces go down to the lower one. */
const LOOK: WallLook = { stone: Material.stone, crown: Material.stone, isEmbattled: true, footing: 8 };

const THICK = WALL_THICK;
const INNER = SIDE - THICK;
/** Where the walls begin that stand between two wards, in metres. */
const [UPPER, MIDDLE] = [EDGES.upper - THICK, EDGES.middle - THICK];
/** The great hall stands between the two courts of the middle ward. */
export const HALL = { west: 34, east: 60.5 } as const;
/** Between the garden of the chapel and the keep. */
const CLOISTER = 47;
/** The way in from the causeway stands open. Its portcullis came down long ago. */
const GATE: { from: number; to: number; height: number } = { from: 45, to: 51, height: 9 };

const GATE_RUNS: readonly Run[] = [
  wall([0, INNER], [20, SIDE]),
  wall([20, INNER], [25, SIDE], WALL.low),
  wall([25, INNER], [GATE.from, SIDE]),
  wall([GATE.to, INNER], [71, SIDE]),
  wall([71, INNER], [76, SIDE], WALL.low),
  wall([76, INNER], [SIDE, SIDE]),
  wall([0, EDGES.middle], [THICK, 80]),
  wall([0, 80], [THICK, 84], WALL.low),
  wall([0, 84], [THICK, INNER]),
  wall([INNER, EDGES.middle], [SIDE, 80]),
  wall([INNER, 80], [SIDE, 84], WALL.low),
  wall([INNER, 84], [SIDE, INNER]),
];

const MIDDLE_RUNS: readonly Run[] = [
  wall([0, MIDDLE], [SIDE, EDGES.middle]),
  wall([0, EDGES.upper], [THICK, 47]),
  wall([0, 47], [THICK, 51], WALL.low),
  wall([0, 51], [THICK, MIDDLE]),
  wall([INNER, EDGES.upper], [SIDE, 47]),
  wall([INNER, 47], [SIDE, 51], WALL.low),
  wall([INNER, 51], [SIDE, MIDDLE]),
  wall([HALL.west, EDGES.upper], [HALL.west + THICK, MIDDLE]),
  wall([HALL.east, EDGES.upper], [HALL.east + THICK, MIDDLE]),
];

const UPPER_RUNS: readonly Run[] = [
  wall([0, UPPER], [SIDE, EDGES.upper]),
  wall([0, 0], [33, THICK]),
  wall([33, 0], [38, THICK], WALL.low),
  wall([38, 0], [56, THICK]),
  wall([56, 0], [61, THICK], WALL.low),
  wall([61, 0], [SIDE, THICK]),
  wall([0, THICK], [THICK, 20]),
  wall([0, 20], [THICK, 24], WALL.low),
  wall([0, 24], [THICK, UPPER]),
  wall([INNER, THICK], [SIDE, 20]),
  wall([INNER, 20], [SIDE, 24], WALL.low),
  wall([INNER, 24], [SIDE, UPPER]),
  wall([CLOISTER, THICK], [CLOISTER + THICK, UPPER]),
];

function wall(from: FlatPlace, to: FlatPlace, height: number = WALL.height): Run {
  return { from, to, height, isFirm: true };
}

/** What it costs a team of four to open them. */
const PRICES = { near: 750, middle: 1000, far: 1500 } as const;

export const DOORS: readonly DoorSite[] = [
  door(MIDDLE_WARD, "Kitchen gate", [14, MIDDLE], Way.east, PRICES.near),
  door(MIDDLE_WARD, "Armoury gate", [77, MIDDLE], Way.east, PRICES.middle),
  door(MIDDLE_WARD, "Hall door", [HALL.west, 56], Way.south, PRICES.near),
  door(MIDDLE_WARD, "Knights' door", [HALL.east, 50], Way.south, PRICES.near),
  door(UPPER_WARD, "Chapel gate", [14, UPPER], Way.east, PRICES.middle),
  door(UPPER_WARD, "Keep gate", [77, UPPER], Way.east, PRICES.far),
  door(UPPER_WARD, "Cloister gate", [CLOISTER, 17], Way.south, PRICES.middle),
];

function door(ward: Origin, name: string, at: FlatPlace, way: Way, price: number): DoorSite {
  return doorIn(ward, { name, price, at, way });
}

/** Of the corners, and of the two beside the gate, in blocks above the ward that they belong to. */
const TOWERS: readonly { at: FlatPlace; reach: number; top: number }[] = [
  { at: [1, 1], reach: 8, top: 19 },
  { at: [SIDE - 1, 1], reach: 8, top: 19 },
  { at: [1, SIDE - 1], reach: 8, top: 17 },
  { at: [SIDE - 1, SIDE - 1], reach: 8, top: 17 },
  { at: [1, EDGES.middle - 1], reach: 6, top: 15 },
  { at: [SIDE - 1, EDGES.middle - 1], reach: 6, top: 15 },
  { at: [42.5, SIDE - 1], reach: 5, top: 20 },
  { at: [53.5, SIDE - 1], reach: 5, top: 20 },
];

export function raiseWalls(castle: Castle): void {
  // The walls run through the towers, so that no rocket opens a way through one.
  for (const tower of TOWERS) {
    raiseTower(castle.gate.world, tower);
  }
  for (const [ward, runs] of [
    [castle.gate, GATE_RUNS],
    [castle.middle, MIDDLE_RUNS],
    [castle.upper, UPPER_RUNS],
  ] as const) {
    for (const run of runs) {
      raiseRun(ward, run, LOOK);
    }
  }
  raiseGate(castle);
  for (const { box } of DOORS) {
    hangDoor(castle.gate, box);
  }
}

/** Full, with a dark band below its pointed roof. */
function raiseTower(world: VoxelWorld, { at, reach, top }: (typeof TOWERS)[number]): void {
  const middle = [Math.round((CORNER.x + at[0]) * BLOCKS), Math.round((CORNER.z + at[1]) * BLOCKS)] as const;
  const foot = ground(...middle);
  disc(world, middle, reach, [foot - 8, foot + top], Material.stone);
  disc(world, middle, reach + 1, [foot + top - 3, foot + top - 1], Material.sootyBrick);
  for (let layer = 0; layer <= reach + 1; layer += 1) {
    disc(world, middle, reach + 1 - layer, [foot + top + layer * 2, foot + top + layer * 2 + 2], Material.slate);
  }
}

/** An arch between its towers, with the teeth of the portcullis and a room above it. */
function raiseGate({ gate }: Castle): void {
  const { from, to, height } = GATE;
  gate.fill([from, height, INNER - 0.5], [to, height + 7, SIDE + 0.5], Material.stone);
  gate.fill([from, height + 7, INNER - 1], [to, height + 8, SIDE + 1], Material.slate);
  for (let east = from; east < to; east += 1) {
    gate.post([east, height - 2, INNER + 0.5], 2, Material.rust);
  }
  for (const east of [from + 1, to - 2]) {
    gate.fill([east, height + 3, SIDE], [east + 1, height + 5, SIDE + 0.5], Material.lamp);
  }
  gate.lamp([48, height - 1, INNER]);
}
