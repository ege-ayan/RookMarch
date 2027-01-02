import { describe, expect, it } from "vitest";

import {
  BALL_RADIUS,
  type Ball,
  ballOverSpot,
  burstBeside,
  firstOnBall,
  type Roll,
  stepBall,
} from "#/football/ball.ts";
import { GOAL, goalAround, goalOf, PITCH } from "#/football/pitch.ts";
import type { Position } from "#/movement/collision.ts";
import { HULL, type Hull, hullAfter, TANK_DECKS } from "#/movement/hulls.ts";
import { Side } from "#/room-plan.ts";
import { TICKS_PER_SECOND } from "#/rules.ts";
import { FOOTBALL_ENGINE } from "#/vehicles/engine.ts";

const EAST = -Math.PI / 2;
const WEST = Math.PI / 2;
const [MIDDLE_X, MIDDLE_Z] = PITCH.middle;

/** A tank so many metres from the spot. */
function tank(east: number, south: number, { yaw = EAST, speed = 0, tankId = 1 } = {}): Hull {
  const place: Position = [MIDDLE_X + east, PITCH.floor, MIDDLE_Z + south];
  return { tankId, place, yaw, pitch: 0, roll: 0, speed, turn: 0, size: HULL, decks: TANK_DECKS };
}

function ballAt(east: number, south: number, velocity: Position = [0, 0, 0]): Ball {
  return { place: [MIDDLE_X + east, PITCH.floor + BALL_RADIUS, MIDDLE_Z + south], velocity };
}

/** Lets time pass, in which every tank goes on as it does. Adds up all blows. */
function played(ball: Ball, hulls: readonly Hull[], seconds: number): Roll {
  let roll: Roll = { ball, blow: 0, pushers: [] };
  const pushers = new Set<number>();
  for (let tick = 1; tick <= seconds * TICKS_PER_SECOND; tick += 1) {
    const next = stepBall(
      roll.ball,
      hulls.map((hull) => hullAfter(hull, tick)),
    );
    for (const id of next.pushers) {
      pushers.add(id);
    }
    roll = { ...next, blow: roll.blow + next.blow };
  }
  return { ...roll, pushers: Array.from(pushers) };
}

function eastOf({ place }: Ball): number {
  return place[0] - MIDDLE_X;
}

describe("a bomb on the pitch", () => {
  it("lies still while nobody touches it", () => {
    const { ball, blow } = played(ballOverSpot(), [], 2);
    expect(ball).toEqual(ballOverSpot());
    expect(blow).toBe(0);
  });

  it("falls from the sky, and comes to rest unharmed", () => {
    const { ball, blow } = played(ballOverSpot(30), [], 8);
    expect(ball.place[1]).toBeCloseTo(PITCH.floor + BALL_RADIUS);
    expect(ball.velocity).toEqual([0, 0, 0]);
    expect(blow).toBe(0);
  });

  it("rolls slower and slower until it stops", () => {
    const first = played(ballAt(0, 0, [6, 0, 0]), [], 1).ball;
    expect(first.velocity[0]).toBeLessThan(6);
    expect(first.velocity[0]).toBeGreaterThan(3);
    expect(played(first, [], 10).ball.velocity[0]).toBe(0);
  });

  it("is pushed ahead of a tank, which is then known to have touched it", () => {
    const { ball, pushers } = played(ballOverSpot(), [tank(-6, 0, { speed: 4 })], 3);
    expect(eastOf(ball)).toBeGreaterThan(-6 + 4 * 3 + HULL.halfLength + BALL_RADIUS - 0.1);
    expect(ball.place[2]).toBeCloseTo(MIDDLE_Z);
    expect(pushers).toEqual([1]);
  });

  it("goes aside when a tank hits it beside its middle", () => {
    const { ball } = played(ballAt(0, 1.8), [tank(-6, 0, { speed: 6 })], 1.5);
    expect(ball.place[2]).toBeGreaterThan(MIDDLE_Z + 2.5);
  });

  it("takes no harm from a tank that rolls up to it, but from one that rams it", () => {
    expect(played(ballOverSpot(), [tank(-6, 0, { speed: 6 })], 2).blow).toBe(0);
    const { blow } = played(ballOverSpot(), [tank(-6, 0, { speed: FOOTBALL_ENGINE.speed })], 1);
    expect(blow).toBeGreaterThan(3);
    expect(blow).toBeLessThan(10);
  });

  it("feels only the hardest of all knocks at one moment", () => {
    const rammed = (...hulls: readonly Hull[]): number => stepBall(ballOverSpot(), hulls).blow;
    const touching = HULL.halfLength + BALL_RADIUS - 0.1;
    const west = tank(-touching, 0, { speed: 12 });
    const east = tank(touching, 0, { yaw: WEST, speed: 12, tankId: 2 });
    expect(rammed(west)).toBeGreaterThan(0);
    // Between two it is hit harder than by one, as it comes back from the other, but not once for each time it does.
    expect(rammed(west, east)).toBeLessThanOrEqual(8);
  });

  it("bounces off the walls", () => {
    const { ball } = played(ballAt(0, PITCH.halfWidth - 4, [0, 0, 8]), [], 1);
    expect(ball.velocity[2]).toBeLessThan(0);
    expect(ball.place[2]).toBeLessThan(MIDDLE_Z + PITCH.halfWidth - BALL_RADIUS);
  });

  it("never leaves the pitch but into a goal", () => {
    for (let turn = 0; turn < 64; turn += 1) {
      const angle = (turn / 64) * Math.PI * 2;
      const velocity: Position = [Math.cos(angle) * 30, 6, Math.sin(angle) * 30];
      const { ball } = played(ballAt(0, 20, velocity), [], 6);
      expect(Math.abs(ball.place[2] - MIDDLE_Z)).toBeLessThanOrEqual(PITCH.halfWidth - BALL_RADIUS + 0.01);
      expect(Math.abs(eastOf(ball))).toBeLessThanOrEqual(PITCH.halfLength + GOAL.depth - BALL_RADIUS + 0.01);
    }
  });

  it("does not stay on top of a tank, nor at the foot of a wall", () => {
    const under = tank(0, 0);
    expect(played(ballOverSpot(6), [under], 8).ball.place[1]).toBeCloseTo(PITCH.floor + BALL_RADIUS);
    const { ball } = played(ballAt(20, PITCH.halfWidth - BALL_RADIUS), [], 8);
    expect(ball.place[2]).toBeLessThan(MIDDLE_Z + PITCH.halfWidth - BALL_RADIUS - 2);
  });

  it("jumps out of a squeeze, and suffers from it", () => {
    const [pusher, other] = [tank(-4.6, 0, { speed: 5 }), tank(4.6, 0, { yaw: WEST, speed: 5, tankId: 2 })];
    let [roll, highest, blow]: [Roll, number, number] = [{ ball: ballOverSpot(), blow: 0, pushers: [] }, 0, 0];
    for (let tick = 1; tick < 30; tick += 1) {
      // Two tanks stop each other once they meet.
      roll = stepBall(roll.ball, [hullAfter(pusher, Math.min(tick, 8)), hullAfter(other, Math.min(tick, 8))]);
      highest = Math.max(highest, roll.ball.place[1]);
      blow += roll.blow;
    }
    expect(highest).toBeGreaterThan(PITCH.floor + BALL_RADIUS + 1);
    expect(blow).toBeGreaterThan(5);
  });
});

describe("a goal", () => {
  it("counts once the whole bomb is behind the line", () => {
    const line = PITCH.halfLength;
    expect(goalAround(ballAt(line, 0).place, BALL_RADIUS)).toBeNull();
    expect(goalAround(ballAt(line + BALL_RADIUS + 0.1, 0).place, BALL_RADIUS)).toBe(Side.east);
    expect(goalAround(ballAt(-line - BALL_RADIUS - 0.1, 0).place, BALL_RADIUS)).toBe(Side.west);
    expect(goalOf(Side.west)[0]).toBe(MIDDLE_X - line);
  });

  it("lets a bomb in between its posts, and no other", () => {
    const shotAt = (south: number): Ball => played(ballAt(30, south, [20, 0, 0]), [], 1.5).ball;
    expect(goalAround(shotAt(0).place, BALL_RADIUS)).toBe(Side.east);
    expect(goalAround(shotAt(GOAL.halfWidth - BALL_RADIUS - 0.2).place, BALL_RADIUS)).toBe(Side.east);
    expect(goalAround(shotAt(GOAL.halfWidth + 1).place, BALL_RADIUS)).toBeNull();
    expect(goalAround(shotAt(GOAL.halfWidth).place, BALL_RADIUS)).toBeNull();
  });
});

describe("a burst beside the bomb", () => {
  it("throws it away from there, the less the further that is", () => {
    const from = (metres: number): Position => [MIDDLE_X - BALL_RADIUS - metres, PITCH.floor + BALL_RADIUS, MIDDLE_Z];
    const [near, far] = [burstBeside(ballOverSpot(), from(0.1), 8), burstBeside(ballOverSpot(), from(4), 8)];
    expect(near.ball.velocity[0]).toBeGreaterThan(10);
    expect(near.ball.velocity[2]).toBe(0);
    expect(far.ball.velocity[0]).toBeGreaterThan(0);
    expect(far.ball.velocity[0]).toBeLessThan(near.ball.velocity[0] / 2);
    expect(near.blow).toBeGreaterThan(far.blow);
    expect(burstBeside(ballOverSpot(), from(9), 8)).toEqual({ ball: ballOverSpot(), blow: 0 });
  });
});

describe("a shell on its way", () => {
  it("meets the bomb on its near side, or misses it", () => {
    const { place } = ballOverSpot();
    const [x, y, z] = place;
    expect(firstOnBall({ place }, [x - 10, y, z], [x + 10, y, z])).toBeCloseTo((10 - BALL_RADIUS) / 20);
    expect(firstOnBall({ place }, [x - 10, y, z + 2], [x + 10, y, z + 2])).toBeNull();
    expect(firstOnBall({ place }, [x - 10, y, z], [x - 5, y, z])).toBeNull();
    expect(firstOnBall({ place }, [x, y, z], [x + 10, y, z])).toBe(0);
  });
});
