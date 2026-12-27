import { type SpawnSite, type Stage, spawnSites, teamsOf } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { STANDING } from "@rookmarch/shared/movement/player";
import type { Team } from "@rookmarch/shared/team";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** Two soldiers closer than this would stand in each other. */
const OCCUPIED_METRES = 0.8;
/** Nobody starts this near to an enemy, or in sight of one who is not this far away. */
const DANGER_METRES = 45;
const SIGHT_METRES = 110;
/** Each friend within `CROWD_METRES` makes a place as unattractive as so many more metres to walk. */
const CROWD_METRES = 15;
const METRES_PER_FRIEND = 12;

export type Spawn = SpawnSite;

/** Knows where each team may start. */
export class Spawns {
  readonly #world: VoxelWorld;
  readonly #sites: ReadonlyMap<Team, readonly Spawn[]>;

  constructor(stage: Stage) {
    this.#world = stage.world;
    this.#sites = new Map(teamsOf(stage.map).map((team) => [team, spawnSites(stage, team)]));
  }

  /**
   * The place of a team that is nearest to the battle but where no enemy could shoot at once. The one
   * furthest from every enemy if there is none.
   */
  next(team: Team, friends: readonly Position[], enemies: readonly Position[]): Spawn {
    const sites = this.#sites.get(team) ?? [];
    const free = sites.filter(({ feet }) => distanceToNearest(feet, friends) >= OCCUPIED_METRES);
    const safe = free.filter(({ feet }) => !this.#isInDanger(feet, enemies));
    const best =
      safe.length > 0
        ? leastBy(safe, ({ feet }) => wayToBattle(feet, enemies) + crowdAt(feet, friends) * METRES_PER_FRIEND)
        : leastBy(free.length > 0 ? free : sites, ({ feet }) => -distanceToNearest(feet, enemies));
    if (best === null) {
      throw new RangeError(`Team ${team} has nowhere to start on this map.`);
    }
    return best;
  }

  #isInDanger(feet: Position, enemies: readonly Position[]): boolean {
    return enemies.some((enemy) => {
      const metres = distance(feet, enemy);
      return (
        metres < DANGER_METRES ||
        (metres < SIGHT_METRES && firstBlock(this.#world, eyesOver(feet), eyesOver(enemy)) === null)
      );
    });
  }
}

/** All places are as good as each other while there is no enemy. */
function wayToBattle(place: Position, enemies: readonly Position[]): number {
  return enemies.length === 0 ? 0 : distanceToNearest(place, enemies);
}

function crowdAt(place: Position, friends: readonly Position[]): number {
  return friends.filter((friend) => distance(place, friend) < CROWD_METRES).length;
}

function eyesOver([x, y, z]: Position): Position {
  return [x, y + STANDING.eyes, z];
}

function leastBy<Item>(items: readonly Item[], costOf: (item: Item) => number): Item | null {
  let [best, least]: [Item | null, number] = [null, Number.POSITIVE_INFINITY];
  for (const item of items) {
    const cost = costOf(item);
    if (best === null || cost < least) {
      [best, least] = [item, cost];
    }
  }
  return best;
}

function distanceToNearest(place: Position, others: readonly Position[]): number {
  return Math.min(...others.map((other) => distance(place, other)));
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
