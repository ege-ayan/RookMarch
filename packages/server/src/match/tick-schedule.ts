import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

/** After a longer stall the match goes on from where it stood instead of racing to catch up. */
const MAX_TICKS_AT_ONCE = 5;

/** Turns an irregular timer into a steady tick rate. */
export class TickSchedule {
  #startedAt: number;
  #ticksDone = 0;

  constructor(now: number) {
    this.#startedAt = now;
  }

  /** How many ticks to run now. Counts them as done. */
  take(now: number): number {
    const owed = Math.floor(((now - this.#startedAt) * TICKS_PER_SECOND) / 1000) - this.#ticksDone;
    if (owed > MAX_TICKS_AT_ONCE) {
      this.#startedAt = now;
      this.#ticksDone = 0;
      return MAX_TICKS_AT_ONCE;
    }
    this.#ticksDone += owed;
    return owed;
  }
}
