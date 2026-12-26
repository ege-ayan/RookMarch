import { type SpawnArea, villageSpawns } from "@rookmarch/shared/maps/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Team } from "@rookmarch/shared/team";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** Two soldiers closer than this would stand in each other. */
const OCCUPIED_METRES = 0.8;

export type Spawn = { feet: Position; yaw: number };

/** Knows where each team may start. */
export class Spawns {
  readonly #areas: Readonly<Record<Team, SpawnArea>>;

  constructor(world: VoxelWorld) {
    this.#areas = {
      [Team.allies]: villageSpawns(world, Team.allies),
      [Team.axis]: villageSpawns(world, Team.axis),
    };
  }

  /** The free place of a team that is furthest from every enemy. */
  safest(team: Team, friends: readonly Position[], enemies: readonly Position[]): Spawn {
    const { places, yaw } = this.#areas[team];
    const free = places.filter((place) => distanceToNearest(place, friends) >= OCCUPIED_METRES);
    const safety = (place: Position): number => distanceToNearest(place, enemies);
    const [first = [0, 0, 0], ...rest] = free.length > 0 ? free : places;
    const feet = rest.reduce<Position>((best, place) => (safety(place) > safety(best) ? place : best), first);
    return { feet, yaw };
  }
}

function distanceToNearest(place: Position, others: readonly Position[]): number {
  return Math.min(...others.map((other) => Math.hypot(place[0] - other[0], place[1] - other[1], place[2] - other[2])));
}
