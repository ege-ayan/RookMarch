import type { Beacon } from "@rookmarch/shared/beacons";
import { chestOf } from "@rookmarch/shared/combat/hit-boxes";
import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import type { Clarity } from "@rookmarch/shared/maps/hour";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { VehiclePoses } from "@rookmarch/shared/protocol/poses";
import type { Team } from "@rookmarch/shared/team";
import type { PlaneState } from "@rookmarch/shared/vehicles/plane";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { DriveGrid } from "./drive-grid.ts";
import type { Routes } from "./routes.ts";
import type { WalkGrid } from "./walk-grid.ts";

/** Someone alive who can be seen: on foot, or looking out of a vehicle. */
export type Person = {
  id: number;
  team: Team;
  feet: Position;
  velocity: Position;
  isCrouched: boolean;
  isProne: boolean;
  isSwimming: boolean;
  isLit: boolean;
};

/** A zone or stronghold, which goal of the ways leads there, and which team holds it, null for none. */
export type Objective = { goal: number; place: FlatPlace; holder: Team | null };

/** Everything that bots know of a battle at one tick. */
export type Scene = {
  tick: number;
  world: VoxelWorld;
  grid: WalkGrid;
  routes: Routes;
  /** The first goals of `routes`, in metres. */
  hotspots: readonly FlatPlace[];
  /** Where both teams are drawn to for a while, so that they meet on a large map. Null on one without zones. */
  front: FlatPlace | null;
  /** What the match is about, if it is about zones. */
  zones: readonly Objective[];
  /** What people have pointed out to a team. */
  beaconsOf: (team: Team) => readonly Beacon[];
  /** The places on the outskirts that help a team. */
  strongholds: readonly Objective[];
  /** Which of the hotspots have a box of ammunition. */
  supplies: readonly number[];
  /** The ways that tanks can take, and which goals of these are worth it. */
  drives: { ground: DriveGrid; routes: Routes; goals: readonly number[] };
  people: readonly Person[];
  vehicles: VehiclePoses;
  /** What only their pilots know of the aircraft that bots fly, by the numbers of these. */
  flights: ReadonlyMap<number, PlaneState>;
  /** Whether smoke hides two places from each other. */
  isSmokeBetween: (from: Position, to: Position) => boolean;
  /** Whether shots hurt friends, so that nobody fires past them. */
  hasFriendlyFire: boolean;
  clarity: Clarity;
  /** Who has a torch or lamps lit. */
  lit: ReadonlySet<number>;
};

/** By how much the distance changes from which something is noticed. */
export function clarityOf({ clarity }: Pick<Scene, "clarity">, isLit: boolean): number {
  return isLit ? clarity.lit : clarity.dark;
}

/** Whether whoever drives or flies something has its lamps lit. */
export function hasLampsLit({ lit }: Pick<Scene, "lit">, driverId: number | null): boolean {
  return driverId !== null && lit.has(driverId);
}

/** Whether neither smoke nor a block lies between two places. Leaves hide what is behind them. */
export function isInSight(
  { world, isSmokeBetween }: Pick<Scene, "world" | "isSmokeBetween">,
  from: Position,
  to: Position,
): boolean {
  return !isSmokeBetween(from, to) && firstBlock(world, from, to) === null;
}

/** Shots pass a friend at least this far away, in metres. */
const FRIEND_METRES = 0.7;

/** Whether someone of a shooter's own team stands on or near the line to a target. */
export function isFriendInTheWay(
  { people }: Pick<Scene, "people">,
  shooter: { id: number; team: Team },
  from: Position,
  to: Position,
): boolean {
  const way = [to[0] - from[0], to[1] - from[1], to[2] - from[2]] as const;
  const length = Math.hypot(...way);
  return people.some((person) => {
    if (person.team !== shooter.team || person.id === shooter.id) {
      return false;
    }
    const chest = chestOf(person);
    const away = [chest[0] - from[0], chest[1] - from[1], chest[2] - from[2]] as const;
    const along = (away[0] * way[0] + away[1] * way[1] + away[2] * way[2]) / length;
    return along > 0 && along < length && Math.sqrt(Math.max(0, Math.hypot(...away) ** 2 - along ** 2)) < FRIEND_METRES;
  });
}

export function metresBetween(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}

export function flatMetres([x, z]: FlatPlace, [otherX, otherZ]: FlatPlace): number {
  return Math.hypot(x - otherX, z - otherZ);
}
