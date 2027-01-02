import type { Position } from "../movement/collision.ts";
import { alongHull, type Hull, motionAt } from "../movement/hulls.ts";
import { TICKS_PER_SECOND } from "../rules.ts";
import { isBeforeGoal, PITCH, wallsAt } from "./pitch.ts";

/** An unexploded bomb of an aircraft, as far as it is a football. `place` is its middle. */
export type Ball = {
  place: Position;
  /** Metres per second. */
  velocity: Position;
};

/** The same bomb after a tick. `blow` is how much harm that has done to it, and `pushers` the tanks that touch it. */
export type Roll = { ball: Ball; blow: number; pushers: readonly number[] };

/** It rolls as if it were round, or nobody could tell where a push sends it. */
export const BALL_RADIUS = 1.6;
/** A bomb that has taken so much goes off. */
export const MOST_STRAIN = 100;

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** Metres per second, per second. */
const GRAVITY = 12;
/** What the grass takes from its speed, in metres per second, per second, and as a share of it per second. */
const DRAG = { steady: 0.9, share: 0.16 } as const;
const MOST_SPEED = 30;
/** The ground rises a little towards the walls, from so far on and up to so steep, or the bomb would be stuck there. */
const BANK = { metres: 4, pull: 4 } as const;

/** How much of its speed comes back from what it hits, and below which speed nothing does. */
const BOUNCE = { tank: 0.4, wall: 0.5, ground: 0.4, least: 1.5 } as const;

/** What is slower than this does no harm, in metres per second, what each metre per second above it does, and the most. */
const RAM = { harmless: 9, harm: 1.5, most: 8 } as const;
const CRASH = { harmless: 14, harm: 1, most: 8 } as const;

/** It rolls off the top of a tank by itself, to the nearer side, in metres per second, per second. */
const ROLL_OFF = 5;
/** What holds it up points at least so steeply upwards, as a share of a metre. */
const ON_TOP = 0.9;

/** Deeper than this in a tank, with nowhere to go, it is squeezed, and jumps out as fast as this. */
const SQUEEZE = { metres: 0.3, harm: 6, rise: 7, inwards: 2.5 } as const;
/** What is pressed from two sides finds its place in a few turns. */
const TURNS = 3;

/** What a burst right beside it does to it: metres per second away from there and upwards, and harm. */
const BURST = { speed: 16, rise: 2.5, harm: 9 } as const;

/** It lies still on the spot in the middle, or so many metres over it. */
export function ballOverSpot(metres = 0): Ball {
  return {
    place: rounded([PITCH.middle[0], PITCH.floor + BALL_RADIUS + metres, PITCH.middle[1]]),
    velocity: [0, 0, 0],
  };
}

/** Lets it roll for a tick among the tanks. The same arguments always give the same result, rounded as it is sent. */
export function stepBall(ball: Ball, hulls: readonly Hull[]): Roll {
  const moved = new Moving(ball);
  moved.fall();
  const pushers = new Set<number>();
  for (let turn = 0; turn < TURNS; turn += 1) {
    for (const hull of hulls) {
      if (moved.meet(hull)) {
        pushers.add(hull.tankId);
      }
    }
    moved.meetWalls();
  }
  moved.escape(hulls);
  return { ball: moved.ball, blow: moved.blow, pushers: Array.from(pushers) };
}

/** What a burst so far away does to it. `reach` is how many metres it is felt at all. */
export function burstBeside(ball: Ball, from: Position, reach: number): { ball: Ball; blow: number } {
  const [x, y, z] = ball.place;
  const [awayX, awayZ] = [x - from[0], z - from[2]];
  const metres = Math.hypot(awayX, y - from[1], awayZ);
  const share = Math.max(0, 1 - Math.max(0, metres - BALL_RADIUS) / reach) ** 2;
  const level = Math.hypot(awayX, awayZ);
  if (share === 0) {
    return { ball, blow: 0 };
  }
  const speed = BURST.speed * share;
  const [aheadX, aheadZ] = level < Number.EPSILON ? [0, 0] : [awayX / level, awayZ / level];
  const [vx, vy, vz] = ball.velocity;
  const velocity: Position = [vx + aheadX * speed, vy + BURST.rise * share, vz + aheadZ * speed];
  return { ball: { place: ball.place, velocity: rounded(slowed(velocity)) }, blow: BURST.harm * share };
}

/** How much of a straight way lies before it meets the bomb, from 0 to 1. Null when it misses. */
export function firstOnBall({ place }: Pick<Ball, "place">, from: Position, to: Position): number | null {
  const way = [to[0] - from[0], to[1] - from[1], to[2] - from[2]] as const;
  const away = [from[0] - place[0], from[1] - place[1], from[2] - place[2]] as const;
  const square = dot(way, way);
  const half = dot(way, away);
  const rest = dot(away, away) - BALL_RADIUS ** 2;
  const root = half ** 2 - square * rest;
  if (square === 0 || root < 0) {
    return null;
  }
  const share = (-half - Math.sqrt(root)) / square;
  if (rest < 0) {
    return 0;
  }
  return share >= 0 && share <= 1 ? share : null;
}

/** The bomb in the middle of a tick. */
class Moving {
  /** That of the hardest knock. One that is caught between two tanks is thrown to and fro, which is still one knock. */
  blow = 0;
  #place: [x: number, y: number, z: number];
  #velocity: [x: number, y: number, z: number];

  constructor({ place, velocity }: Ball) {
    this.#place = [...place];
    this.#velocity = [...velocity];
  }

  get ball(): Ball {
    return { place: rounded(this.#place), velocity: rounded(slowed(this.#velocity)) };
  }

  fall(): void {
    const [vx, , vz] = this.#velocity;
    const lowest = PITCH.floor + BALL_RADIUS;
    const isRolling = this.#place[1] <= lowest + 0.01;
    if (isRolling) {
      const speed = Math.hypot(vx, vz);
      const left = Math.max(0, speed - (DRAG.steady + DRAG.share * speed) * TICK_SECONDS);
      const share = speed === 0 ? 0 : left / speed;
      this.#velocity[0] = vx * share;
      this.#velocity[2] = vz * share;
      this.#rollOffBank();
    }
    this.#velocity[1] -= GRAVITY * TICK_SECONDS;
    for (const axis of [0, 1, 2] as const) {
      this.#place[axis] += this.#velocity[axis] * TICK_SECONDS;
    }
    if (this.#place[1] < lowest) {
      this.#place[1] = lowest;
      const down = -this.#velocity[1];
      this.#velocity[1] = down > BOUNCE.least ? down * BOUNCE.ground : 0;
    }
  }

  #rollOffBank(): void {
    if (isBeforeGoal(this.#place)) {
      return;
    }
    for (const { depth, normal } of wallsAt(this.#place, BALL_RADIUS + BANK.metres)) {
      const pull = Math.min(1, depth / BANK.metres) * BANK.pull * TICK_SECONDS;
      this.#velocity[0] += normal[0] * pull;
      this.#velocity[2] += normal[1] * pull;
    }
  }

  /** Gets out of a tank, and takes its speed with it. True when they touch. */
  meet(hull: Hull): boolean {
    const contact = this.#contactWith(hull);
    if (contact === null) {
      return false;
    }
    const { depth, normal } = contact;
    const [motionX, motionZ] = motionAt(hull, this.#place);
    this.#shift(normal, depth);
    const towards =
      (this.#velocity[0] - motionX) * normal[0] +
      this.#velocity[1] * normal[1] +
      (this.#velocity[2] - motionZ) * normal[2];
    this.#bounce(normal, towards, BOUNCE.tank, RAM);
    if (normal[1] > ON_TOP) {
      const [across] = alongHull(hull, this.#place[0], this.#place[2]);
      const aside = turned(hull, [across < 0 ? -1 : 1, 0, 0]);
      this.#velocity[0] += aside[0] * ROLL_OFF * TICK_SECONDS;
      this.#velocity[2] += aside[2] * ROLL_OFF * TICK_SECONDS;
    }
    return true;
  }

  meetWalls(): void {
    for (const { depth, normal } of wallsAt(this.#place, BALL_RADIUS)) {
      const upright: Position = [normal[0], 0, normal[1]];
      this.#shift(upright, depth);
      this.#bounce(upright, dot(this.#velocity, upright), BOUNCE.wall, CRASH);
    }
  }

  /** Jumps out from between tanks and walls that leave it no room. */
  escape(hulls: readonly Hull[]): void {
    const deepest = Math.max(0, ...hulls.map((hull) => this.#contactWith(hull)?.depth ?? 0));
    if (deepest > SQUEEZE.metres && this.#velocity[1] <= 0) {
      const [inX, inZ] = [PITCH.middle[0] - this.#place[0], PITCH.middle[1] - this.#place[2]];
      const metres = Math.max(1, Math.hypot(inX, inZ));
      this.#velocity = [(inX / metres) * SQUEEZE.inwards, SQUEEZE.rise, (inZ / metres) * SQUEEZE.inwards];
      this.blow = Math.max(this.blow, SQUEEZE.harm);
    }
  }

  #contactWith(hull: Hull): { depth: number; normal: Position } | null {
    const { halfWidth, halfLength, height } = hull.size;
    const [across, along] = alongHull(hull, this.#place[0], this.#place[2]);
    const above = this.#place[1] - hull.place[1];
    const nearest = [
      within(across, halfWidth),
      Math.min(height, Math.max(0, above)),
      within(along, halfLength),
    ] as const;
    const [awayX, awayY, awayZ] = [across - nearest[0], above - nearest[1], along - nearest[2]];
    const metres = Math.hypot(awayX, awayY, awayZ);
    if (metres >= BALL_RADIUS) {
      return null;
    }
    if (metres > Number.EPSILON) {
      const normal = turned(hull, [awayX / metres, awayY / metres, awayZ / metres]);
      return { depth: BALL_RADIUS - metres, normal };
    }
    // Its middle is in the tank, so it leaves by the nearest side.
    const [outAcross, outAlong] = [halfWidth - Math.abs(across), halfLength - Math.abs(along)];
    return outAcross < outAlong
      ? { depth: outAcross + BALL_RADIUS, normal: turned(hull, [across < 0 ? -1 : 1, 0, 0]) }
      : { depth: outAlong + BALL_RADIUS, normal: turned(hull, [0, 0, along < 0 ? -1 : 1]) };
  }

  #shift(normal: Position, metres: number): void {
    for (const axis of [0, 1, 2] as const) {
      this.#place[axis] += normal[axis] * metres;
    }
    this.#place[1] = Math.max(this.#place[1], PITCH.floor + BALL_RADIUS);
  }

  /** `towards` is how fast it leaves what it touches, which is less than nothing when it runs into that. */
  #bounce(
    normal: Position,
    towards: number,
    share: number,
    limit: { harmless: number; harm: number; most: number },
  ): void {
    if (towards >= 0) {
      return;
    }
    const hit = -towards;
    const back = hit * (1 + (hit > BOUNCE.least ? share : 0));
    for (const axis of [0, 1, 2] as const) {
      this.#velocity[axis] += normal[axis] * back;
    }
    this.blow = Math.max(this.blow, Math.min(limit.most, (hit - limit.harmless) * limit.harm));
  }
}

function within(offset: number, half: number): number {
  return Math.min(half, Math.max(-half, offset));
}

/** A direction as measured along a hull, in the world. */
function turned({ yaw }: Pick<Hull, "yaw">, [x, y, z]: Position): Position {
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  return [x * cos + z * sin, y, z * cos - x * sin];
}

/** No tank could follow it any faster. */
function slowed([x, y, z]: Position): Position {
  const speed = Math.hypot(x, z);
  const share = speed > MOST_SPEED ? MOST_SPEED / speed : 1;
  return [x * share, y, z * share];
}

function dot(one: Position, other: Position): number {
  return one[0] * other[0] + one[1] * other[1] + one[2] * other[2];
}

function rounded([x, y, z]: Position): Position {
  return [Math.fround(x), Math.fround(y), Math.fround(z)];
}
