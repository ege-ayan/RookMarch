import type { Position } from "@rookmarch/shared/movement/collision";
import type { Pool } from "@rookmarch/shared/night/night-state";
import { POOL_METRES } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

const DRY_TICKS = TICKS_PER_SECOND * 8;
/** Up or down, as nobody upstairs stands in it. */
const HEIGHT_METRES = 1.2;
/** No more of them are wet at the same time. The oldest dries up. */
const MOST_POOLS = 8;

/** What the drowned leave behind on the ground. */
export class Pools {
  #wet: readonly Pool[] = [];

  get all(): readonly Pool[] {
    return this.#wet;
  }

  spill(place: Position, tick: number): void {
    this.#wet = [...this.#wet, { place, until: tick + DRY_TICKS }].slice(-MOST_POOLS);
  }

  /** True when one has dried up. */
  dry(tick: number): boolean {
    const wet = this.#wet.filter(({ until }) => until > tick);
    const hasChanged = wet.length < this.#wet.length;
    this.#wet = hasChanged ? wet : this.#wet;
    return hasChanged;
  }

  isIn([x, y, z]: Position): boolean {
    return this.#wet.some(({ place }) => {
      const metres = Math.hypot(place[0] - x, place[2] - z);
      return metres < POOL_METRES && Math.abs(place[1] - y) < HEIGHT_METRES;
    });
  }
}
