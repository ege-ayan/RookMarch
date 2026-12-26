import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose, TankPose } from "@rookmarch/shared/protocol/poses";

import { PlaybackClock } from "../network/playback-clock.ts";

/** What the server told of one tick. */
export type Report = { poses: readonly PlayerPose[]; tanks: readonly TankPose[] };

/** A tank that is this much further on in the next report is a new one. */
const REPLACED_METRES = 3;

/** Everyone else in the match and all tanks, shown a little in the past so that they move smoothly. */
export class Others {
  readonly #clock = new PlaybackClock();
  /** Oldest first. Only the first may lie before what is shown. */
  #moments: (Report & { tick: number })[] = [];

  heard(tick: number, { poses, tanks }: Report, now: number): void {
    this.#clock.heard(tick, now);
    this.#moments.push({ tick, poses, tanks });
  }

  /** The tick that is shown at `now`, with a fraction. 0 before any news. */
  tickAt(now: number): number {
    return this.#clock.tickAt(now) ?? 0;
  }

  at(now: number): Report {
    const tick = this.tickAt(now);
    this.#moments = this.#moments.slice(
      Math.max(
        0,
        this.#moments.findLastIndex((moment) => moment.tick <= tick),
      ),
    );
    const [from, to] = this.#moments;
    if (from === undefined || to === undefined) {
      return from ?? { poses: [], tanks: [] };
    }
    const share = Math.max(0, (tick - from.tick) / (to.tick - from.tick));
    return {
      poses: to.poses.map((pose) =>
        playerBetween(
          from.poses.find(({ id }) => id === pose.id),
          pose,
          share,
        ),
      ),
      tanks: to.tanks.map((tank) =>
        tankBetween(
          from.tanks.find(({ id }) => id === tank.id),
          tank,
          share,
        ),
      ),
    };
  }
}

/** Whoever comes back to life does so somewhere else. */
function playerBetween(from: PlayerPose | undefined, to: PlayerPose, share: number): PlayerPose {
  if (from === undefined || from.isAlive !== to.isAlive) {
    return to;
  }
  return {
    ...to,
    feet: placeOnWay(from.feet, to.feet, share),
    yaw: turnedOnWay(from.yaw, to.yaw, share),
    pitch: turnedOnWay(from.pitch, to.pitch, share),
  };
}

function tankBetween(from: TankPose | undefined, to: TankPose, share: number): TankPose {
  if (from === undefined || Math.hypot(from.place[0] - to.place[0], from.place[2] - to.place[2]) > REPLACED_METRES) {
    return to;
  }
  return { ...to, ...onWay(from, to, share) };
}

type Moving = Pick<TankPose, "place" | "yaw" | "pitch" | "roll" | "turretYaw" | "gunPitch">;

/** How a tank stands at a share of the way from one moment to another. */
export function onWay(from: Moving, to: Moving, share: number): Moving {
  return {
    place: placeOnWay(from.place, to.place, share),
    yaw: turnedOnWay(from.yaw, to.yaw, share),
    pitch: turnedOnWay(from.pitch, to.pitch, share),
    roll: turnedOnWay(from.roll, to.roll, share),
    turretYaw: turnedOnWay(from.turretYaw, to.turretYaw, share),
    gunPitch: turnedOnWay(from.gunPitch, to.gunPitch, share),
  };
}

function placeOnWay(from: Position, to: Position, share: number): Position {
  const at = (axis: 0 | 1 | 2): number => from[axis] + (to[axis] - from[axis]) * share;
  return [at(0), at(1), at(2)];
}

function turnedOnWay(from: number, to: number, share: number): number {
  return from + shortestTurn(from, to) * share;
}
