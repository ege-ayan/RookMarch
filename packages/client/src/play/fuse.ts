import { MOST_STRAIN } from "@rookmarch/shared/football/ball";
import type { Position } from "@rookmarch/shared/movement/collision";

import type { ShownBall } from "./ball-in-play.ts";

/** A bomb that has taken this share of what it can begins to tick, so often a second, and ever more often. */
const TICKING = { from: 0.25, slowest: 1, fastest: 9 } as const;
/** Metres per second by which its way has to change at once to be heard, and for the loudest knock. */
const KNOCK = { least: 2.5, most: 11 } as const;
/** It rattles against a tank that pushes it, but is not knocked at by it in every frame. */
const KNOCK_PAUSE = 0.18;

/** `knock` is how hard the bomb has just been hit, from 0 for not at all to 1. */
export type Racket = { place: Position; ticks: boolean; knock: number; share: number };

/** What a bomb lets everybody hear of how it is. */
export class Fuse {
  #untilTick = 0;
  #untilKnock = 0;
  #last: { place: Position; velocity: Position } | null = null;

  /** Call once a frame. */
  advance(ball: ShownBall | null, seconds: number): Racket | null {
    if (ball === null || seconds <= 0) {
      this.#last = ball === null ? null : this.#last;
      return null;
    }
    const { place, strain } = ball;
    const share = Math.min(1, strain / MOST_STRAIN);
    return { place, share, ticks: this.#tick(share, seconds), knock: this.#feel(place, seconds) };
  }

  #tick(share: number, seconds: number): boolean {
    if (share < TICKING.from) {
      this.#untilTick = 0;
      return false;
    }
    this.#untilTick -= seconds * ticksPerSecond(share);
    if (this.#untilTick > 0) {
      return false;
    }
    // What a frame took too long counts for the next one, or else it would tick slower with fewer frames.
    this.#untilTick = 1 + (this.#untilTick % 1);
    return true;
  }

  #feel(place: Position, seconds: number): number {
    const before = this.#last;
    const velocity: Position =
      before === null
        ? [0, 0, 0]
        : [
            (place[0] - before.place[0]) / seconds,
            (place[1] - before.place[1]) / seconds,
            (place[2] - before.place[2]) / seconds,
          ];
    this.#last = { place, velocity };
    this.#untilKnock -= seconds;
    if (before === null || this.#untilKnock > 0) {
      return 0;
    }
    const change = Math.hypot(...velocity.map((speed, axis) => speed - (before.velocity[axis] ?? 0)));
    if (change < KNOCK.least) {
      return 0;
    }
    this.#untilKnock = KNOCK_PAUSE;
    return Math.min(1, change / KNOCK.most);
  }
}

/** How often a bomb ticks and lights up that has taken such a share. */
export function ticksPerSecond(share: number): number {
  return TICKING.slowest + (TICKING.fastest - TICKING.slowest) * Math.max(0, share - TICKING.from) ** 1.5;
}
