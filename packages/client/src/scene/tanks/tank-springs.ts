import type { TankPose } from "@rookmarch/shared/protocol/poses";

import { type Driving, Suspension } from "./suspension.ts";

const STANDING: Driving = { speed: 0, turn: 0 };

/** The springs of all tanks. They move once a frame, before anything that rests on them is shown. */
export class TankSprings {
  readonly #springs = new Map<number, Suspension>();
  /** Shots that the springs have not felt yet, by tank. */
  readonly #kicks = new Map<number, number>();

  /** `strength` is 1 for a cannon. */
  fire(tankId: number, strength: number): void {
    this.#kicks.set(tankId, strength);
  }

  advance(tanks: readonly TankPose[], seconds: number): void {
    for (const { id, speed, turn, turretYaw, health } of tanks) {
      const springs = this.of(id);
      const kick = this.#kicks.get(id);
      if (kick !== undefined) {
        springs.fire(kick, turretYaw);
        this.#kicks.delete(id);
      }
      springs.advance(health === 0 ? STANDING : { speed, turn }, seconds);
    }
  }

  of(tankId: number): Suspension {
    const springs = this.#springs.get(tankId) ?? new Suspension();
    this.#springs.set(tankId, springs);
    return springs;
  }
}
