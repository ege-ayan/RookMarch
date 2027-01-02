import { type HordeGrid, MOST_COST, NOWHERE } from "./horde-grid.ts";

/** The distance of a node from which no way leads to any goal. */
export const CUT_OFF = 0xffff;
/** The most that a node may cost besides its steps, and what closes one altogether. */
const MOST_TOLL = 8;
export const CLOSED = 0xff;

/** A node to get to. A handicap makes it look further away than it is, by so many steps. */
export type Goal = { node: number; handicap: number };

/**
 * How far every node is from the nearest of several goals. Worked out bit by bit while the last result
 * is still in use, as goals move all the time.
 */
export class Flow {
  readonly #grid: HordeGrid;
  /** What it costs to leave each node, besides the steps. Null for nothing. */
  readonly #tolls: Uint8Array | null;
  /** Nodes further away than this from all goals are cut off. */
  readonly #furthest: number;
  #shown: Uint16Array;
  #next: Uint16Array;
  /** The nodes to go on from, by their distance. A few lists take turns, as no way costs more than these. */
  readonly #waiting: number[][] = Array.from({ length: MOST_COST + MOST_TOLL + 1 }, () => []);
  #distance = 0;
  #left = 0;
  /** What it was last asked for, and on which ground. Null if it has to be worked out anew in any case. */
  #asked: string | null = null;

  constructor(grid: HordeGrid, tolls: Uint8Array | null = null, furthest = CUT_OFF - 1) {
    this.#grid = grid;
    this.#tolls = tolls;
    this.#furthest = furthest;
    this.#shown = new Uint16Array(grid.nodeCount).fill(CUT_OFF);
    this.#next = new Uint16Array(grid.nodeCount).fill(CUT_OFF);
  }

  /** Whether it can begin anew. */
  get isIdle(): boolean {
    return this.#left === 0;
  }

  distanceOf(node: number): number {
    return this.#shown[node] ?? CUT_OFF;
  }

  /** The node to go to next on the way from a node to the nearest goal, `NOWHERE` at a goal or if cut off. */
  nextFrom(node: number): number {
    const here = this.distanceOf(node);
    let [best, price] = [NOWHERE, Number.POSITIVE_INFINITY];
    for (const { to, cost } of here === CUT_OFF ? [] : this.#grid.waysFrom(node)) {
      const distance = this.distanceOf(to);
      if (distance < here && distance + cost < price) {
        [best, price] = [to, distance + cost];
      }
    }
    return best;
  }

  /** Has to be called when the tolls are others. */
  forget(): void {
    this.#asked = null;
  }

  /** Drops what was not finished and begins with these goals. False if nothing would be any different. */
  begin(goals: readonly Goal[]): boolean {
    const asked = [this.#grid.surveys, ...goals.flatMap(({ node, handicap }) => [node, handicap])].join(" ");
    if (this.isIdle && asked === this.#asked) {
      return false;
    }
    this.#next.fill(CUT_OFF);
    for (const list of this.#waiting) {
      list.length = 0;
    }
    this.#distance = 0;
    this.#left = 0;
    for (const { node, handicap } of goals) {
      if (node !== NOWHERE) {
        this.#reach(node, Math.min(handicap, MOST_COST));
      }
    }
    // Without a goal there is nothing to finish, and the result in use is still that of before.
    this.#asked = this.isIdle ? null : asked;
    return true;
  }

  /** Looks at about so many nodes more. True when that has finished it, and the result is the one in use. */
  advance(nodes: number): boolean {
    let looked = 0;
    while (this.#left > 0 && looked < nodes) {
      const turn = this.#distance % this.#waiting.length;
      const due = this.#waiting[turn] ?? [];
      this.#waiting[turn] = [];
      this.#left -= due.length;
      looked += due.length;
      for (const node of due) {
        // A shorter way may have been found since it was put there.
        if (this.#next[node] === this.#distance) {
          this.#grid.eachEntry(node, (from, cost) => {
            this.#reach(from, this.#distance + cost + Math.min(MOST_TOLL, this.#tolls?.[from] ?? 0));
          });
        }
      }
      this.#distance += 1;
    }
    if (this.#left > 0) {
      return false;
    }
    [this.#shown, this.#next] = [this.#next, this.#shown];
    return true;
  }

  #reach(node: number, distance: number): void {
    const isOpen = distance <= this.#furthest && this.#tolls?.[node] !== CLOSED;
    if (isOpen && distance < (this.#next[node] ?? 0)) {
      this.#next[node] = distance;
      this.#waiting[distance % this.#waiting.length]?.push(node);
      this.#left += 1;
    }
  }
}
