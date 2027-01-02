import { BEARINGS, Bearing, wayTowards } from "@rookmarch/shared/last-stand/bearing";
import type { StandPosition } from "@rookmarch/shared/last-stand/positions";
import { shortestTurn } from "@rookmarch/shared/movement/angles";

import type { Random } from "../bots/aim.ts";
import { CLOSED, CUT_OFF, Flow, type Goal } from "../night/flow.ts";
import { type HordeGrid, LEVELS, NOWHERE } from "../night/horde-grid.ts";
import type { Ways } from "../night/ways.ts";
import type { Zombie } from "../night/zombie.ts";

/**
 * Ground that lies further aside than `free` from the side that a way belongs to costs more for each radian, up to
 * `most` steps. That counts from `from` to `to` metres around the position: any nearer, every way is as good.
 */
const ASTRAY = { free: 0.45, perRadian: 2.5, most: 4, from: 9, to: 60 } as const;
/** The ways of a side reach this far around the position, in metres. */
const GROUNDS_METRES = 72;
/** Nobody goes any further than this to get to people, in steps. */
const MOST_STEPS = 130;
/** Here and there the ground costs a step more, in squares of so many metres, so that no two ways share all streets. */
const ROUGH = { metres: 6, chance: 0.35 } as const;
/** So many nodes of the ways are worked out in a tick. */
const NODES_PER_TICK = 4000;
/** So many steps of a detour are nothing to somebody who would rather go that way. */
const SWAY = 1.1;
/** How far to the left or right of straight on they go at most, in radians, and where that ends, in metres. */
const LANE = { radians: 0.8, fades: 14 } as const;

/** A way to people for each side of the world, so that a horde closes in on a position instead of filing into it. */
export class Approaches implements Ways {
  readonly #grid: HordeGrid;
  readonly #random: Random;
  #position: StandPosition;
  readonly #shortest: Flow;
  /** What the ways of each side cost, which changes with the position. */
  readonly #tolls: readonly Uint8Array[];
  readonly #bySide: readonly Flow[];
  /** The shortest way comes up again after each of the others. */
  readonly #order: readonly Flow[];
  #turn = 0;

  constructor(grid: HordeGrid, position: StandPosition, random: Random) {
    this.#grid = grid;
    this.#random = random;
    this.#position = position;
    this.#shortest = new Flow(grid, null, MOST_STEPS);
    this.#tolls = BEARINGS.map(() => new Uint8Array(grid.nodeCount));
    this.#bySide = this.#tolls.map((tolls) => new Flow(grid, tolls));
    this.#order = this.#bySide.flatMap((flow) => [this.#shortest, flow]);
    this.lead(position);
  }

  /** From now on they close in on this position. */
  lead(position: StandPosition): void {
    this.#position = position;
    for (const [index, tolls] of this.#tolls.entries()) {
      setTolls(tolls, this.#grid, position, { bearing: BEARINGS[index] ?? Bearing.north, random: this.#random });
    }
    for (const flow of this.#bySide) {
      flow.forget();
    }
  }

  stepsFrom(node: number): number {
    return this.#shortest.distanceOf(node);
  }

  /** Of the nodes that are nearer, the one that lies best for the lane that it keeps to. */
  nextFrom(node: number, { side, lane }: Pick<Zombie, "side" | "lane">): number {
    const own = this.#bySide[side];
    // The way of a side may not have been worked out yet.
    const flow = own === undefined || own.distanceOf(node) === CUT_OFF ? this.#shortest : own;
    const here = flow.distanceOf(node);
    const [x, , z] = this.#grid.placeOf(node);
    const [aheadX, aheadZ] = this.#headingFrom(x, z, lane);
    let [best, least] = [NOWHERE, Number.POSITIVE_INFINITY];
    for (const { to, cost } of here === CUT_OFF ? [] : this.#grid.waysFrom(node)) {
      const distance = flow.distanceOf(to);
      const [toX, , toZ] = this.#grid.placeOf(to);
      const price = distance + cost - SWAY * ((toX - x) * aheadX + (toZ - z) * aheadZ);
      if (distance < here && price < least) {
        [best, least] = [to, price];
      }
    }
    return best;
  }

  /** Towards the position, but for the lane. One metre long. */
  #headingFrom(x: number, z: number, lane: number): readonly [x: number, z: number] {
    const [wayX, wayZ] = [this.#position.at[0] - x, this.#position.at[1] - z];
    const turn = Math.atan2(wayX, wayZ) + lane * LANE.radians * Math.min(1, Math.hypot(wayX, wayZ) / LANE.fades);
    return [Math.sin(turn), Math.cos(turn)];
  }

  /** The shortest way alone. The others are worked out in the ticks after that. */
  scout(goals: readonly Goal[]): void {
    if (this.#shortest.begin(goals)) {
      this.#shortest.advance(Number.POSITIVE_INFINITY);
    }
  }

  step(goalsNow: () => readonly Goal[]): void {
    const flow = this.#order[this.#turn % this.#order.length];
    if (flow?.isIdle === true) {
      flow.begin(goalsNow());
    }
    // Without anybody to go to, the last ways stay as they were.
    if (flow?.isIdle === true || flow?.advance(NODES_PER_TICK) === true) {
      this.#turn += 1;
    }
  }
}

/** What each node costs besides its steps for those who come from one side. */
function setTolls(
  tolls: Uint8Array,
  grid: HordeGrid,
  { at }: StandPosition,
  { bearing, random }: { bearing: Bearing; random: Random },
): void {
  const { width, depth } = grid.area;
  const columns = Math.ceil(width / ROUGH.metres);
  const rough = Array.from({ length: columns * Math.ceil(depth / ROUGH.metres) }, () => {
    return random() < ROUGH.chance ? 1 : 0;
  });
  const [sideX, sideZ] = wayTowards(bearing);
  tolls.fill(CLOSED);
  for (let cell = 0; cell < width * depth; cell += 1) {
    const [column, row] = [cell % width, Math.floor(cell / width)];
    const [x, z] = [grid.area.x + column + 0.5 - at[0], grid.area.z + row + 0.5 - at[1]];
    const metres = Math.hypot(x, z);
    if (metres > GROUNDS_METRES) {
      continue;
    }
    const aside = Math.abs(shortestTurn(Math.atan2(sideX, sideZ), Math.atan2(x, z))) - ASTRAY.free;
    const isCounted = metres > ASTRAY.from && metres < ASTRAY.to && aside > 0;
    const astray = isCounted ? Math.min(ASTRAY.most, Math.round(aside * ASTRAY.perRadian)) : 0;
    const square = Math.floor(column / ROUGH.metres) + Math.floor(row / ROUGH.metres) * columns;
    tolls.fill(astray + (rough[square] ?? 0), cell * LEVELS, (cell + 1) * LEVELS);
  }
}
