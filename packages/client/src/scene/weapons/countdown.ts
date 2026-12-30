import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { MathUtils } from "three";

/** Follows ticks that run out, smoothly between them. */
export class Countdown {
  #left = 0;
  #all = 1;

  /**
   * How much is over, from 0 to 1, or null when nothing runs. Call it once for every frame. `all` is how many ticks
   * there are at the start. Without it, more of them than before count as a new start, although the server may only
   * have put them right.
   */
  advance(ticks: number, seconds: number, all: number | null = null): number | null {
    if (ticks === 0) {
      this.#left = 0;
      return null;
    }
    const isMore = ticks > this.#left + 1;
    if (all !== null) {
      this.#all = Math.max(all, ticks);
    } else if (isMore) {
      this.#all = ticks;
    }
    this.#left = isMore ? ticks : MathUtils.clamp(this.#left - seconds * TICKS_PER_SECOND, ticks - 1, ticks);
    return 1 - this.#left / this.#all;
  }
}
