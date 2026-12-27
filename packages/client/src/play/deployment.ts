import { type Arrival, arrivalIn, isArrivalIn, type Stock } from "@rookmarch/shared/vehicles/arrival";

import type { HudDeployment } from "../hud/hud-state.ts";

/** What it takes of a match to choose from its vehicles. */
export type Depot = { stocks: readonly Stock[]; isBeginning: boolean; book: (arrival: Arrival) => void };

/** Lets a player choose what they go into battle in. The first choice is to go on foot. */
export class Deployment {
  #depot: Depot | null = null;
  #wish: Arrival = null;

  /** Null when there is nothing to choose now. */
  offer(depot: Depot | null): void {
    this.#depot = depot;
  }

  get isOffered(): boolean {
    return this.#depot !== null;
  }

  /** Whether the player wants no vehicle. */
  get isOnFoot(): boolean {
    return this.#wish === null;
  }

  /** The player has pressed a number. True when it stands for something. */
  choose(number: number): boolean {
    const chosen = this.#depot?.stocks[number - 2];
    if (this.#depot === null || (number !== 1 && chosen === undefined)) {
      return false;
    }
    this.#wish = chosen === undefined ? null : arrivalIn(chosen.model);
    this.#depot.book(this.#wish);
    return true;
  }

  /** The player is in the battle, so what they wished for is done. */
  forget(): void {
    this.#wish = null;
  }

  /** What there is to choose from, null when there is nothing. */
  hud(secondsUntil: (tick: number) => number): HudDeployment | null {
    if (this.#depot === null) {
      return null;
    }
    const { stocks, isBeginning } = this.#depot;
    return {
      isBeginning,
      choices: [
        { model: null, isChosen: this.#wish === null, ready: 1, total: 1, secondsToNext: null },
        ...stocks.map(({ model, ready, total, nextAt }) => ({
          model,
          isChosen: isArrivalIn(model, this.#wish),
          ready,
          total,
          secondsToNext: nextAt === null ? null : secondsUntil(nextAt),
        })),
      ],
    };
  }
}
