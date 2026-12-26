import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose } from "@rookmarch/shared/protocol/server-message";

import { PlaybackClock } from "../network/playback-clock.ts";

type Moment = { tick: number; poses: readonly PlayerPose[] };

/** Everyone else in the match, shown a little in the past so that they move smoothly. */
export class OtherPlayers {
  readonly #clock = new PlaybackClock();
  /** Oldest first. Only the first may lie before what is shown. */
  #moments: Moment[] = [];

  heard(tick: number, poses: readonly PlayerPose[], now: number): void {
    this.#clock.heard(tick, now);
    this.#moments.push({ tick, poses });
  }

  /** The tick at which the others are shown at `now`, with a fraction. 0 before any news. */
  tickAt(now: number): number {
    return this.#clock.tickAt(now) ?? 0;
  }

  posesAt(now: number): readonly PlayerPose[] {
    const tick = this.tickAt(now);
    this.#moments = this.#moments.slice(
      Math.max(
        0,
        this.#moments.findLastIndex((moment) => moment.tick <= tick),
      ),
    );
    const [from, to] = this.#moments;
    if (from === undefined || to === undefined) {
      return from?.poses ?? [];
    }
    const share = Math.max(0, (tick - from.tick) / (to.tick - from.tick));
    return to.poses.map((pose) => {
      const before = from.poses.find(({ id }) => id === pose.id);
      // Whoever comes back to life does so somewhere else.
      return before === undefined || before.isAlive !== pose.isAlive ? pose : between(before, pose, share);
    });
  }
}

function between(from: PlayerPose, to: PlayerPose, share: number): PlayerPose {
  const feet: Position = [
    mix(from.feet[0], to.feet[0], share),
    mix(from.feet[1], to.feet[1], share),
    mix(from.feet[2], to.feet[2], share),
  ];
  return {
    ...to,
    feet,
    yaw: from.yaw + shortestTurn(from.yaw, to.yaw) * share,
    pitch: mix(from.pitch, to.pitch, share),
  };
}

function mix(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

function shortestTurn(from: number, to: number): number {
  const turn = to - from;
  return turn - Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
}
