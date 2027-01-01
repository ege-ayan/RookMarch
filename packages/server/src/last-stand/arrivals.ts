import { type Bearing, wayTowards } from "@rookmarch/shared/last-stand/bearing";
import type { StandPosition } from "@rookmarch/shared/last-stand/positions";
import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Random } from "../bots/aim.ts";
import type { Horde, Prey } from "../night/horde.ts";
import type { HordeGrid } from "../night/horde-grid.ts";

/** How far from the position they get up, and how far to each side of the way that they come from, in radians. */
const FIELD = { from: 30, to: 60, aside: 0.5 } as const;
/** The way from there to the nearest person, in steps. Any longer would take them elsewhere first. */
const MOST_STEPS = 150;
/** Nobody gets up any nearer to a person, and in plain sight only from so far away, in metres. */
const CLEAR_METRES = 18;
const SEEN_METRES = 48;
/** Half of what somebody sees at once, in radians. */
const HALF_VIEW = 0.8;
/** So many places are looked at for each of them. */
const ATTEMPTS = 14;
/** The eyes of people, and the chest of one that gets up, in metres above the ground. */
const HEIGHT = { eyes: 1.6, chest: 1.1 } as const;

/** Where the dead get up around a position. No map has to name these places. */
export class Arrivals {
  readonly #world: VoxelWorld;
  readonly #grid: HordeGrid;
  readonly #horde: Horde;
  readonly #position: StandPosition;
  readonly #random: Random;

  constructor(world: VoxelWorld, grid: HordeGrid, horde: Horde, position: StandPosition, random: Random) {
    this.#world = world;
    this.#grid = grid;
    this.#horde = horde;
    this.#position = position;
    this.#random = random;
  }

  /** Somewhere on one of these sides where nobody sees it, or else as far away as possible. Null if nothing will do. */
  choose(bearings: readonly Bearing[], prey: readonly Prey[]): Position | null {
    let [furthest, most]: [Position | null, number] = [null, CLEAR_METRES];
    for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
      const place = this.#try(bearings);
      const metres = place === null ? 0 : Math.min(...prey.map(({ feet }) => metresBetween(feet, place)));
      if (place !== null && metres > CLEAR_METRES && !prey.some((one) => this.#sees(one, place))) {
        return place;
      }
      if (metres > most) {
        [furthest, most] = [place, metres];
      }
    }
    return furthest;
  }

  /** A place under the open sky from which a way leads to people, or null. */
  #try(bearings: readonly Bearing[]): Position | null {
    const bearing = bearings[Math.floor(this.#random() * bearings.length)];
    if (bearing === undefined) {
      return null;
    }
    const [towardsX, towardsZ] = wayTowards(bearing, (this.#random() * 2 - 1) * FIELD.aside);
    const metres = FIELD.from + this.#random() * (FIELD.to - FIELD.from);
    const [x, z] = [this.#position.at[0] + towardsX * metres, this.#position.at[1] + towardsZ * metres];
    const ground = this.#world.groundAt(Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)) * BLOCK_METRES;
    const node = this.#grid.nodeAt([x, ground, z]);
    const isOnGround = this.#grid.isFloor(node) && Math.abs(this.#grid.heightOf(node) - ground) <= BLOCK_METRES;
    const isFit = isOnGround && this.#grid.isOpen(node) && this.#horde.stepsFrom(node) <= MOST_STEPS;
    return isFit ? this.#grid.placeOf(node) : null;
  }

  #sees({ feet, yaw }: Prey, place: Position): boolean {
    const [x, z] = [place[0] - feet[0], place[2] - feet[2]];
    const isInView = Math.hypot(x, z) < SEEN_METRES && Math.abs(shortestTurn(yaw, Math.atan2(-x, -z))) < HALF_VIEW;
    return isInView && firstBlock(this.#world, above(feet, HEIGHT.eyes), above(place, HEIGHT.chest)) === null;
  }
}

function above([x, y, z]: Position, metres: number): Position {
  return [x, y + metres, z];
}

function metresBetween([x, y, z]: Position, to: Position): number {
  return Math.hypot(to[0] - x, to[1] - y, to[2] - z);
}
