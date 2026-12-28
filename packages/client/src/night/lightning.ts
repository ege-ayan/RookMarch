import type { Position } from "@rookmarch/shared/movement/collision";

import { Glow, type Streak } from "../scene/effects/effects-view.ts";

/** How long a flash of lightning is seen, and how far it jumps at most, in metres. */
const SEEN_SECONDS = 0.16;
const JUMPS_METRES = 9;
/** It goes in so many bends, each this far off the straight line, in metres. */
const BENDS = 5;
const STRAYS_METRES = 0.45;
const WIDTH = 0.07;

type Arc = { from: Position; to: Position; age: number };

/** Lightning that jumps from one body to the next. */
export class Lightning {
  #arcs: Arc[] = [];

  /** Whoever is struck at the same moment was struck by the same flash, one after the other. */
  strike(places: readonly Position[]): void {
    const left = [...places];
    let last = left.shift();
    while (last !== undefined && left.length > 0) {
      const from = last;
      const next = left.toSorted((one, other) => apart(one, from) - apart(other, from))[0];
      if (next === undefined || apart(next, from) > JUMPS_METRES) {
        last = left.shift();
        continue;
      }
      this.#arcs.push({ from, to: next, age: 0 });
      left.splice(left.indexOf(next), 1);
      last = next;
    }
  }

  advance(seconds: number): void {
    this.#arcs = this.#arcs.map((arc) => ({ ...arc, age: arc.age + seconds })).filter(({ age }) => age < SEEN_SECONDS);
  }

  /** Bends another way in every frame. */
  streaks(): Streak[] {
    return this.#arcs.flatMap(({ from, to }) => {
      const corners = Array.from({ length: BENDS + 1 }, (_, index) => {
        const isEnd = index === 0 || index === BENDS;
        const stray = (): number => (isEnd ? 0 : (Math.random() - 0.5) * 2 * STRAYS_METRES);
        const share = index / BENDS;
        return [0, 1, 2].map((axis) => (from[axis] ?? 0) + ((to[axis] ?? 0) - (from[axis] ?? 0)) * share + stray());
      });
      return corners.slice(1).map((end, index) => between(corners[index] ?? end, end));
    });
  }
}

function between(from: readonly number[], to: readonly number[]): Streak {
  const [x = 0, y = 0, z = 0] = [0, 1, 2].map((axis) => (to[axis] ?? 0) - (from[axis] ?? 0));
  const place: Position = [(from[0] ?? 0) + x / 2, (from[1] ?? 0) + y / 2, (from[2] ?? 0) + z / 2];
  const flat = Math.hypot(x, z);
  const length = Math.hypot(flat, y);
  return { place, yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, flat), width: WIDTH, length, glow: Glow.lightning };
}

function apart(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
