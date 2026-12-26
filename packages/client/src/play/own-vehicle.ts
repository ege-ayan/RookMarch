import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";

/** How quickly a correction is made up for: this share of it is left after a second. */
const EASING_LEFT_PER_SECOND = 1e-3;

const NO_LAG = { place: [0, 0, 0], yaw: 0 } as const;

type Placed = { place: Position; yaw: number };

/** How a kind of vehicle is shown between two ticks, and how many metres of a correction are eased at most. */
export type Travel<Shown> = { onWay: (from: Shown, to: Shown, share: number) => Shown; easedMetres: number };

/** The vehicle that this computer's player steers, moving smoothly between ticks. */
export class OwnVehicle<Shown extends Placed> {
  readonly #travel: Travel<Shown>;
  #before: Shown;
  /** How far the vehicle is still shown from where it belongs. */
  #lag: Placed = NO_LAG;

  constructor(travel: Travel<Shown>, vehicle: Shown) {
    this.#travel = travel;
    this.#before = vehicle;
  }

  /** `share` is how much of the current tick has passed. */
  at(vehicle: Shown, share: number): Shown {
    const shown = this.#travel.onWay(this.#before, vehicle, share);
    const [x, y, z] = shown.place;
    const { place, yaw } = this.#lag;
    return { ...shown, place: [x + place[0], y + place[1], z + place[2]], yaw: shown.yaw + yaw };
  }

  tick(before: Shown): void {
    this.#before = before;
  }

  ease(seconds: number): void {
    const left = EASING_LEFT_PER_SECOND ** seconds;
    const { place, yaw } = this.#lag;
    this.#lag = { place: [place[0] * left, place[1] * left, place[2] * left], yaw: yaw * left };
  }

  /** Goes on from what was `seen` to where the vehicle really is, which was at `before` a tick ago. */
  correct(seen: Shown, before: Shown, vehicle: Shown, share: number): void {
    this.#before = before;
    this.#lag = NO_LAG;
    const real = this.at(vehicle, share);
    const away = (axis: 0 | 1 | 2): number => seen.place[axis] - real.place[axis];
    const place: Position = [away(0), away(1), away(2)];
    // Anything further is a new place, so the vehicle goes there at once.
    if (Math.hypot(...place) <= this.#travel.easedMetres) {
      this.#lag = { place, yaw: shortestTurn(real.yaw, seen.yaw) };
    }
  }
}
