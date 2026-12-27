import { ARSENAL, type Weapon } from "@rookmarch/shared/combat/arsenal";
import { GRAVITY } from "@rookmarch/shared/combat/bullet";
import { lookAlong, shortestTurn, wrapped } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";

import { metresBetween } from "./scene.ts";

export type Look = { yaw: number; pitch: number };
export type Random = () => number;

/** The share of the way to where they want to look that a bot turns in a tick, and the most in radians. */
const TURN_SHARE = 0.22;
const MOST_TURN = 0.11;

/** A hand drifts to somewhere else about this often. */
const DRIFT_TICKS = 16;
const DRIFT_SHARE = 0.12;
/** It drifts less up and down than aside, or too many shots would hit a head. */
const RISE_SHARE = 0.4;
/** How much worse the first shots at someone are, and how soon that is halved, in ticks. */
const FLURRY = { factor: 3, halvedIn: 24 } as const;

/** How far a hand drifts, in radians, and how fast it turns against one that is used to it. */
export type Hand = { unsteadiness: number; turning: number };

/** Where a bot looks. It turns like a hand moves a mouse: not at once, and never quite to the point. */
export class Aim {
  #look: Look;
  readonly #random: Random;
  /** Radians. */
  readonly #unsteadiness: number;
  readonly #turning: number;
  #drift: Look = { yaw: 0, pitch: 0 };
  #driftsTo: Look = { yaw: 0, pitch: 0 };
  #ticks = 0;

  constructor(look: Look, { unsteadiness, turning }: Hand, random: Random) {
    this.#look = look;
    this.#unsteadiness = unsteadiness;
    this.#turning = turning;
    this.#random = random;
  }

  get look(): Look {
    return this.#look;
  }

  /** Looks that way at once, as after coming back. */
  reset(look: Look): void {
    this.#look = look;
  }

  /** Turns towards a look. `practice` is for how many ticks it has been the same target. */
  turnTo({ yaw, pitch }: Look, practice: number): void {
    this.#sway(practice);
    this.#look = {
      yaw: wrapped(this.#look.yaw + this.#turnOf(shortestTurn(this.#look.yaw, yaw + this.#drift.yaw))),
      pitch: this.#look.pitch + this.#turnOf(pitch + this.#drift.pitch - this.#look.pitch),
    };
  }

  isWithin({ yaw, pitch }: Look, radians: number): boolean {
    return Math.hypot(shortestTurn(this.#look.yaw, yaw), pitch - this.#look.pitch) < radians;
  }

  #sway(practice: number): void {
    this.#ticks += 1;
    if (this.#ticks % DRIFT_TICKS === 0) {
      const reach = this.#unsteadiness * (1 + FLURRY.factor * 0.5 ** (practice / FLURRY.halvedIn));
      this.#driftsTo = { yaw: this.#aside() * reach, pitch: this.#aside() * reach * RISE_SHARE };
    }
    this.#drift = {
      yaw: this.#drift.yaw + (this.#driftsTo.yaw - this.#drift.yaw) * DRIFT_SHARE,
      pitch: this.#drift.pitch + (this.#driftsTo.pitch - this.#drift.pitch) * DRIFT_SHARE,
    };
  }

  #turnOf(missing: number): number {
    return Math.sign(missing) * Math.min(MOST_TURN, Math.abs(missing) * TURN_SHARE) * this.#turning;
  }

  #aside(): number {
    return this.#random() * 2 - 1;
  }
}

/** Where to look to hit something that moves on as it does now. */
export function lookToHit(weapon: Weapon, eyes: Position, target: Position, velocity: Position): Look {
  const seconds = metresBetween(eyes, target) / ARSENAL[weapon].muzzleSpeed;
  const drop = (GRAVITY * seconds ** 2) / 2;
  return lookAlong([
    target[0] + velocity[0] * seconds - eyes[0],
    target[1] + velocity[1] * seconds + drop - eyes[1],
    target[2] + velocity[2] * seconds - eyes[2],
  ]);
}
