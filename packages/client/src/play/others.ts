import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlanePose, PlayerPose, TankPose } from "@rookmarch/shared/protocol/poses";
import type { Airborne } from "@rookmarch/shared/vehicles/airframe";
import type { Aimed } from "@rookmarch/shared/vehicles/turret";

import { PlaybackClock } from "../network/playback-clock.ts";
import { type BallessScenery, NOTHING_SHOWN } from "./scenery.ts";

/** Whoever or whatever is this much further on in the next report has not travelled there. */
const REPLACED_METRES = { player: 12, tank: 3, plane: 60 } as const;

/** Everyone else in the match and all vehicles, shown a little in the past so that they move smoothly. */
export class Others {
  readonly #clock = new PlaybackClock();
  /** Oldest first. Only the first may lie before what is shown. */
  #moments: (BallessScenery & { tick: number })[] = [];

  heard(tick: number, scenery: BallessScenery, now: number): void {
    this.#clock.heard(tick, now);
    this.#moments.push({ ...scenery, tick });
  }

  /** The tick that is shown at `now`, with a fraction. 0 before any news. */
  tickAt(now: number): number {
    return this.#clock.tickAt(now) ?? 0;
  }

  at(now: number): BallessScenery {
    const tick = this.tickAt(now);
    this.#moments = this.#moments.slice(
      Math.max(
        0,
        this.#moments.findLastIndex((moment) => moment.tick <= tick),
      ),
    );
    const [from, to] = this.#moments;
    if (from === undefined || to === undefined) {
      return from ?? NOTHING_SHOWN;
    }
    const share = Math.max(0, (tick - from.tick) / (to.tick - from.tick));
    return {
      poses: allBetween(from.poses, to.poses, share, playerBetween),
      tanks: allBetween(from.tanks, to.tanks, share, tankBetween),
      planes: allBetween(from.planes, to.planes, share, planeBetween),
      guns: to.guns,
      crates: to.crates,
    };
  }
}

function allBetween<Pose extends { id: number }>(
  from: readonly Pose[],
  to: readonly Pose[],
  share: number,
  between: (from: Pose | undefined, to: Pose, share: number) => Pose,
): Pose[] {
  return to.map((pose) =>
    between(
      from.find(({ id }) => id === pose.id),
      pose,
      share,
    ),
  );
}

/** Whoever comes back to life or gets into an aircraft does so somewhere else. */
function playerBetween(from: PlayerPose | undefined, to: PlayerPose, share: number): PlayerPose {
  const isMoved = from !== undefined && distance(from.feet, to.feet) > REPLACED_METRES.player;
  if (from === undefined || from.isAlive !== to.isAlive || isMoved) {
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
  const isNew = from === undefined || distance(from.place, to.place) > REPLACED_METRES.tank;
  return isNew ? to : { ...to, ...tankOnWay(from, to, share) };
}

function planeBetween(from: PlanePose | undefined, to: PlanePose, share: number): PlanePose {
  const isNew = from === undefined || distance(from.place, to.place) > REPLACED_METRES.plane;
  return isNew ? to : { ...to, ...planeOnWay(from, to, share) };
}

/** How a tank stands at a share of the way from one moment to another. */
export function tankOnWay(from: Aimed, to: Aimed, share: number): Aimed {
  return {
    kind: to.kind,
    make: to.make,
    ...planeOnWay(from, to, share),
    turretYaw: turnedOnWay(from.turretYaw, to.turretYaw, share),
    gunPitch: turnedOnWay(from.gunPitch, to.gunPitch, share),
  };
}

/** How an aircraft flies at a share of the way from one moment to another. */
export function planeOnWay(from: Airborne, to: Airborne, share: number): Airborne {
  return {
    place: placeOnWay(from.place, to.place, share),
    yaw: turnedOnWay(from.yaw, to.yaw, share),
    pitch: turnedOnWay(from.pitch, to.pitch, share),
    roll: turnedOnWay(from.roll, to.roll, share),
  };
}

function distance(from: Position, to: Position): number {
  return Math.hypot(from[0] - to[0], from[1] - to[1], from[2] - to[2]);
}

function placeOnWay(from: Position, to: Position, share: number): Position {
  const at = (axis: 0 | 1 | 2): number => from[axis] + (to[axis] - from[axis]) * share;
  return [at(0), at(1), at(2)];
}

function turnedOnWay(from: number, to: number, share: number): number {
  return from + shortestTurn(from, to) * share;
}
