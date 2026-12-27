import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Ground } from "./ground.ts";
import { Search, UNREACHABLE } from "./search.ts";
import { cellOf } from "./walk-grid.ts";

/** Cells looked at in one tick, which takes less than a millisecond. */
const CELLS_PER_TICK = 10_000;
/** After a blast the ways to a goal are found again, but not more often than this. */
const REFRESH_TICKS = TICKS_PER_SECOND * 2;
/** How far ahead a walker looks for the furthest cell that they can go straight to. */
const LOOKAHEAD = 7;

/** For every cell, how far it is from one goal. */
type Field = { distances: Uint16Array; foundAt: number; isStale: boolean };

/** Where to go next. */
export type Leg = { place: Position; needsJump: boolean };

/**
 * The ways to a few goals. Each is found once for the whole map, so that any number of bots can follow
 * it at no cost.
 */
export class Routes {
  readonly #grid: Ground;
  readonly #goals: readonly number[];
  readonly #fields = new Map<number, Field>();
  readonly #wanted = new Set<number>();
  /** Whether the ground has changed since the search began. */
  #isSpoilt = false;
  #search: { goal: number; search: Search } | null = null;

  constructor(grid: Ground, goals: readonly FlatPlace[]) {
    this.#grid = grid;
    this.#goals = goals.map(([x, z]) => cellOf([x, 0, z]));
  }

  /** The ground has changed. */
  spoil(): void {
    this.#isSpoilt = true;
    for (const field of this.#fields.values()) {
      field.isStale = true;
    }
  }

  /** Finds the ways to the goals that were asked for, a part of one of them in each tick. */
  step(tick: number): void {
    this.#search ??= this.#nextSearch(tick);
    if (this.#search?.search.advance(CELLS_PER_TICK) === true) {
      const { goal, search } = this.#search;
      this.#fields.set(goal, { distances: search.distances, foundAt: tick, isStale: this.#isSpoilt });
      this.#search = null;
    }
  }

  /** Steps from a place to a goal, null while they are not known or when there is no way. */
  distance(from: Position, goal: number): number | null {
    this.#wanted.add(goal);
    const distances = this.#fields.get(goal)?.distances;
    if (distances === undefined) {
      return null;
    }
    const steps = distances[this.#startOf(from, distances)] ?? UNREACHABLE;
    return steps === UNREACHABLE ? null : steps;
  }

  /** The next leg of the way to a goal, null when there is none. */
  next(from: Position, goal: number): Leg | null {
    this.#wanted.add(goal);
    const distances = this.#fields.get(goal)?.distances;
    if (distances === undefined) {
      return null;
    }
    const start = this.#startOf(from, distances);
    let cell = start;
    let leg: Leg | null = start === cellOf(from) ? null : { place: this.#grid.placeOf(start), needsJump: false };
    for (let ahead = 0; ahead < LOOKAHEAD; ahead += 1) {
      const next = this.#nearest(this.#grid.waysFrom(cell), distances);
      if (next === null || (distances[next] ?? UNREACHABLE) >= (distances[cell] ?? UNREACHABLE)) {
        break;
      }
      const place = this.#grid.placeOf(next);
      if (leg !== null && !this.#grid.isStraight(from, place)) {
        break;
      }
      leg = { place, needsJump: this.#grid.needsJump(cell, next) };
      if (leg.needsJump) {
        break;
      }
      cell = next;
    }
    return leg;
  }

  #nextSearch(tick: number): { goal: number; search: Search } | null {
    for (const goal of this.#wanted) {
      this.#wanted.delete(goal);
      const field = this.#fields.get(goal);
      const start = this.#goals[goal];
      if (start !== undefined && (field === undefined || (field.isStale && tick - field.foundAt >= REFRESH_TICKS))) {
        this.#isSpoilt = false;
        return { goal, search: new Search(this.#grid, start) };
      }
    }
    return null;
  }

  /** The cell of a place. Whoever stands on an edge that is no way belongs to the best cell beside it. */
  #startOf(from: Position, distances: Uint16Array): number {
    const cell = cellOf(from);
    if ((distances[cell] ?? UNREACHABLE) !== UNREACHABLE) {
      return cell;
    }
    const around = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((z) => cellOf([from[0] + x, 0, from[2] + z])));
    return this.#nearest(around, distances) ?? cell;
  }

  #nearest(cells: readonly number[], distances: Uint16Array): number | null {
    let best: number | null = null;
    let least = UNREACHABLE;
    for (const cell of cells) {
      const distance = distances[cell] ?? UNREACHABLE;
      if (distance < least) {
        [best, least] = [cell, distance];
      }
    }
    return best;
  }
}
