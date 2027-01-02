import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { Flow, type Goal } from "./flow.ts";
import type { HordeGrid } from "./horde-grid.ts";
import type { Zombie } from "./zombie.ts";

/** The ways are worked out anew this often, and so many nodes of them in a tick. */
const EVERY_TICKS = TICKS_PER_SECOND / 4;
export const NODES_PER_TICK = 4000;

/** How the dead find to people. */
export type Ways = {
  /** How many steps it is from a node to the nearest goal. */
  stepsFrom: (node: number) => number;
  /** The node that one of them goes to next from there, `NOWHERE` at a goal or if cut off. */
  nextFrom: (node: number, zombie: Pick<Zombie, "side" | "lane">) => number;
  /** Works them out at once, so that somebody can be raised right after. */
  scout: (goals: readonly Goal[]) => void;
  /** Lets a tick pass. */
  step: (goalsNow: () => readonly Goal[]) => void;
};

/** All of them take the shortest way. */
export class ShortestWay implements Ways {
  readonly #flow: Flow;
  #tick = 0;

  constructor(grid: HordeGrid) {
    this.#flow = new Flow(grid);
  }

  stepsFrom(node: number): number {
    return this.#flow.distanceOf(node);
  }

  nextFrom(node: number): number {
    return this.#flow.nextFrom(node);
  }

  scout(goals: readonly Goal[]): void {
    if (this.#flow.begin(goals)) {
      this.#flow.advance(Number.POSITIVE_INFINITY);
    }
  }

  step(goalsNow: () => readonly Goal[]): void {
    this.#tick += 1;
    if (this.#flow.isIdle && this.#tick % EVERY_TICKS === 0) {
      this.#flow.begin(goalsNow());
    }
    if (!this.#flow.isIdle) {
      this.#flow.advance(NODES_PER_TICK);
    }
  }
}
