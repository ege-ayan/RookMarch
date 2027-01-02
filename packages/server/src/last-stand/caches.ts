import { Find } from "@rookmarch/shared/last-stand/finds";
import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";

import type { Fighter } from "../match/fighter.ts";
import type { Arrivals } from "./arrivals.ts";
import type { Rucksacks } from "./rucksacks.ts";

/** Whoever comes this near picks one up, in metres. */
const REACH_METRES = 1.8;
/** They lie at least so far from each other. */
const APART_METRES = 7;
/** What one holds: always, for each person, and for somebody who can pry it open. */
const PARTS = { least: 1.6, perPerson: 0.3, byCrowbar: 1 } as const;

/** The boxes of parts that lie about, in houses more often than not. */
export class Caches {
  readonly #arrivals: Arrivals;
  readonly #rucksacks: Rucksacks;
  /** The very same list until one is found or put there. */
  #places: readonly Position[] = [];

  constructor(arrivals: Arrivals, rucksacks: Rucksacks) {
    this.#arrivals = arrivals;
    this.#rucksacks = rucksacks;
  }

  get places(): readonly Position[] {
    return this.#places;
  }

  /** Forgets those that nobody has found. */
  clear(): void {
    this.#places = [];
  }

  /** Puts one at each of these places, or somewhere near to it. */
  scatter(around: readonly FlatPlace[], metres: { from: number; to: number }): void {
    for (const middle of around) {
      const place = this.#arrivals.hiding(middle, metres, this.#places, APART_METRES);
      if (place !== null) {
        this.#places = [...this.#places, place];
      }
    }
  }

  /** Lets a tick pass. Returns how many parts people have just found. */
  step(fighters: readonly Fighter[]): number {
    const each = Math.round(PARTS.least + PARTS.perPerson * fighters.length);
    let parts = 0;
    const left = this.#places.filter((place) => {
      const finders = fighters.filter((fighter) => isThere(fighter, place));
      const isPriedOpen = finders.some(({ id }) => this.#rucksacks.has(id, Find.crowbar));
      parts += finders.length === 0 ? 0 : each + (isPriedOpen ? PARTS.byCrowbar : 0);
      return finders.length === 0;
    });
    this.#places = parts === 0 ? this.#places : left;
    return parts;
  }
}

function isThere({ isAlive, isDown, soldier }: Fighter, [x, y, z]: Position): boolean {
  const { feet } = soldier.body;
  return isAlive && !isDown && Math.hypot(feet[0] - x, feet[1] - y, feet[2] - z) < REACH_METRES;
}
