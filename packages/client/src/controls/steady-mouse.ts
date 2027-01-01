import type { Movement } from "./pointer.ts";

/**
 * A movement this far may be none, in pixels, if it also is so many times as far as the one before. Somebody who turns
 * around quickly goes on that way for at least a share of it, and soon, in milliseconds.
 */
const LEAP = { least: 200, times: 4, goesOn: 0.2, soon: 100 } as const;

/**
 * Tells how the mouse has moved from what a browser says, which now and then is a single leap across the window that
 * nobody has made.
 */
export class SteadyMouse {
  /** A leap that is believed only once the mouse goes on that way. */
  #doubted: Movement | null = null;
  #lastLength = 0;
  #isLost = true;

  /** The next movement tells only how far away the mouse has come back, or what the browser did to its pointer. */
  lose(): void {
    this.#doubted = null;
    this.#lastLength = 0;
    this.#isLost = true;
  }

  /** Whatever moved with the mouse until now does so no more, and what comes next must not make up for its leap. */
  turnToAnother(): void {
    this.#doubted = null;
  }

  /** What to go by after this movement. Null for nothing. */
  follow(movement: Movement): Movement | null {
    if (this.#isLost) {
      this.#isLost = false;
      return null;
    }
    const doubted = this.#doubted;
    this.#doubted = null;
    if (doubted !== null && goesOn(doubted, movement)) {
      this.#lastLength = lengthOf(movement);
      return { right: doubted.right + movement.right, down: doubted.down + movement.down, at: movement.at };
    }
    const length = lengthOf(movement);
    if (length > LEAP.least && length > this.#lastLength * LEAP.times) {
      this.#doubted = movement;
      return null;
    }
    this.#lastLength = length;
    return movement;
  }
}

function goesOn(leap: Movement, next: Movement): boolean {
  const along = (leap.right * next.right + leap.down * next.down) / lengthOf(leap);
  return next.at - leap.at < LEAP.soon && along > lengthOf(leap) * LEAP.goesOn;
}

function lengthOf({ right, down }: Movement): number {
  return Math.hypot(right, down);
}
