import type { FlatPlace } from "@rookmarch/shared/maps/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import { CROUCHED, STANDING } from "@rookmarch/shared/movement/player";
import type { VehiclePoses } from "@rookmarch/shared/protocol/poses";
import type { Team } from "@rookmarch/shared/team";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Routes } from "./routes.ts";
import type { WalkGrid } from "./walk-grid.ts";

/** Someone alive who can be seen: on foot, or looking out of a vehicle. */
export type Person = { id: number; team: Team; feet: Position; velocity: Position; isCrouched: boolean };

/** Everything that bots know of a battle at one tick. */
export type Scene = {
  tick: number;
  world: VoxelWorld;
  grid: WalkGrid;
  routes: Routes;
  /** The first goals of `routes`, in metres. */
  hotspots: readonly FlatPlace[];
  people: readonly Person[];
  vehicles: VehiclePoses;
  /** Whether smoke hides two places from each other. */
  isSmokeBetween: (from: Position, to: Position) => boolean;
};

/** Where to shoot at someone. */
export function chestOf({ feet: [x, y, z], isCrouched }: Pick<Person, "feet" | "isCrouched">): Position {
  return [x, y + (isCrouched ? CROUCHED : STANDING).height * 0.6, z];
}

/** Whether neither smoke nor a block lies between two places. Leaves hide what is behind them. */
export function isInSight(
  { world, isSmokeBetween }: Pick<Scene, "world" | "isSmokeBetween">,
  from: Position,
  to: Position,
): boolean {
  return !isSmokeBetween(from, to) && firstBlock(world, from, to) === null;
}

export function metresBetween(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
