import type { Position } from "@rookmarch/shared/movement/collision";

import type { Viewpoint } from "../scene/world-view.ts";

/** How far the head is thrown about at most, in radians and in metres. */
const MOST = { radians: 0.05, metres: 0.12 } as const;
/** What is left of a tremor after a second. */
const LEFT_PER_SECOND = 0.045;
/** How quickly the head goes to and fro, in radians per second. No two of these go together. */
const RATES = [47, 39, 53, 31] as const;
/** A blast is felt this many metres away for each unit of its power. */
const METRES_PER_POWER = 5.5;

/** Shakes the eyes when something goes off nearby. What the player aims at does not move by it. */
export class Tremor {
  #strength = 0;
  #age = 0;

  /** `metres` is how far away something went off that breaks blocks with this power. */
  feel(power: number, metres: number): void {
    const near = Math.max(0, 1 - metres / (power * METRES_PER_POWER));
    this.jolt(near ** 1.5 * Math.min(1.3, 0.45 + power / 12));
  }

  /** `strength` is from 0 to 1. */
  jolt(strength: number): void {
    this.#strength = Math.min(1.3, Math.max(this.#strength, strength));
  }

  advance(seconds: number): void {
    this.#age += seconds;
    this.#strength *= LEFT_PER_SECOND ** seconds;
  }

  shaken(viewpoint: Viewpoint): Viewpoint {
    if (this.#strength < 0.01) {
      return viewpoint;
    }
    const [aside, over, right, up] = RATES.map((rate) => Math.sin(this.#age * rate) * this.#strength);
    const [x, y, z] = viewpoint.eyes;
    const eyes: Position = [
      x + Math.cos(viewpoint.yaw) * (right ?? 0) * MOST.metres,
      y + (up ?? 0) * MOST.metres,
      z - Math.sin(viewpoint.yaw) * (right ?? 0) * MOST.metres,
    ];
    const yaw = viewpoint.yaw + (aside ?? 0) * MOST.radians * 0.6;
    return { ...viewpoint, eyes, yaw, pitch: viewpoint.pitch + (over ?? 0) * MOST.radians };
  }
}
