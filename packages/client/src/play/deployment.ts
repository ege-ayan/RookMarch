import type { GameMap } from "@rookmarch/shared/maps/game-map";
import { BASE_POINT, type Flags, openPoints } from "@rookmarch/shared/spawn-points";
import type { Team } from "@rookmarch/shared/team";
import { type Arrival, arrivalIn, isArrivalIn, type Stock } from "@rookmarch/shared/vehicles/arrival";

import type { HudDeployment } from "../hud/hud-state.ts";
import { spawnChoices } from "./spawn-choices.ts";

/** What it takes of a match to choose what to go into battle in, and where. */
export type Depot = Flags & {
  map: GameMap;
  team: Team;
  stocks: readonly Stock[];
  isBeginning: boolean;
  /** Whether the player is still to come in, and may choose where. */
  isWaiting: boolean;
  book: (arrival: Arrival) => void;
  comeInAt: (point: number) => void;
};

/** Lets a player choose what they go into battle in, and where. The first choice is to go on foot from the base. */
export class Deployment {
  #depot: Depot | null = null;
  #wish: Arrival = null;
  /** It stays from one life to the next. */
  #point = BASE_POINT;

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

  /** Whether the player comes in at a flag or at the front, and not at their base. */
  get isAhead(): boolean {
    return this.#wish === null && this.#point !== BASE_POINT;
  }

  /** The player has pressed a number. True when it stands for something. */
  choose(number: number): boolean {
    const chosen = this.#depot?.stocks[number - 2];
    if (this.#depot === null || (number !== 1 && chosen === undefined)) {
      return false;
    }
    this.#wish = chosen === undefined ? null : arrivalIn(chosen.model);
    this.#depot.book(this.#wish);
    // Vehicles start only at the base.
    if (this.#wish !== null && this.#point !== BASE_POINT) {
      this.#point = BASE_POINT;
      this.#depot.comeInAt(BASE_POINT);
    }
    return true;
  }

  /** The player has chosen where to come in, by its number. */
  chooseAt(point: number): void {
    const depot = this.#depot;
    if (depot === null || !openPoints(depot.map, depot, depot.team).includes(point)) {
      return;
    }
    this.#point = point;
    depot.comeInAt(point);
    if (point !== BASE_POINT && this.#wish !== null) {
      this.#wish = null;
      depot.book(null);
    }
  }

  /** The player is in the battle, so the vehicle that they wished for is used up. */
  forget(): void {
    this.#wish = null;
  }

  /** Another match begins. */
  reset(): void {
    this.#wish = null;
    this.#point = BASE_POINT;
  }

  /** What there is to choose from, null when there is nothing. */
  hud(secondsUntil: (tick: number) => number): HudDeployment | null {
    if (this.#depot === null) {
      return null;
    }
    const { stocks, isBeginning, isWaiting, map, team } = this.#depot;
    // Whoever has chosen a place that is closed now comes in at the base, unless it opens again in time.
    const chosen = openPoints(map, this.#depot, team).includes(this.#point) ? this.#point : BASE_POINT;
    return {
      isBeginning,
      points: isWaiting ? spawnChoices(map, this.#depot, { team, chosen }) : [],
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
