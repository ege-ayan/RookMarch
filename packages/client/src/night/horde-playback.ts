import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { FallNews, ZombiePose } from "@rookmarch/shared/protocol/horde-messages";
import { placeBetween } from "@rookmarch/shared/world/raycast";

/** One that is this much further on in the next report came up somewhere else, in metres. */
const REPLACED_METRES = 4;

/** The dead as the server tells of them, shown a little in the past so that they move smoothly. */
export class HordePlayback {
  /** Oldest first. Only the first may lie before what is shown. */
  #moments: { tick: number; zombies: readonly ZombiePose[] }[] = [];
  /** Those of which the last moments do not know yet. */
  #falls: (FallNews & { isTold: boolean })[] = [];

  heard(tick: number, zombies: readonly ZombiePose[]): void {
    this.#moments.push({ tick, zombies });
  }

  fell(news: FallNews): void {
    this.#falls.push({ ...news, isTold: false });
  }

  forget(): void {
    this.#moments = [];
    this.#falls = [];
  }

  /** All that are up at a tick. Ticks must not go back. */
  at(tick: number): ZombiePose[] {
    const first = this.#moments.findLastIndex((moment) => moment.tick <= tick);
    this.#moments = this.#moments.slice(Math.max(0, first));
    const [from, to] = this.#moments;
    if (from === undefined) {
      return [];
    }
    this.#falls = this.#falls.filter((fall) => !fall.isTold || fall.tick >= from.tick);
    const isUp = ({ id }: ZombiePose): boolean =>
      !this.#falls.some((fall) => fall.zombieId === id && fall.tick <= tick);
    if (to === undefined) {
      return from.zombies.filter(isUp);
    }
    const share = Math.max(0, (tick - from.tick) / (to.tick - from.tick));
    const before = new Map(from.zombies.map((zombie) => [zombie.id, zombie]));
    const moving = to.zombies.map((zombie) => between(before.get(zombie.id), zombie, share));
    const known = new Set(to.zombies.map(({ id }) => id));
    // Whoever is missing from the next report falls on the way to it.
    return [...moving, ...from.zombies.filter(({ id }) => !known.has(id))].filter(isUp);
  }

  /** Those that have fallen up to a tick, each only once. */
  takeFalls(tick: number): FallNews[] {
    const due = this.#falls.filter((fall) => !fall.isTold && fall.tick <= tick);
    for (const fall of due) {
      fall.isTold = true;
    }
    return due;
  }
}

function between(from: ZombiePose | undefined, to: ZombiePose, share: number): ZombiePose {
  if (from === undefined || metresBetween(from.feet, to.feet) > REPLACED_METRES) {
    return to;
  }
  return {
    ...to,
    feet: placeBetween(from.feet, to.feet, share),
    yaw: from.yaw + shortestTurn(from.yaw, to.yaw) * share,
  };
}

function metresBetween(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
