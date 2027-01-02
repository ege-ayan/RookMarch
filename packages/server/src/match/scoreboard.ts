import type { Title } from "@rookmarch/shared/honours";
import { type RoomSettings, USUAL_LENGTH } from "@rookmarch/shared/room-plan";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { INTERMISSION_TICKS, leaderOf, type Score, type Standings } from "@rookmarch/shared/standings";
import { Team } from "@rookmarch/shared/team";

import type { Fighter } from "./fighter.ts";

export type MatchLength = Pick<RoomSettings, "matchMinutes" | "pointsToWin">;

type Side = Pick<Fighter, "id" | "team">;

const POINTLESS: Readonly<Record<Team, number>> = { [Team.allies]: 0, [Team.axis]: 0, [Team.comintern]: 0 };

/** Keeps the score and the time of one match after the other. */
export class Scoreboard {
  #isOver = false;
  #ticks = ticksIn(USUAL_LENGTH.matchMinutes);
  #goal: number = USUAL_LENGTH.pointsToWin;
  #endsAt = this.#ticks;
  #points = { ...POINTLESS };
  /** Goes on until `finish` ends it, whatever the time and the points. */
  isEndless = false;
  /** Teams earn nothing by what their people do, but only what `grant` gives them. */
  isByGrants = false;
  readonly #scores = new Map<number, Score>();
  #standings: Standings | null = null;

  /** The very same object until something changes. */
  get standings(): Standings {
    this.#standings ??= {
      isOver: this.#isOver,
      endsAt: this.isEndless && !this.#isOver ? 0 : this.#endsAt,
      points: this.#points,
      goal: this.#goal,
      scores: Array.from(this.#scores.values()),
    };
    return this.#standings;
  }

  /** Has to be said before a match begins. */
  limit({ matchMinutes, pointsToWin }: MatchLength): void {
    this.#ticks = ticksIn(matchMinutes);
    this.#endsAt = this.#ticks;
    this.#goal = pointsToWin;
    this.#standings = null;
  }

  add(playerId: number): void {
    this.#scores.set(playerId, { playerId, points: 0, kills: 0, deaths: 0, title: null });
    this.#standings = null;
  }

  /** What a player has done for their team stays with it. */
  remove(playerId: number): void {
    this.#scores.delete(playerId);
    this.#standings = null;
  }

  /** A death counts as a kill for whoever caused it, but not for the one who died or their friends. */
  kill(killer: Side | undefined, victim: Side): void {
    this.#change(victim.id, ({ deaths }) => ({ deaths: deaths + 1 }));
    if (killer !== undefined && killer.team !== victim.team) {
      this.#change(killer.id, ({ kills }) => ({ kills: kills + 1 }));
      this.award(killer, 1);
    }
  }

  /** Counts one of the dead of a night. */
  slay(id: number): void {
    this.#change(id, ({ kills, points }) => ({ kills: kills + 1, points: points + 1 }));
  }

  /** For a deed. */
  award({ id, team }: Side, points: number): void {
    if (!this.isByGrants) {
      this.grant(team, points);
    }
    this.credit(id, points);
  }

  /** For a deed that only counts for whoever has done it. */
  credit(id: number, points: number): void {
    this.#change(id, (score) => ({ points: score.points + points }));
  }

  /** From now on they are known as this. */
  entitle(id: number, title: Title): void {
    this.#change(id, () => ({ title }));
  }

  /** For a team as a whole. */
  grant(team: Team, points: number): void {
    if (!this.#isOver) {
      this.#points = { ...this.#points, [team]: this.#points[team] + points };
      this.#standings = null;
    }
  }

  /** Ends the match when it is decided. True when the result has been shown for long enough. */
  advance(tick: number): boolean {
    const isDecided = Math.max(...Object.values(this.#points)) >= this.#goal && leaderOf(this.standings) !== null;
    if (!(this.#isOver || this.isEndless) && (isDecided || tick >= this.#endsAt)) {
      this.finish(tick);
      return false;
    }
    return this.#isOver && tick >= this.#endsAt;
  }

  /** How much of its time the match has lasted, from 0 to 1. */
  progress(tick: number): number {
    return this.#isOver ? 1 : Math.min(1, Math.max(0, 1 - (this.#endsAt - tick) / this.#ticks));
  }

  finish(tick: number): void {
    this.#isOver = true;
    this.#endsAt = tick + INTERMISSION_TICKS;
    this.#standings = null;
  }

  restart(tick: number): void {
    this.#isOver = false;
    this.#endsAt = tick + this.#ticks;
    this.#points = { ...POINTLESS };
    for (const playerId of this.#scores.keys()) {
      this.add(playerId);
    }
  }

  #change(playerId: number, changed: (score: Score) => Partial<Score>): void {
    const score = this.#scores.get(playerId);
    if (score !== undefined && !this.#isOver) {
      this.#scores.set(playerId, { ...score, ...changed(score) });
      this.#standings = null;
    }
  }
}

function ticksIn(minutes: number): number {
  return minutes * 60 * TICKS_PER_SECOND;
}
