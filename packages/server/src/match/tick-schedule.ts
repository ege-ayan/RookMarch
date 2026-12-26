import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { MAX_TICKS_BEHIND } from "./command-queue.ts";
import { Lateness } from "./lateness.ts";

/** Turns an irregular timer into a steady tick rate. */
export class TickSchedule {
  readonly lateness = new Lateness();
  #startedAt: number;
  #ticksDone = 0;

  constructor(now: number) {
    this.#startedAt = now;
  }

  /** How many ticks to run now. Counts them as done. */
  take(now: number): number {
    const elapsed = now - this.#startedAt;
    const owed = Math.floor((elapsed * TICKS_PER_SECOND) / 1000) - this.#ticksDone;
    for (let tick = 1; tick <= owed; tick += 1) {
      this.lateness.add(elapsed - ((this.#ticksDone + tick) * 1000) / TICKS_PER_SECOND);
    }
    // After a longer stall the match goes on from where it stood, as the players' commands are lost too.
    if (owed > MAX_TICKS_BEHIND) {
      this.#startedAt = now;
      this.#ticksDone = 0;
      return MAX_TICKS_BEHIND;
    }
    this.#ticksDone += owed;
    return owed;
  }

  /** Milliseconds from `now` to the next tick, 0 when it is due. */
  untilNext(now: number): number {
    const dueAt = this.#startedAt + ((this.#ticksDone + 1) * 1000) / TICKS_PER_SECOND;
    return Math.max(0, dueAt - now);
  }
}
