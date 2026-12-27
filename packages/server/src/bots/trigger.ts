import { ARSENAL, type Weapon } from "@rookmarch/shared/combat/arsenal";

import type { Random } from "./aim.ts";

/** From here on, in metres, automatic weapons fire short bursts. */
const BURST_METRES = 18;

/** It stands still this long before it fires again. */
const STEADYING_TICKS = 16;

/** Whoever fires at the sky does so in short salvos: this long, and this often at best, in ticks. */
const SALVO = { lasts: 34, every: 140 } as const;

/** A bot's finger, which does not fire as fast as a weapon can. */
export class Trigger {
  /** How long it waits between two shots or bursts, against someone who is used to it. */
  readonly #pause: number;
  readonly #random: Random;
  /** The burst goes on until the first tick, and the next one starts at the second. */
  #until = 0;
  #next = 0;

  constructor(pause: number, random: Random) {
    this.#pause = pause;
    this.#random = random;
  }

  /** Whether it is between two bursts, and has time to move. */
  isResting(tick: number): boolean {
    return tick >= this.#until && tick < this.#next - STEADYING_TICKS;
  }

  /** Whether to fire at an aircraft in this tick. Without the pauses nobody could stay in the air for long, least of all above aces. */
  pullAtSky(tick: number): boolean {
    return tick % Math.round(SALVO.every * Math.max(1, this.#pause)) < SALVO.lasts;
  }

  /** Whether to hold the trigger in this tick, for someone who has a target in their sights. */
  pull(weapon: Weapon, metres: number, tick: number): boolean {
    if (tick < this.#until) {
      return true;
    }
    if (tick < this.#next) {
      return false;
    }
    const { isAutomatic, ticksPerShot } = ARSENAL[weapon];
    if (!isAutomatic) {
      // A tick to pull it, and time to come back to the target.
      this.#until = tick + 1;
      this.#next = tick + ticksPerShot + (14 + this.#random() * 30) * this.#pause;
      return true;
    }
    const shots = metres < BURST_METRES ? 4 + this.#random() * 6 : 3 + this.#random() * 3;
    this.#until = tick + shots * ticksPerShot;
    this.#next = this.#until + (20 + this.#random() * 34) * this.#pause;
    return true;
  }
}
