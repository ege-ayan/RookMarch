import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { GRAVITY } from "@rookmarch/shared/combat/bullet";
import { idle } from "@rookmarch/shared/combat/soldier";
import { BALL_RADIUS, type Ball, MOST_STRAIN } from "@rookmarch/shared/football/ball";
import type { FootballState } from "@rookmarch/shared/football/football-state";
import { endOf, GOAL, goalOf, PITCH } from "@rookmarch/shared/football/pitch";
import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import { directionOf, lookAlong, shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { HULL } from "@rookmarch/shared/movement/hulls";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { type BotPlan, Difficulty, Side } from "@rookmarch/shared/room-plan";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { FOOTBALL_ENGINE } from "@rookmarch/shared/vehicles/engine";
import type { TankState } from "@rookmarch/shared/vehicles/tank";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { gunDirection, gunMount } from "@rookmarch/shared/vehicles/turret";

import type { Fighter } from "../match/fighter.ts";
import type { Random } from "./aim.ts";

export const Role = { striker: 0, second: 1, keeper: 2, wing: 3 } as const;
export type Role = (typeof Role)[keyof typeof Role];

/** What a bot sees of the match. `side` is its own. */
export type Game = FootballState & { tick: number; tanks: readonly TankPose[]; side: Side };
type Own = TankState & { id: number };

type Talent = {
  /** How far ahead of the bomb it drives, as a share of what would be right. */
  foresight: number;
  /** It rams the bomb no harder than this, in metres per second, as long as that is not worn out. */
  haste: number;
  /** It leaves a bomb alone that has taken so much. */
  patience: number;
  /** How far it aims beside the bomb at most, in radians. */
  unsteadiness: number;
  /** How long it waits at least after the gun is loaded, and by how much longer at most, in ticks. */
  pause: readonly [least: number, spread: number];
};

const TALENTS: Readonly<Record<Difficulty, Talent>> = {
  [Difficulty.recruit]: { foresight: 0.2, haste: 11.5, patience: 95, unsteadiness: 0.06, pause: [420, 600] },
  [Difficulty.regular]: { foresight: 0.6, haste: 10, patience: 72, unsteadiness: 0.035, pause: [260, 420] },
  [Difficulty.veteran]: { foresight: 0.9, haste: 9, patience: 68, unsteadiness: 0.02, pause: [140, 260] },
  [Difficulty.ace]: { foresight: 1, haste: 8.5, patience: 66, unsteadiness: 0.01, pause: [60, 140] },
};

/** From the middle of a tank to that of the bomb, when it touches it with its front. */
const TOUCH_METRES = HULL.halfLength + BALL_RADIUS;
/** It is behind the bomb when that lies so straight ahead of where it is to go. */
const ALIGNED = 0.8;
/** From here on it slows down if it would hit the bomb too hard. */
const BRAKING_METRES = TOUCH_METRES + 6;
/** From where it takes its run, and how near to the bomb its way may lead there, in metres from that. */
const RUN_UP = TOUCH_METRES + 3.5;
const DETOUR = TOUCH_METRES + 0.5;
/** How wide it drives around the bomb, and how far ahead of itself it looks then, in radians. */
const ROUND = { metres: TOUCH_METRES + 3, step: 0.9 } as const;
/** So near to a goal everything else is less important, in metres. */
const NEAR_GOAL = 20;
/** A worn bomb is left alone from so far. */
const SAFE_METRES = 17;

/** Radians. Within the first it goes straight on, and beyond the second it turns on the spot. */
const STEERING = { straight: 0.05, standing: 1.1 } as const;
/** It backs up to what is so near behind it, in metres. */
const REVERSE_METRES = 9;
const ARRIVED_METRES = 2.5;
/** A tank that wants to go on and cannot backs up for a while. */
const STUCK = { speed: 0.4, turn: 0.1, after: TICKS_PER_SECOND * 0.7, backs: TICKS_PER_SECOND * 0.9 } as const;

/** It shoots at the bomb from no further, in metres, and only when that sends it about where it should go. */
const RANGE = { least: 9, most: 62 } as const;
const GOOD_SHOT = { attack: 0.86, rescue: 0.35 } as const;
/** What a shell does to the bomb, more or less. */
const SHELL_STRAIN = 7;
/** Nobody of its team may be so near to the line of fire, in metres. */
const CLEAR_METRES = 3;

/** One who drives a tank after the bomb. */
export class Footballer {
  name: string;
  readonly fighter: Fighter;
  readonly plan: BotPlan;
  readonly #random: Random;
  readonly #talent: Talent;
  #role: Role = Role.wing;
  /** Tells those of the same role apart. */
  #number = 0;
  #stuckTicks = 0;
  #backsUntil = 0;
  #firesAt = 0;
  #error = 0;

  constructor(name: string, fighter: Fighter, { plan, random }: { plan: BotPlan; random: Random }) {
    this.name = name;
    this.fighter = fighter;
    this.plan = plan;
    this.#random = random;
    this.#talent = TALENTS[plan.difficulty];
  }

  get role(): Role {
    return this.#role;
  }

  play(role: Role, number: number): void {
    this.#role = role;
    this.#number = number;
  }

  /** What it does in the next tick. `own` is its tank, null while it waits for one. */
  think(game: Game, own: Own | null): PlayerInput {
    const still = idle(this.fighter.look, { isCrouched: false });
    if (own === null) {
      return still;
    }
    const keys = this.#drive(game, own);
    return { ...still, ...keys, ...this.#shoot(game, own) };
  }

  #drive(game: Game, own: Own): Pick<PlayerInput, "forward" | "right"> {
    if (game.tick < this.#backsUntil) {
      return { forward: -1, right: 0 };
    }
    const { place, isUrgent } = this.#wayPoint(game, own);
    const keys = steer(own, place, isUrgent);
    const isAsked = keys.forward !== 0 || keys.right !== 0;
    const isStuck = isAsked && Math.abs(own.speed) < STUCK.speed && Math.abs(own.turn) < STUCK.turn;
    this.#stuckTicks = isStuck ? this.#stuckTicks + 1 : 0;
    if (this.#stuckTicks > STUCK.after) {
      this.#stuckTicks = 0;
      this.#backsUntil = game.tick + STUCK.backs;
    }
    const isTooHasty = game.ball !== null && this.#isTooHasty(game, own, game.ball);
    return isTooHasty && keys.forward > 0 ? { ...keys, forward: 0 } : keys;
  }

  /** Where it drives now. On its way to the bomb it does not slow down. */
  #wayPoint(game: Game, own: Own): { place: FlatPlace; isUrgent: boolean } {
    const { ball, side } = game;
    if (ball === null) {
      return { place: this.#post(side, PITCH.middle), isUrgent: false };
    }
    const metres = Math.hypot(ball.place[0] - own.place[0], ball.place[2] - own.place[2]);
    const seconds = Math.min(1.6, Math.max(0, metres - TOUCH_METRES) / FOOTBALL_ENGINE.speed) * this.#talent.foresight;
    const bomb = aheadOf(ball, seconds);
    switch (this.#role) {
      case Role.striker:
        return { place: this.#chase(game, own, bomb), isUrgent: true };
      case Role.keeper: {
        const isComing = metres < NEAR_GOAL && isNearGoal(bomb, side);
        return isComing
          ? { place: this.#chase(game, own, bomb), isUrgent: true }
          : { place: guard(side, bomb), isUrgent: false };
      }
      case Role.second:
      case Role.wing:
        return { place: this.#post(side, bomb), isUrgent: false };
    }
  }

  /** Behind the bomb and on through it, or around it first. */
  #chase({ side, strain }: Game, own: Own, bomb: FlatPlace): FlatPlace {
    const from: FlatPlace = [own.place[0], own.place[2]];
    const wanted = unit(bomb, aimOf(side, bomb));
    if (strain > this.#talent.patience && !isNearGoal(bomb, otherSide(side))) {
      return onPitch([bomb[0] - wanted[0] * SAFE_METRES, bomb[1] - wanted[1] * SAFE_METRES]);
    }
    // Beside a wall it pushes from where it still has room.
    const behind = onPitch([bomb[0] - wanted[0] * RUN_UP, bomb[1] - wanted[1] * RUN_UP]);
    const way = unit(behind, bomb);
    const towards = unit(from, bomb);
    if (towards[0] * way[0] + towards[1] * way[1] > ALIGNED) {
      return [bomb[0] - way[0] * BALL_RADIUS, bomb[1] - way[1] * BALL_RADIUS];
    }
    return metresToLine(from, behind, bomb) < DETOUR ? around(bomb, from, behind) : behind;
  }

  /** Between the bomb and the own goal, each on a side of their own. */
  #post(side: Side, [x, z]: FlatPlace): FlatPlace {
    const end = endOf(side);
    const isSecond = this.#role === Role.second;
    const [, middle] = PITCH.middle;
    const wing = this.#number % 2 === 0 ? 15 : -15;
    const [back, aside] = isSecond ? [15, 0] : [20, wing];
    return onPitch([x + end * back, middle + (z - middle) * 0.6 + aside]);
  }

  /** Whether it would hit the bomb harder than that can take. */
  #isTooHasty({ strain, side }: Game, own: Own, { place, velocity }: Ball): boolean {
    const [aheadX, , aheadZ] = directionOf(own.yaw, 0);
    const [x, z] = [place[0] - own.place[0], place[2] - own.place[2]];
    const metres = Math.hypot(x, z);
    const isAhead = (x * aheadX + z * aheadZ) / Math.max(1, metres) > 0.75;
    if (!isAhead || metres > BRAKING_METRES || isNearGoal([place[0], place[2]], otherSide(side))) {
      return false;
    }
    const closing = own.speed - (velocity[0] * aheadX + velocity[2] * aheadZ);
    const allowed = this.#talent.haste * (1 - 0.35 * (strain / MOST_STRAIN));
    return closing > allowed;
  }

  #shoot(game: Game, own: Own): Partial<PlayerInput> {
    const { ball, tick, tanks, side, strain } = game;
    const { gun } = tankTraits(own);
    if (ball === null || gun === null) {
      this.#holdFire(tick);
      return lookAt(own, [PITCH.middle[0], PITCH.floor + 2, PITCH.middle[1]]);
    }
    const mount = gunMount(own);
    const metres = Math.hypot(ball.place[0] - mount[0], ball.place[2] - mount[2]);
    const { muzzleSpeed } = ARSENAL[gun];
    const [x, z] = aheadOf(ball, metres / muzzleSpeed);
    const aim = lookAt(own, [x, ball.place[1], z]);
    const drop = (metres * GRAVITY) / (2 * muzzleSpeed ** 2);
    const look = { yaw: aim.yaw + this.#error, pitch: aim.pitch + drop };
    if (own.gun.rounds === 0 || own.gun.reloadTicks > 0) {
      this.#holdFire(tick);
      return look;
    }
    const isRescue = isNearGoal([x, z], side);
    const towards = unit([mount[0], mount[2]], [x, z]);
    const way = isRescue ? ([-endOf(side), 0] as const) : unit([x, z], aimOf(side, [x, z]));
    const isGood = towards[0] * way[0] + towards[1] * way[1] > (isRescue ? GOOD_SHOT.rescue : GOOD_SHOT.attack);
    const canTakeIt = isRescue || strain + SHELL_STRAIN < this.#talent.patience;
    const isLow = ball.place[1] < PITCH.floor + BALL_RADIUS * 2;
    const isInReach = isLow && metres > RANGE.least && metres < RANGE.most;
    const isReady = tick >= this.#firesAt && isGood && canTakeIt && isInReach;
    return { ...look, fire: isReady && isOnTarget(own, look, metres) && isClear(own, tanks, [x, z]) };
  }

  /** It takes its time for the next shot, and aims anew. */
  #holdFire(tick: number): void {
    const [least, spread] = this.#talent.pause;
    this.#firesAt = tick + least + this.#random() * spread;
    this.#error = (this.#random() * 2 - 1) * this.#talent.unsteadiness;
  }
}

function otherSide(side: Side): Side {
  return side === Side.west ? Side.east : Side.west;
}

/** Into the goal of the others, but from beside the goal to its near post first. */
function aimOf(side: Side, [, z]: FlatPlace): FlatPlace {
  const [x, , middle] = goalOf(otherSide(side));
  const aside = Math.max(-1, Math.min(1, (z - middle) / GOAL.halfWidth)) * (GOAL.halfWidth - BALL_RADIUS * 2);
  return [x, middle + aside * 0.5];
}

/** In the mouth of the own goal, where the bomb would come. */
function guard(side: Side, [, z]: FlatPlace): FlatPlace {
  const [x, , middle] = goalOf(side);
  const aside = Math.max(-1, Math.min(1, (z - middle) / PITCH.halfWidth));
  return [x - endOf(side) * 4.5, middle + aside * (GOAL.halfWidth - 2)];
}

function isNearGoal([x, z]: FlatPlace, side: Side): boolean {
  const goal = goalOf(side);
  return Math.hypot(x - goal[0], z - goal[2]) < NEAR_GOAL;
}

/** Where the bomb will be if nobody touches it. */
function aheadOf({ place, velocity }: Ball, seconds: number): FlatPlace {
  return onPitch([place[0] + velocity[0] * seconds, place[2] + velocity[2] * seconds]);
}

function onPitch([x, z]: FlatPlace): FlatPlace {
  const [middleX, middleZ] = PITCH.middle;
  const [halfX, halfZ] = [PITCH.halfLength - 2, PITCH.halfWidth - 2];
  return [
    middleX + Math.max(-halfX, Math.min(halfX, x - middleX)),
    middleZ + Math.max(-halfZ, Math.min(halfZ, z - middleZ)),
  ];
}

function isOffPitch(place: FlatPlace): boolean {
  const [x, z] = onPitch(place);
  return x !== place[0] || z !== place[1];
}

function unit(from: FlatPlace, to: FlatPlace): readonly [x: number, z: number] {
  const [x, z] = [to[0] - from[0], to[1] - from[1]];
  const metres = Math.max(0.001, Math.hypot(x, z));
  return [x / metres, z / metres];
}

/** How far a place is from the straight way between two others. */
function metresToLine(from: FlatPlace, to: FlatPlace, [x, z]: FlatPlace): number {
  const [alongX, alongZ] = [to[0] - from[0], to[1] - from[1]];
  const square = Math.max(0.001, alongX ** 2 + alongZ ** 2);
  const share = Math.max(0, Math.min(1, ((x - from[0]) * alongX + (z - from[1]) * alongZ) / square));
  return Math.hypot(x - from[0] - alongX * share, z - from[1] - alongZ * share);
}

/** The next place on a circle around the bomb, the shorter way to behind it unless a wall is there. */
function around(bomb: FlatPlace, from: FlatPlace, behind: FlatPlace): FlatPlace {
  const angleOf = ([x, z]: FlatPlace): number => Math.atan2(z - bomb[1], x - bomb[0]);
  const start = angleOf(from);
  const turn = shortestTurn(start, angleOf(behind));
  const step = Math.min(Math.abs(turn), ROUND.step) * Math.sign(turn);
  const at = (angle: number): FlatPlace => [
    bomb[0] + Math.cos(angle) * ROUND.metres,
    bomb[1] + Math.sin(angle) * ROUND.metres,
  ];
  const [short, long] = [at(start + step), at(start - step)];
  return isOffPitch(short) && !isOffPitch(long) ? long : onPitch(short);
}

/** The keys that bring a tank there. */
function steer(own: Own, place: FlatPlace, isUrgent: boolean): Pick<PlayerInput, "forward" | "right"> {
  const [x, z] = [place[0] - own.place[0], place[1] - own.place[2]];
  const metres = Math.hypot(x, z);
  if (!isUrgent && metres < ARRIVED_METRES) {
    return { forward: 0, right: 0 };
  }
  const ahead = shortestTurn(own.yaw, lookAlong([x, 0, z]).yaw);
  const isBackwards = !isUrgent && Math.abs(ahead) > Math.PI / 2 && metres < REVERSE_METRES;
  const turn = isBackwards ? shortestTurn(0, ahead + Math.PI) : ahead;
  // What the tracks still turn on by themselves counts as well.
  const left = turn - own.turn * 0.12;
  const right = Math.abs(left) < STEERING.straight ? 0 : -Math.sign(left);
  if (Math.abs(turn) > STEERING.standing) {
    return { right, forward: 0 };
  }
  return { right, forward: isBackwards ? -1 : 1 };
}

/** The look that points the gun there. */
function lookAt(own: Own, [x, y, z]: Position): { yaw: number; pitch: number } {
  const mount = gunMount(own);
  return lookAlong([x - mount[0], y - mount[1], z - mount[2]]);
}

/** Whether the turret has come round far enough for the shell to hit the bomb. */
function isOnTarget(own: Own, look: { yaw: number; pitch: number }, metres: number): boolean {
  const gun = lookAlong(gunDirection(own));
  const allowed = (BALL_RADIUS * 0.45) / metres;
  return Math.abs(shortestTurn(gun.yaw, look.yaw)) < allowed && Math.abs(gun.pitch - look.pitch) < allowed;
}

/** Whether no other tank stands between it and the bomb. */
function isClear(own: Own, tanks: readonly TankPose[], bomb: FlatPlace): boolean {
  const from: FlatPlace = [own.place[0], own.place[2]];
  return tanks.every(({ id, place }) => id === own.id || metresToLine(from, bomb, [place[0], place[2]]) > CLEAR_METRES);
}
