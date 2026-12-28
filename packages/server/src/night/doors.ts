import type { DoorSite } from "@rookmarch/shared/maps/game-map";
import { doorPrice } from "@rookmarch/shared/night/doors";
import type { BlockBox } from "@rookmarch/shared/world/voxel-world";

/** The doors of one night, for which people put their points together. */
export class Doors {
  readonly #sites: readonly DoorSite[];
  readonly #paid: number[];
  readonly #open = new Set<number>();

  constructor(sites: readonly DoorSite[]) {
    this.#sites = sites;
    this.#paid = sites.map(() => 0);
  }

  /** What so many people still have to pay for each, 0 once it is paid for. */
  missing(people: number): number[] {
    return this.#sites.map(({ price }, door) => {
      return this.#open.has(door) ? 0 : Math.max(0, doorPrice(price, people) - (this.#paid[door] ?? 0));
    });
  }

  /** What stood in the way of those that are open. */
  get openBoxes(): BlockBox[] {
    return this.#sites.filter((_, door) => this.#open.has(door)).map(({ box }) => box);
  }

  pay(door: number, points: number): void {
    this.#paid[door] = (this.#paid[door] ?? 0) + points;
  }

  /** Those that have been paid for since the last call. That can also be because somebody has left. */
  takePaid(people: number): BlockBox[] {
    const missing = this.missing(people);
    return this.#sites.flatMap(({ box }, door) => {
      if (this.#open.has(door) || missing[door] !== 0) {
        return [];
      }
      this.#open.add(door);
      return [box];
    });
  }
}
