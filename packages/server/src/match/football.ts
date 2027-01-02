import type { Blast } from "@rookmarch/shared/combat/firearm";
import {
  BALL_RADIUS,
  type Ball,
  ballOverSpot,
  burstBeside,
  MOST_STRAIN,
  stepBall,
} from "@rookmarch/shared/football/ball";
import type { FootballState, GoalNews } from "@rookmarch/shared/football/football-state";
import { goalAround } from "@rookmarch/shared/football/pitch";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Hull } from "@rookmarch/shared/movement/hulls";
import { Side } from "@rookmarch/shared/room-plan";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";

/** From when a bomb has gone off until the next one falls. Everybody who has lost their tank is back by then. */
export const PAUSE_TICKS = TICKS_PER_SECOND * 4;
/** The bomb falls from so high over the spot, in metres. */
const DROP_METRES = 28;

/** A bomb that nobody has hurt for so long calms down, by so much a tick. */
const CALM = { after: TICKS_PER_SECOND * 1.5, perTick: 5 / TICKS_PER_SECOND } as const;
/**
 * How much more the bomb takes than it would by itself, when a match begins and when it ends. A late one is so tough
 * that a match is decided by goals and not by who is blown up.
 */
const TOUGHNESS = { first: 1.1, last: 2.6 } as const;
/** Whoever touched the bomb so long ago has still scored, whoever else has touched it since. */
const CREDIT_TICKS = TICKS_PER_SECOND * 6;

/** Who has pushed the bomb, or shot at it. */
export type Toucher = { id: number; team: Team };
type Touch = Toucher & { tick: number };

export const FootballEventKind = { goal: 0, burst: 1, kickOff: 2 } as const;
export type FootballEventKind = (typeof FootballEventKind)[keyof typeof FootballEventKind];

/** What a tick of football has led to. The bomb goes off at `place`, and `by` is who touched it last. */
export type FootballEvent =
  | { kind: typeof FootballEventKind.goal; place: Position; by: Toucher | null; news: GoalNews }
  | { kind: typeof FootballEventKind.burst; place: Position; by: Toucher | null }
  /** Everybody goes back to where they began. */
  | { kind: typeof FootballEventKind.kickOff };

export type FootballMoment = {
  tick: number;
  hulls: readonly Hull[];
  /** Who drives a tank, null for nobody. */
  driverOf: (tankId: number) => Toucher | null;
  /** How much of the match is over, from 0 to 1. */
  progress: number;
  /** The result is shown, so the bomb only rolls about. */
  isOver: boolean;
};

/** One bomb after the other, and who pushes it into which goal. */
export class Football {
  /** By the sides of the map, the west first. */
  readonly #teams: readonly [west: Team, east: Team];
  #ball: Ball | null = ballOverSpot(DROP_METRES);
  #strain = 0;
  #toughness: number = TOUGHNESS.first;
  #hurtAt = 0;
  #nextAt = 0;
  #isKickOff = false;
  /** The newest last. */
  #touches: readonly Touch[] = [];

  constructor(teams: readonly [west: Team, east: Team]) {
    this.#teams = teams;
  }

  get state(): FootballState {
    return { ball: this.#ball, strain: this.#strain, nextAt: this.#nextAt };
  }

  /** Lets a tick pass. */
  step(moment: FootballMoment): FootballEvent | null {
    const { tick, hulls, driverOf, progress, isOver } = moment;
    this.#toughness = TOUGHNESS.first + (TOUGHNESS.last - TOUGHNESS.first) * progress;
    if (this.#ball === null) {
      return tick >= this.#nextAt && !isOver ? this.#drop() : null;
    }
    const { ball, blow, pushers } = stepBall(this.#ball, hulls);
    this.#ball = ball;
    for (const tankId of pushers) {
      this.#touch(driverOf(tankId), tick);
    }
    this.#suffer(blow, tick);
    if (isOver) {
      return null;
    }
    const by = this.#touches.at(-1) ?? null;
    if (this.#strain >= MOST_STRAIN) {
      this.#end(tick, false);
      return { kind: FootballEventKind.burst, place: ball.place, by };
    }
    const goal = goalAround(ball.place, BALL_RADIUS);
    if (goal !== null) {
      const [west, east] = this.#teams;
      const scoring = goal === Side.west ? east : west;
      const news = this.#goalFor(scoring, tick);
      this.#end(tick, true);
      return { kind: FootballEventKind.goal, place: ball.place, by, news };
    }
    return null;
  }

  /** Something has burst on the pitch. */
  feel(from: Position, { metres }: Blast, by: Toucher | null, tick: number): void {
    if (this.#ball === null) {
      return;
    }
    const { ball, blow } = burstBeside(this.#ball, from, metres);
    if (blow > 0) {
      this.#ball = ball;
      this.#touch(by, tick);
      this.#suffer(blow, tick);
    }
  }

  /** Whoever comes next may get the id of somebody who has left, and did not touch the bomb. */
  forget(id: number): void {
    this.#touches = this.#touches.filter((touch) => touch.id !== id);
  }

  /** Whoever pushed it in from their own side has scored, and else it is an own goal of whoever touched it last. */
  #goalFor(team: Team, tick: number): GoalNews {
    const scorer = this.#touches.findLast((touch) => touch.team === team && tick - touch.tick < CREDIT_TICKS);
    const last = this.#touches.at(-1);
    return scorer === undefined
      ? { team, scorerId: last?.id ?? null, isOwnGoal: last !== undefined && last.team !== team }
      : { team, scorerId: scorer.id, isOwnGoal: false };
  }

  #drop(): FootballEvent | null {
    this.#ball = ballOverSpot(DROP_METRES);
    this.#nextAt = 0;
    const isKickOff = this.#isKickOff;
    this.#isKickOff = false;
    return isKickOff ? { kind: FootballEventKind.kickOff } : null;
  }

  #end(tick: number, isGoal: boolean): void {
    this.#ball = null;
    this.#strain = 0;
    this.#nextAt = tick + PAUSE_TICKS;
    this.#isKickOff = isGoal;
    this.#touches = [];
  }

  /** Only the last touch of each team matters. */
  #touch(by: Toucher | null, tick: number): void {
    if (by !== null) {
      const { id, team } = by;
      this.#touches = [...this.#touches.filter((touch) => touch.team !== team), { id, team, tick }];
    }
  }

  #suffer(blow: number, tick: number): void {
    if (blow > 0) {
      this.#strain = Math.min(MOST_STRAIN, this.#strain + blow / this.#toughness);
      this.#hurtAt = tick;
    } else if (tick - this.#hurtAt > CALM.after) {
      this.#strain = Math.max(0, this.#strain - CALM.perTick);
    }
  }
}
