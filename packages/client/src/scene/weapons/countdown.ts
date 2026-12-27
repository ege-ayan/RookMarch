import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { MathUtils } from "three";

/** Follows ticks that run out, smoothly between them, and remembers how many there were. */
export class Countdown {
  #left = 0;
  #all = 1;

  /** How much is over, from 0 to 1, or null when nothing runs. Call it once for every frame. */
  advance(ticks: number, seconds: number): number | null {
    if (ticks === 0) {
      this.#left = 0;
      return null;
    }
    if (ticks > this.#left + 1) {
      this.#all = ticks;
      this.#left = ticks;
    } else {
      this.#left = MathUtils.clamp(this.#left - seconds * TICKS_PER_SECOND, ticks - 1, ticks);
    }
    return 1 - this.#left / this.#all;
  }

  get secondsLeft(): number {
    return this.#left / TICKS_PER_SECOND;
  }
}
