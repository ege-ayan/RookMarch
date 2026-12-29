import { gunzipSync } from "node:zlib";

import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Ground } from "./ground.ts";
import { Search } from "./search.ts";
import { cellOf } from "./walk-grid.ts";
import { Ways } from "./ways.ts";

/**
 * Cells looked at in one tick. 40 000 take about a millisecond, and several times as long at Cloudflare. Whoever has no
 * way at all yet is waiting for it, and wanders off at the start of a match if that takes much longer.
 */
const CELLS_PER_TICK = { again: 10_000, first: 60_000 } as const;
/** After a blast the ways to a goal are found again, but not more often than this. */
const REFRESH_TICKS = TICKS_PER_SECOND * 2;
/** Saved ways to one goal are opened every so many ticks, as that takes about two milliseconds. */
const OPEN_TICKS = 3;
/** How far ahead a walker looks for the furthest cell that they can go straight to. */
const LOOKAHEAD = 7;

/** A way that nobody has asked for in so long is forgotten, as each takes up most of a megabyte. */
const FORGET_TICKS = TICKS_PER_SECOND * 45;

type Field = { ways: Ways; foundAt: number; askedAt: number; isStale: boolean };

/** Where to go next. */
export type Leg = { place: Position; needsJump: boolean };

/**
 * The ways to a few goals. Each is found once for the whole map, so that any number of bots can follow
 * it at no cost.
 */
export class Routes {
  readonly #grid: Ground;
  readonly #goals: readonly number[];
  readonly #saved: readonly Uint8Array[];
  readonly #fields = new Map<number, Field>();
  readonly #wanted = new Set<number>();
  #tick = 0;
  /** Whether the ground has changed since the search began. */
  #isSpoilt = false;
  /** Whether it has changed since the ways were saved. */
  #isAsSaved = true;
  #search: { goal: number; search: Search } | null = null;
  #openedAt = Number.NEGATIVE_INFINITY;

  /** `saved` are the ways to these goals over untouched ground, compressed, or nothing where nobody has saved them. */
  constructor(grid: Ground, goals: readonly FlatPlace[], saved: readonly Uint8Array[] = []) {
    this.#grid = grid;
    this.#saved = saved;
    this.#goals = goals.map(([x, z]) => cellOf([x, 0, z]));
  }

  /** The ground has changed. */
  spoil(): void {
    this.#isSpoilt = true;
    this.#isAsSaved = false;
    for (const field of this.#fields.values()) {
      field.isStale = true;
    }
  }

  /** Finds the ways to the goals that were asked for, a part of one of them in each tick. */
  step(tick: number): void {
    this.#tick = tick;
    if (this.#awaitsSaved(tick)) {
      return;
    }
    this.#search ??= this.#nextSearch(tick);
    if (this.#search === null) {
      return;
    }
    const isAwaited = !this.#fields.has(this.#search.goal) || this.#unknown().length > 0;
    if (this.#search.search.advance(isAwaited ? CELLS_PER_TICK.first : CELLS_PER_TICK.again)) {
      const { goal, search } = this.#search;
      this.#fields.set(goal, {
        ways: Ways.from(search.distances),
        foundAt: tick,
        askedAt: tick,
        isStale: this.#isSpoilt,
      });
      this.#search = null;
    }
  }

  /** Steps from a place to a goal, null while they are not known or when there is no way. */
  distance(from: Position, goal: number): number | null {
    return this.#waysTo(goal)?.distance(this.#startOf(from, goal)) ?? null;
  }

  /** The next leg of the way to a goal, null when there is none. */
  next(from: Position, goal: number): Leg | null {
    const ways = this.#waysTo(goal);
    if (ways === null) {
      return null;
    }
    const start = this.#startOf(from, goal);
    let cell = start;
    let leg: Leg | null = start === cellOf(from) ? null : { place: this.#grid.placeOf(start), needsJump: false };
    for (let ahead = 0; ahead < LOOKAHEAD; ahead += 1) {
      const next = ways.nearest(this.#grid.waysFrom(cell));
      if (next === null || ways.gain(cell, next) <= 0) {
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

  /** Null while they are not known. */
  #waysTo(goal: number): Ways | null {
    this.#wanted.add(goal);
    const field = this.#fields.get(goal);
    if (field === undefined) {
      return null;
    }
    field.askedAt = this.#tick;
    return field.ways;
  }

  /** Opens saved ways to a goal that somebody waits for, when it is time to. False when there are none to be opened. */
  #awaitsSaved(tick: number): boolean {
    const goal = this.#unknown().find((one) => this.#saved[one] !== undefined);
    const zipped = goal === undefined ? undefined : this.#saved[goal];
    if (goal === undefined || zipped === undefined) {
      return false;
    }
    if (tick - this.#openedAt >= OPEN_TICKS) {
      this.#openedAt = tick;
      const ways = Ways.load(gunzipSync(zipped));
      this.#fields.set(goal, { ways, foundAt: tick, askedAt: tick, isStale: !this.#isAsSaved });
    }
    return true;
  }

  /** The goals that somebody waits for, as no way to them is known at all. */
  #unknown(): readonly number[] {
    return Array.from(this.#wanted).filter((goal) => !this.#fields.has(goal));
  }

  #nextSearch(tick: number): { goal: number; search: Search } | null {
    for (const [goal, { askedAt }] of this.#fields) {
      if (tick - askedAt > FORGET_TICKS) {
        this.#fields.delete(goal);
      }
    }
    for (const goal of [...this.#unknown(), ...this.#wanted]) {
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
  #startOf(from: Position, goal: number): number {
    const cell = cellOf(from);
    const ways = this.#fields.get(goal)?.ways;
    if (ways === undefined || ways.leadsFrom(cell)) {
      return cell;
    }
    const around = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((z) => cellOf([from[0] + x, 0, from[2] + z])));
    return ways.nearest(around) ?? cell;
  }
}
