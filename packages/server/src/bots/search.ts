import type { Ground } from "./ground.ts";
import { CELL_COUNT, JUMP_COST, NEIGHBOURS } from "./walk-grid.ts";

/** The distance of a cell from which no way leads to the goal. */
export const UNREACHABLE = 0xffff;

/** Finds how far every cell is from one goal, bit by bit, as the whole map takes too long for one tick. */
export class Search {
  /** By cells. Complete once `advance` has said so. */
  readonly distances = new Uint16Array(CELL_COUNT).fill(UNREACHABLE);
  readonly #grid: Ground;
  /**
   * The cells to go on from, by their distance. No step costs more than a jump, so they are never
   * further apart than that and a few lists can take turns.
   */
  readonly #waiting: number[][] = Array.from({ length: JUMP_COST + 1 }, () => []);
  #distance = 0;
  #left = 1;

  constructor(grid: Ground, goal: number) {
    this.#grid = grid;
    this.distances[goal] = 0;
    this.#waiting[0]?.push(goal);
  }

  /** Looks at about so many cells more. True when there are none left. */
  advance(cells: number): boolean {
    let looked = 0;
    while (this.#left > 0 && looked < cells) {
      const turn = this.#distance % this.#waiting.length;
      const due = this.#waiting[turn] ?? [];
      this.#waiting[turn] = [];
      this.#left -= due.length;
      looked += due.length;
      for (const cell of due) {
        // A shorter way may have been found since it was put there.
        if (this.distances[cell] === this.#distance) {
          this.#spreadFrom(cell);
        }
      }
      this.#distance += 1;
    }
    return this.#left === 0;
  }

  /** Steps lead towards the goal, so this goes against them. */
  #spreadFrom(cell: number): void {
    for (const offset of NEIGHBOURS) {
      const before = cell + offset;
      // Most neighbours have been reached already, and it costs far less to see that than what the step takes.
      if (before < 0 || before >= CELL_COUNT || (this.distances[before] ?? 0) <= this.#distance + 1) {
        continue;
      }
      const cost = this.#grid.costOf(before, cell);
      const distance = this.#distance + cost;
      if (cost > 0 && distance < (this.distances[before] ?? 0)) {
        this.distances[before] = distance;
        this.#waiting[distance % this.#waiting.length]?.push(before);
        this.#left += 1;
      }
    }
  }
}
