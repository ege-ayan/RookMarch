import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Leg, Routes } from "./routes.ts";

/** The way ahead is looked up this often. */
const LEG_TICKS = 5;
/** Who has come less far than this in a second is stuck. */
const LEAST_PROGRESS = 0.7;
/** Shorter than this, a leg is walked and not sprinted. */
const SPRINT_METRES = 3;

/** `turn` is where to walk, as a yaw. */
export type Stride = { turn: number; jump: boolean; sprint: boolean };

/** Takes a bot along its way, and notices when it does not get on. */
export class Walker {
  #leg: Leg | null = null;
  #ticks = 0;
  #from: Position = [0, 0, 0];
  #stuckFor = 0;

  /** Seconds for which it has tried to walk in vain. */
  get stuckFor(): number {
    return this.#stuckFor;
  }

  reset(): void {
    this.#leg = null;
    this.#ticks = 0;
    this.#stuckFor = 0;
  }

  /** One more step towards a goal, null when no way there is known. */
  stride(routes: Routes, feet: Position, goal: number): Stride | null {
    if (this.#ticks % LEG_TICKS === 0) {
      this.#leg = routes.next(feet, goal);
    }
    if (this.#ticks % TICKS_PER_SECOND === 0) {
      const progress = Math.hypot(feet[0] - this.#from[0], feet[2] - this.#from[2]);
      this.#stuckFor = this.#ticks > 0 && progress < LEAST_PROGRESS ? this.#stuckFor + 1 : 0;
      this.#from = feet;
    }
    this.#ticks += 1;
    if (this.#leg === null) {
      return null;
    }
    const { place, needsJump } = this.#leg;
    const [x, z] = [place[0] - feet[0], place[2] - feet[2]];
    const metres = Math.hypot(x, z);
    // Whoever is stuck tries to get over it.
    const jump = (needsJump && metres < 1.3) || (this.#stuckFor > 0 && this.#ticks % 30 < 6);
    return { turn: Math.atan2(-x, -z), jump, sprint: metres > SPRINT_METRES };
  }
}

/** More than this much of a direction is worth pressing its key. */
const KEY_SHARE = 0.38;

/** The keys that move someone one way while they look another. */
export function keysTowards(turn: number, yaw: number): Pick<PlayerInput, "forward" | "right"> {
  const [ahead, left] = [Math.cos(turn - yaw), Math.sin(turn - yaw)];
  return { forward: keyFor(ahead), right: keyFor(-left) };
}

function keyFor(share: number): number {
  return Math.abs(share) > KEY_SHARE ? Math.sign(share) : 0;
}
