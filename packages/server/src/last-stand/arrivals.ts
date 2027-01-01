import { BEARINGS, Bearing, wayTowards } from "@rookmarch/shared/last-stand/bearing";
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
const FIELD = { from: 20, to: 55, aside: 0.6 } as const;
/** How far from the first of a squad the others get up. */
const SQUAD_METRES = 6;
/** Where supplies come down. */
const DROP = { from: 24, to: 36 } as const;
/** The way from there to the nearest person, in steps. Any longer would take them elsewhere first. */
const MOST_STEPS = 150;
/** Nobody gets up any nearer to a person, and in plain sight only from so far away, in metres. */
const CLEAR_METRES = 15;
const SEEN_METRES = 48;
/** Half of what somebody sees at once, in radians. */
const HALF_VIEW = 0.8;
/** So many places are looked at for each of them. */
const ATTEMPTS = 14;
/** The eyes of people, and the chest of one that gets up, in metres above the ground. */
const HEIGHT = { eyes: 1.6, chest: 1.1 } as const;

/** Where the dead get up around a position: in streets, in gardens and inside of houses. No map has to name these. */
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
    return this.#best(prey, () => {
      const bearing = bearings[Math.floor(this.#random() * bearings.length)];
      return bearing === undefined ? null : this.#towards(bearing, FIELD);
    });
  }

  /** The same near to another one of the dead. */
  beside([x, , z]: Position, prey: readonly Prey[]): Position | null {
    return this.#best(prey, () => {
      const [turn, metres] = [this.#random() * Math.PI * 2, 1 + this.#random() * (SQUAD_METRES - 1)];
      return this.#groundAt(x + Math.sin(turn) * metres, z + Math.cos(turn) * metres);
    });
  }

  /** Where supplies could come down that people can get to, under the open sky. */
  dropPlace(): Position | null {
    for (let attempt = 0; attempt < ATTEMPTS * 3; attempt += 1) {
      const bearing = BEARINGS[Math.floor(this.#random() * BEARINGS.length)] ?? Bearing.north;
      const place = this.#towards(bearing, { ...DROP, aside: FIELD.aside });
      if (place !== null && this.#grid.isOpen(this.#grid.nodeAt(place))) {
        return place;
      }
    }
    return null;
  }

  /** The side of the position that a place lies on. */
  sideOf([x, , z]: Position): Bearing {
    const turn = Math.atan2(x - this.#position.at[0], this.#position.at[1] - z) / (Math.PI * 2);
    return BEARINGS[(Math.round(turn * BEARINGS.length) + BEARINGS.length) % BEARINGS.length] ?? Bearing.north;
  }

  #best(prey: readonly Prey[], propose: () => Position | null): Position | null {
    let [furthest, most]: [Position | null, number] = [null, CLEAR_METRES];
    for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
      const place = propose();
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

  #towards(bearing: Bearing, { from, to, aside }: Readonly<Record<keyof typeof FIELD, number>>): Position | null {
    const [towardsX, towardsZ] = wayTowards(bearing, (this.#random() * 2 - 1) * aside);
    const metres = from + this.#random() * (to - from);
    return this.#groundAt(this.#position.at[0] + towardsX * metres, this.#position.at[1] + towardsZ * metres);
  }

  /** A place on the ground from which a way leads to people, or null. */
  #groundAt(x: number, z: number): Position | null {
    const ground = this.#world.groundAt(Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)) * BLOCK_METRES;
    const node = this.#grid.nodeAt([x, ground, z]);
    const isOnGround = this.#grid.isFloor(node) && Math.abs(this.#grid.heightOf(node) - ground) <= BLOCK_METRES;
    return isOnGround && this.#horde.stepsFrom(node) <= MOST_STEPS ? this.#grid.placeOf(node) : null;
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
