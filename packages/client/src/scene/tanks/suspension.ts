import { MathUtils } from "three";

import { Spring } from "../spring.ts";

/** How a tank moves: metres per second ahead, and radians per second to the left. */
export type Driving = { speed: number; turn: number };

/** From the middle of a tank to the middle of each track, in metres. */
const TO_TRACK = 1.2;
const SPEED_LEFT_PER_SECOND = 1e-3;
/** Radians that the hull leans for each metre per second, per second, and at most. */
const PITCH = { perAcceleration: 0.013, most: 0.055 } as const;
/** Radians that it leans out of a bend, for each metre per second and radian per second. */
const ROLL_PER_TURN = 0.0075;
/** How hard a shot throws the hull back, in radians per second. */
const SHOT = 0.62;
/** Uneven ground, felt by the metre. */
const RUMBLE = { pitch: 0.0035, roll: 0.0028, metres: 0.012, fullSpeed: 5 } as const;

/** How the hull stands on its tracks: metres up, and radians that its nose is up and that it leans to the left. */
export type Sway = { lift: number; pitch: number; roll: number };

/** The springs of one tank, and how far its tracks have run. */
export class Suspension implements Sway {
  /** In metres, for the left and the right track. */
  readonly rolled = { left: 0, right: 0 };
  pitch = 0;
  roll = 0;
  lift = 0;
  readonly #pitch = new Spring(1.35, 0.3);
  readonly #roll = new Spring(1.5, 0.35);
  #speed = 0;

  /** `turretYaw` is where the gun points, in radians to the left of ahead. */
  fire(strength: number, turretYaw: number): void {
    this.#pitch.push(Math.cos(turretYaw) * SHOT * strength);
    this.#roll.push(-Math.sin(turretYaw) * SHOT * 0.7 * strength);
  }

  advance({ speed, turn }: Driving, seconds: number): void {
    if (seconds <= 0) {
      return;
    }
    const before = this.#speed;
    this.#speed = speed + (before - speed) * SPEED_LEFT_PER_SECOND ** seconds;
    const acceleration = (this.#speed - before) / seconds;
    this.rolled.left += (this.#speed - turn * TO_TRACK) * seconds;
    this.rolled.right += (this.#speed + turn * TO_TRACK) * seconds;
    const way = (this.rolled.left + this.rolled.right) / 2;
    const rough = Math.min(1, Math.abs(this.#speed) / RUMBLE.fullSpeed);
    const lean = MathUtils.clamp(acceleration * PITCH.perAcceleration, -PITCH.most, PITCH.most);
    this.pitch =
      this.#pitch.advance(lean, seconds) + (Math.sin(way * 3.1) + Math.sin(way * 7.3)) * RUMBLE.pitch * rough;
    this.roll =
      this.#roll.advance(-this.#speed * turn * ROLL_PER_TURN, seconds) +
      (Math.sin(way * 2.3) + Math.sin(way * 5.9)) * RUMBLE.roll * rough;
    this.lift = Math.sin(way * 4.7) * RUMBLE.metres * rough;
  }
}
