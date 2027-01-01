import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import { type SpawnSite, type Stage, spawnSites, teamsOf } from "@rookmarch/shared/maps/stage";
import { lookAlong } from "@rookmarch/shared/movement/angles";
import { isFree, type Position } from "@rookmarch/shared/movement/collision";
import { PLAYER_HALF_WIDTH, STANDING } from "@rookmarch/shared/movement/player";
import type { Front } from "@rookmarch/shared/spawn-points";
import type { Team } from "@rookmarch/shared/team";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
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

/** Whoever comes in at a flag does so on a ring around it, in metres, under the open sky. */
const RINGS = [13, 17, 21, 25] as const;
const PLACES_PER_RING = 16;
/** So far above or below the ground around it counts as the ground, in blocks. A roof does not. */
const LEVEL_BLOCKS = 3;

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

  /**
   * A place beside a flag, looking towards it: out of danger if there is one, and else as far from every enemy as
   * possible. Null where nobody could stand.
   */
  beside(middle: FlatPlace, friends: readonly Position[], enemies: readonly Position[]): Spawn | null {
    const free = this.placesAround(middle).filter((place) => distanceToNearest(place, friends) >= OCCUPIED_METRES);
    const safe = free.filter((place) => !this.#isInDanger(place, enemies));
    const feet =
      safe.length > 0
        ? leastBy(safe, (place) => crowdAt(place, friends))
        : leastBy(free, (place) => -distanceToNearest(place, enemies));
    return feet === null ? null : facing(feet, middle);
  }

  /** A place at the front, looking towards the zone before it. Null while no place there is out of danger. */
  atFront({ at, zone }: Front, friends: readonly Position[], enemies: readonly Position[]): Spawn | null {
    const safe = this.placesAround(at).filter(
      (place) => distanceToNearest(place, friends) >= OCCUPIED_METRES && !this.#isInDanger(place, enemies),
    );
    const feet = leastBy(safe, (place) => crowdAt(place, friends));
    return feet === null ? null : facing(feet, zone);
  }

  /** Everywhere around a flag that somebody could come in, on the ground as it is now. */
  placesAround([x, z]: FlatPlace): Position[] {
    return RINGS.flatMap((metres) =>
      Array.from({ length: PLACES_PER_RING }, (_, index): FlatPlace => {
        const turn = (index / PLACES_PER_RING) * Math.PI * 2;
        return [x + Math.sin(turn) * metres, z + Math.cos(turn) * metres];
      }),
    )
      .map((place) => this.#underTheSky(place))
      .filter((place) => place !== null);
  }

  /** Where somebody stands there on the ground. Null on a roof, in a hole and where there is no room. */
  #underTheSky([x, z]: FlatPlace): Position | null {
    const [column, row] = [Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)];
    const height = this.#world.topAt(column, row);
    if (Math.abs(height - this.#world.groundAt(column, row)) > LEVEL_BLOCKS) {
      return null;
    }
    const feet: Position = [x, height * BLOCK_METRES, z];
    const hasRoom = isFree(this.#world, { feet, halfWidth: PLAYER_HALF_WIDTH, height: STANDING.height });
    return hasRoom ? feet : null;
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

function facing(feet: Position, [x, z]: FlatPlace): Spawn {
  return { feet, yaw: lookAlong([x - feet[0], 0, z - feet[2]]).yaw };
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
