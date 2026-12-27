import { SMOKE } from "@rookmarch/shared/combat/smoke";
import { firstObstacle } from "@rookmarch/shared/maps/landscape";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** Somebody who keeps their eyes open. */
export type Watcher = { eyes: Position; yaw: number; pitch: number };

/** An enemy who may be seen. `key` tells one from all others, and `reach` is from how far they stand out. */
export type Quarry = { key: string; middle: Position; reach: number };

/** `at` is when somebody last had them in sight, in milliseconds, and `middle` where that was. */
type Sighting = { at: number; middle: Position };

/** What a frame of the game asks of the lookout. */
export type Watch = {
  now: number;
  watchers: readonly Watcher[];
  quarries: readonly Quarry[];
  /** The middles of all clouds of smoke. */
  smoke: readonly Position[];
};

/** How many people look around in one frame. Everybody has their turn several times a second. */
const WATCHERS_PER_FRAME = 2;
/** How far to each side of where they look people notice somebody, as a cosine. */
const NOTICED = Math.cos(0.87);
/** As long as somebody has just been seen, it is known where they go. */
const FOLLOWED_MS = 700;
/** So long after that the place where they were last seen stays known. */
const REMEMBERED_MS = 2600;

/** Keeps track of which enemies a team has in sight. */
export class Lookout {
  readonly #world: VoxelWorld;
  readonly #sightings = new Map<string, Sighting>();
  #turn = 0;

  constructor(world: VoxelWorld) {
    this.#world = world;
  }

  /** Lets the next few people look around. */
  watch({ now, watchers, quarries, smoke }: Watch): void {
    for (let count = 0; count < Math.min(WATCHERS_PER_FRAME, watchers.length); count += 1) {
      this.#turn = (this.#turn + 1) % watchers.length;
      const watcher = watchers[this.#turn];
      for (const quarry of quarries) {
        if (watcher !== undefined && this.#sees(watcher, quarry, smoke)) {
          this.#sightings.set(quarry.key, { at: now, middle: quarry.middle });
        }
      }
    }
    for (const { key, middle } of quarries) {
      const sighting = this.#sightings.get(key);
      if (sighting !== undefined && now - sighting.at < FOLLOWED_MS) {
        this.#sightings.set(key, { at: sighting.at, middle });
      }
    }
  }

  /** Where an enemy was last seen and how fresh that is, from 1 to 0. Null when nobody knows. */
  whereabouts(key: string, now: number): { middle: Position; freshness: number } | null {
    const sighting = this.#sightings.get(key);
    if (sighting === undefined) {
      return null;
    }
    const age = Math.max(0, now - sighting.at - FOLLOWED_MS);
    if (age >= REMEMBERED_MS) {
      this.#sightings.delete(key);
      return null;
    }
    return { middle: sighting.middle, freshness: 1 - age / REMEMBERED_MS };
  }

  forget(): void {
    this.#sightings.clear();
  }

  #sees({ eyes, yaw, pitch }: Watcher, { middle, reach }: Quarry, smoke: readonly Position[]): boolean {
    const way: Position = [middle[0] - eyes[0], middle[1] - eyes[1], middle[2] - eyes[2]];
    const metres = Math.hypot(...way);
    if (metres > reach) {
      return false;
    }
    const [x, y, z] = directionOf(yaw, pitch);
    const isNoticed = way[0] * x + way[1] * y + way[2] * z >= metres * NOTICED;
    return (
      isNoticed &&
      !smoke.some((cloud) => distanceToLine(cloud, eyes, way) < SMOKE.metres) &&
      firstObstacle(this.#world, eyes, middle) === null
    );
  }
}

/** How close the line from a place, as long as `way`, comes to another one. */
function distanceToLine(place: Position, from: Position, way: Position): number {
  const [x, y, z] = [place[0] - from[0], place[1] - from[1], place[2] - from[2]];
  const length = way[0] ** 2 + way[1] ** 2 + way[2] ** 2;
  const share = length === 0 ? 0 : Math.min(1, Math.max(0, (x * way[0] + y * way[1] + z * way[2]) / length));
  return Math.hypot(x - way[0] * share, y - way[1] * share, z - way[2] * share);
}
