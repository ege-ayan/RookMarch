import type { Ball } from "@rookmarch/shared/football/ball";
import type { Position } from "@rookmarch/shared/movement/collision";
import { describe, expect, it } from "vitest";

import { BallInPlay, type Pusher } from "#/play/ball-in-play.ts";

const TICK_MS = 1000 / 60;
/** Everybody else is shown so many ticks ago. */
const BEHIND = 6;

/** One that rolls ten centimetres to the east in each tick. */
function rolling(tick: number): Ball {
  return { place: [tick * 0.1, 21.6, 0], velocity: [6, 0, 0] };
}

/** Somebody at a place who is so many ticks ahead of the server. */
function pusherAt(x: number, ahead = 5): Pusher {
  return { place: [x, 20, 0], foresee: ({ place: [east, y, z] }): Position => [east + ahead * 0.1, y, z] };
}

/** Told of every other tick up to this one. */
function heard(last: number, ballAt: (tick: number) => Ball | null = rolling): BallInPlay {
  const ball = new BallInPlay();
  for (let tick = 0; tick <= last; tick += 2) {
    ball.heard({ tick, ball: ballAt(tick), strain: tick, nextAt: 0 });
  }
  return ball;
}

describe("the bomb of a match of football", () => {
  it("is shown among the others that push it, far away from the player", () => {
    const ball = heard(20);
    const shown = ball.at(0, 20 - BEHIND, pusherAt(60));
    expect(shown?.strain).toBe(20);
    expect(shown?.place[0]).toBeCloseTo(1.4);
    expect(heard(20).at(0, 13, null)?.place[0]).toBeCloseTo(1.3);
  });

  it("is shown where the player's own tank pushes it, next to that", () => {
    expect(heard(20).at(0, 20 - BEHIND, pusherAt(0))?.place[0]).toBeCloseTo(2.5);
  });

  it("does not jump when the player was wrong about it", () => {
    const ball = heard(20);
    const first = ball.at(0, 14, pusherAt(0))?.place[0] ?? 0;
    const second = ball.at(TICK_MS, 15, pusherAt(0, 6))?.place[0] ?? 0;
    expect(second - first).toBeCloseTo(0.1);
    // It was hit by something that nobody here could know of.
    ball.heard({ tick: 22, ball: { place: [4, 21.6, 0], velocity: [0, 0, 0] }, strain: 30, nextAt: 0 });
    const places = Array.from({ length: 60 }, (_, frame) => {
      return ball.at((frame + 2) * TICK_MS, 16, pusherAt(0, 0))?.place[0] ?? 0;
    });
    const steps = places.map((place, frame) => place - (places[frame - 1] ?? second));
    expect(Math.max(...steps.map(Math.abs))).toBeLessThan(0.3);
    expect(places.at(-1)).toBeCloseTo(4, 1);
  });

  it("stays until it is seen to go off, and falls anew", () => {
    const ball = heard(20, (tick) => (tick < 16 ? rolling(tick) : null));
    expect(ball.at(0, 14, pusherAt(0))).not.toBeNull();
    expect(ball.at(4 * TICK_MS, 18, pusherAt(0))).toBeNull();
    ball.heard({ tick: 22, ball: { place: [9, 48, 0], velocity: [0, 0, 0] }, strain: 0, nextAt: 0 });
    expect(ball.at(8 * TICK_MS, 22, null)?.place).toEqual([9, 48, 0]);
  });

  it("is nowhere in a match of something else", () => {
    expect(new BallInPlay().at(0, 5, null)).toBeNull();
    expect(new BallInPlay().newest).toBeNull();
  });
});
