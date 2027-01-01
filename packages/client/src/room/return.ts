import { CloseCode } from "@rookmarch/shared/protocol/close-code";

/** Waits before each attempt to come back, in milliseconds. A release takes a room down for some seconds. */
const WAITS = [500, 1500, 3000, 5000, 5000, 8000, 8000, 10_000] as const;
/** Whoever has been back for so long and is cut off again gets all attempts once more. */
const STEADY_MS = 30_000;

const SAID: ReadonlySet<number> = new Set(Object.values(CloseCode));

/** Whether nobody meant to end the connection, so that the player may simply come back. */
export function isAccident(closeCode: number): boolean {
  return !SAID.has(closeCode);
}

/** How often somebody has tried to come back since their connection broke. */
export class Attempts {
  #made = 0;
  #lastAt = Number.NEGATIVE_INFINITY;

  /** How long to wait before the next one, null when it is no use any more. */
  next(now: number): number | null {
    if (now - this.#lastAt > STEADY_MS) {
      this.#made = 0;
    }
    const wait = WAITS[this.#made] ?? null;
    this.#made += 1;
    this.#lastAt = now;
    return wait;
  }
}
