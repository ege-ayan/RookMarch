import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { TankState } from "@rookmarch/shared/vehicles/tank";
import type { Aimed } from "@rookmarch/shared/vehicles/turret";

import { onWay } from "./others.ts";

/** How quickly a correction is made up for: this share of it is left after a second. */
const EASING_LEFT_PER_SECOND = 1e-3;

/** A correction beyond this is a new place, so the tank goes there at once. */
const EASED_CORRECTION_METRES = 4;

const NO_LAG = { place: [0, 0, 0], yaw: 0 } as const;

/** The tank that this computer's player drives, moving smoothly between ticks. */
export class OwnTank {
  #before: TankState;
  /** How far the tank is still shown from where it belongs. */
  #lag: { place: Position; yaw: number } = NO_LAG;

  constructor(tank: TankState) {
    this.#before = tank;
  }

  /** `share` is how much of the current tick has passed. */
  at(tank: TankState, share: number): Aimed {
    const shown = onWay(this.#before, tank, share);
    const [x, y, z] = shown.place;
    const { place, yaw } = this.#lag;
    return { ...shown, place: [x + place[0], y + place[1], z + place[2]], yaw: shown.yaw + yaw };
  }

  tick(before: TankState): void {
    this.#before = before;
  }

  ease(seconds: number): void {
    const left = EASING_LEFT_PER_SECOND ** seconds;
    const { place, yaw } = this.#lag;
    this.#lag = { place: [place[0] * left, place[1] * left, place[2] * left], yaw: yaw * left };
  }

  /** Goes on from what was `seen` to where the tank really is, which was at `before` a tick ago. */
  correct(seen: Aimed, before: TankState, tank: TankState, share: number): void {
    this.#before = before;
    this.#lag = NO_LAG;
    const real = this.at(tank, share);
    const away = (axis: 0 | 1 | 2): number => seen.place[axis] - real.place[axis];
    const place: Position = [away(0), away(1), away(2)];
    if (Math.hypot(...place) <= EASED_CORRECTION_METRES) {
      this.#lag = { place, yaw: shortestTurn(real.yaw, seen.yaw) };
    }
  }
}
