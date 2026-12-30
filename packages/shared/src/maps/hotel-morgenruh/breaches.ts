import type { Position } from "#/movement/collision.ts";
import { BLOCK_METRES } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";

import { type Breach, BreachKind, type FlatPlace } from "../game-map.ts";
import type { Grounds, Origin } from "../kit/grounds.ts";
import { Heading } from "../layout.ts";
import { scatter } from "../terrain.ts";
import { CELLAR, GROUND, type Hotel, STOREY, UPPER } from "./plan.ts";

/**
 * Every way in that the dead have. Each is described once, and both the hole in the wall and the place where somebody
 * climbs out of it are made after that. People get into none of them: the far end of each is iron or stone.
 */

const { north, east, south, west } = Heading;
type Side = (typeof Heading)[keyof typeof Heading];

/** A hole in a wall. `at` is the corner of what is cut out of it, a metre deep, and `looks` where its open side is. */
type Niche = { kind: BreachKind; at: FlatPlace; looks: Side; origin: Origin; wide?: number; tall?: number };

const SILL = 2;
/** Two flat rows of panes, and how high the windows of a hall are. */
const [LOW, TALL] = [5, 11] as const;

const window = (origin: Origin, at: FlatPlace, looks: Side, tall: number = LOW): Niche => {
  return { kind: BreachKind.window, at, looks, origin, tall };
};
const hole = (kind: BreachKind, origin: Origin, at: FlatPlace, looks: Side, wide?: number): Niche => {
  return { kind, at, looks, origin, tall: 5, ...(wide === undefined ? {} : { wide }) };
};

const NICHES: readonly Niche[] = [
  // The lobby and its gallery.
  window(GROUND, [26, 44], north, TALL),
  window(GROUND, [37, 44], north, TALL),
  window(UPPER, [22, 44], north),
  window(UPPER, [40, 44], north),
  hole(BreachKind.lift, GROUND, [21, 25], east, 3),
  hole(BreachKind.chimney, GROUND, [42, 29], west, 3),
  // The ballroom.
  window(GROUND, [1, 21], east, TALL),
  window(GROUND, [1, 27], east, TALL),
  window(GROUND, [1, 33], east, TALL),
  window(GROUND, [1, 39], east, TALL),
  window(GROUND, [3, 44], north, TALL),
  window(GROUND, [15, 44], north, TALL),
  // The bar and the card room.
  window(GROUND, [47, 44], north),
  window(GROUND, [54, 44], north),
  window(GROUND, [62, 37], west),
  window(GROUND, [62, 26], west),
  hole(BreachKind.chimney, GROUND, [46, 23], south, 2),
  // The kitchen.
  window(GROUND, [46, 1], south),
  window(GROUND, [54, 1], south),
  window(GROUND, [62, 4], west),
  // The winter garden.
  window(GROUND, [24, 1], south, TALL),
  window(GROUND, [31, 1], south, TALL),
  window(GROUND, [38, 1], south, TALL),
  // The luggage room.
  window(GROUND, [1, 8], east),
  window(GROUND, [16, 1], south),
  // Upstairs.
  window(UPPER, [1, 8], east),
  window(UPPER, [16, 1], south),
  window(UPPER, [45, 1], south),
  window(UPPER, [45, 44], north),
  window(UPPER, [55, 1], south),
  window(UPPER, [62, 3], west),
  window(UPPER, [62, 25], west),
  window(UPPER, [62, 33], west),
  window(UPPER, [55, 44], north),
  window(UPPER, [62, 40], west),
  // The boilers: they come out of the furnaces, and down the chute for the coal.
  hole(BreachKind.chimney, CELLAR, [22, 29], east, 2),
  hole(BreachKind.chimney, CELLAR, [22, 35], east, 2),
  hole(BreachKind.window, CELLAR, [38, 42], north, 2),
  hole(BreachKind.window, CELLAR, [41, 31], west, 2),
  // The office and its archive of staff.
  ...[23, 26, 29, 34, 37, 40].map((at) => hole(BreachKind.drawer, CELLAR, [at, 1], south, 1)),
  ...[3, 6, 9].map((at) => hole(BreachKind.drawer, CELLAR, [1, at], east, 1)),
  hole(BreachKind.drawer, CELLAR, [20, 3], west, 1),
  hole(BreachKind.window, CELLAR, [50, 7], south, 2),
];

type Spot = { kind: BreachKind; at: FlatPlace; origin: Origin };
const spot = (kind: BreachKind, origin: Origin, at: FlatPlace): Spot => ({ kind, at, origin });

/** Where the floor is not to be trusted, or the ceiling. */
const SPOTS: readonly Spot[] = [
  spot(BreachKind.ceiling, GROUND, [27, 42]),
  spot(BreachKind.ceiling, GROUND, [37, 34]),
  spot(BreachKind.ground, GROUND, [26, 32]),
  spot(BreachKind.ceiling, UPPER, [32, 25]),
  spot(BreachKind.ceiling, GROUND, [8, 34]),
  spot(BreachKind.ceiling, GROUND, [13, 26]),
  spot(BreachKind.ground, GROUND, [11, 41]),
  spot(BreachKind.ceiling, GROUND, [48, 36]),
  spot(BreachKind.ceiling, GROUND, [58, 30]),
  spot(BreachKind.ceiling, GROUND, [51, 17]),
  spot(BreachKind.ceiling, GROUND, [57, 4]),
  spot(BreachKind.ground, GROUND, [27, 7]),
  spot(BreachKind.ground, GROUND, [38, 17]),
  spot(BreachKind.ground, GROUND, [25, 17]),
  spot(BreachKind.ground, GROUND, [36, 5]),
  spot(BreachKind.ceiling, GROUND, [9, 9]),
  spot(BreachKind.ceiling, UPPER, [6, 9]),
  spot(BreachKind.ceiling, UPPER, [46, 20]),
  spot(BreachKind.ceiling, UPPER, [46, 37]),
  spot(BreachKind.ceiling, UPPER, [53, 14]),
  spot(BreachKind.ground, CELLAR, [26, 39]),
  spot(BreachKind.ground, CELLAR, [38, 28]),
  spot(BreachKind.ground, CELLAR, [47, 20]),
  spot(BreachKind.ground, CELLAR, [16, 9]),
  // The guests of the last season, under the snow of the forecourt.
  ...[
    [9, 50],
    [16, 60],
    [22, 52],
    [30, 61],
    [40, 60],
    [44, 51],
    [52, 58],
    [55, 49],
  ].map(([at = 0, down = 0]) => spot(BreachKind.ground, GROUND, [at, down])),
];

/** The way from a wall into its room. */
const INWARDS: ReadonlyMap<Side, FlatPlace> = new Map([
  [north, [0, -1]],
  [south, [0, 1]],
  [east, [1, 0]],
  [west, [-1, 0]],
]);

function inwards(looks: Side): FlatPlace {
  return INWARDS.get(looks) ?? [0, 1];
}

function sizeOf({ looks, wide = 2 }: Niche): FlatPlace {
  return inwards(looks)[0] === 0 ? [wide, 1] : [1, wide];
}

function sillOf(kind: BreachKind): number {
  return kind === BreachKind.window ? SILL : 0;
}

export const BREACHES: readonly Breach[] = [
  ...NICHES.map((niche): Breach => {
    const { kind, at, looks, origin } = niche;
    const [wide, deep] = sizeOf(niche);
    return { kind, feet: placeOf(origin, [at[0] + wide / 2, at[1] + deep / 2], sillOf(kind)), yaw: looks };
  }),
  ...SPOTS.map(({ kind, at, origin }, index): Breach => {
    return {
      kind,
      feet: placeOf(origin, [at[0] + 0.5, at[1] + 0.5], 0),
      yaw: [north, east, south, west][index % 4] ?? 0,
    };
  }),
];

function placeOf({ x, z, level }: Origin, [atX, atZ]: FlatPlace, up: number): Position {
  return [x + atX, (level + up) * BLOCK_METRES, z + atZ];
}

export function breakIn(hotel: Hotel): void {
  const floors = new Map<Origin, Grounds>([
    [CELLAR, hotel.cellar],
    [GROUND, hotel.ground],
    [UPPER, hotel.upper],
  ]);
  for (const niche of NICHES) {
    cutNiche(floors.get(niche.origin) ?? hotel.ground, niche);
  }
  for (const { kind, at, origin } of SPOTS) {
    const grounds = floors.get(origin) ?? hotel.ground;
    if (kind === BreachKind.ceiling) {
      breakCeiling(grounds, at, isUnderHall(origin, at) ? STOREY + 7 : 7);
    } else {
      breakFloor(grounds, at, origin === GROUND && at[1] > 46);
    }
  }
}

/** Whether nothing is above it but the ceiling of the floor over it. */
function isUnderHall(origin: Origin, [atEast, atSouth]: FlatPlace): boolean {
  const isInLobby = atEast >= 25 && atEast < 39 && atSouth >= 28;
  const isInBallroom = atEast < 16 && atSouth >= 18;
  return origin === GROUND && (isInLobby || isInBallroom);
}

function cutNiche(grounds: Grounds, niche: Niche): void {
  const { kind, at, looks, tall = LOW } = niche;
  const [wide, deep] = sizeOf(niche);
  const [towardsX, towardsZ] = inwards(looks);
  const sill = sillOf(kind);
  const [far, frame] = finishOf(kind);
  const [from, to]: [FlatPlace, FlatPlace] = [at, [at[0] + wide, at[1] + deep]];
  const [asideX, asideZ] = towardsX === 0 ? [0.5, 0] : [0, 0.5];
  grounds.fill(
    [from[0] - asideX, sill - 1, from[1] - asideZ],
    [to[0] + asideX, sill + tall + 1, to[1] + asideZ],
    frame,
  );
  grounds.fill([from[0], sill, from[1]], [to[0], sill + tall, to[1]], Material.air);
  // What closes the far end of it lies half a metre further out.
  const [backX, backZ] = [from[0] - towardsX * (towardsX > 0 ? 0.5 : 1), from[1] - towardsZ * (towardsZ > 0 ? 0.5 : 1)];
  const [spanX, spanZ] = towardsX === 0 ? [wide, 0.5] : [0.5, wide];
  for (let along = 0; along < wide; along += 0.5) {
    const [x, z] = towardsX === 0 ? [backX + along, backZ] : [backX, backZ + along];
    const isBar = kind !== BreachKind.window || (along * 2) % 2 === 0;
    grounds.fill([x, sill, z], [x + 0.5, sill + tall, z + 0.5], isBar ? Material.core : far);
  }
  if (kind === BreachKind.chimney) {
    grounds.fill([backX, sill, backZ], [backX + spanX, sill + 1, backZ + spanZ], Material.lamp);
  }
}

/** What is behind it, and what it is framed with. */
function finishOf(kind: BreachKind): readonly [far: Material, frame: Material] {
  switch (kind) {
    case BreachKind.window:
      return [Material.ice, Material.panelling];
    case BreachKind.chimney:
      return [Material.core, Material.sootyBrick];
    case BreachKind.lift:
      return [Material.core, Material.brass];
    case BreachKind.drawer:
      return [Material.core, Material.metal];
    case BreachKind.ground:
    case BreachKind.ceiling:
      return [Material.core, Material.rubble];
  }
}

/** A dark hole, and on the floor what came out of it. */
function breakCeiling(grounds: Grounds, [atEast, atSouth]: FlatPlace, height: number): void {
  for (const [byX, byZ] of around(atEast, atSouth, 2)) {
    if (scatter(byX * 2 + 7, byZ * 2) % 3 > 0) {
      grounds.fill([byX, height, byZ], [byX + 0.5, height + 1, byZ + 0.5], Material.air);
    }
    if (scatter(byX * 2, byZ * 2 + 3) % 3 === 0) {
      grounds.fill([byX, -1, byZ], [byX + 0.5, 0, byZ + 0.5], Material.rubble);
    }
  }
  grounds.fill([atEast, height, atSouth], [atEast + 1, height + 2, atSouth + 1], Material.air);
}

function breakFloor(grounds: Grounds, [atEast, atSouth]: FlatPlace, isSnow: boolean): void {
  for (const [byX, byZ] of around(atEast, atSouth, 1.5)) {
    const lot = scatter(byX * 2, byZ * 2) % 4;
    if (lot > 0) {
      grounds.fill([byX, -1, byZ], [byX + 0.5, 0, byZ + 0.5], isSnow || lot > 1 ? Material.soil : Material.rubble);
    }
  }
}

/** Every block of a square around the middle of a metre. */
function around(atEast: number, atSouth: number, reach: number): FlatPlace[] {
  const steps = Array.from({ length: reach * 4 }, (_, step) => step / 2 - reach + 0.5);
  return steps.flatMap((x) => steps.map((z): FlatPlace => [atEast + x, atSouth + z]));
}
