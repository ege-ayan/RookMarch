import { eyesOf, type Soldier } from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";

/** How quickly the eyes follow a step, a change of stance or a correction: this share is left after a second. */
const EASING_LEFT_PER_SECOND = 1e-6;

/** A rise or fall within one tick that on the ground can only be a step. */
const STEP_THRESHOLD_METRES = 0.2;

/** A correction beyond this is a new place, not a drift, so the eyes go there at once. */
const EASED_CORRECTION_METRES = 2;

/** How far above the ground the dead see from. */
const FALLEN_EYES_METRES = 0.35;

/** The eyes of the soldier at this computer, moving smoothly between ticks. */
export class OwnEyes {
  /** Where the feet are drawn at the start of the current tick. */
  #before: Position;
  /** How far the eyes still are from where they belong. */
  #lag: Position = [0, 0, 0];

  constructor(feet: Position) {
    this.#before = feet;
  }

  /** `share` is how much of the current tick has passed. */
  at(soldier: Soldier, share: number): Position {
    const { feet } = soldier.body;
    const between = (axis: 0 | 1 | 2): number => {
      return this.#before[axis] + (feet[axis] - this.#before[axis]) * share + this.#lag[axis];
    };
    return [between(0), between(1) + eyeHeight(soldier), between(2)];
  }

  tick(before: Soldier, after: Soldier): void {
    const [last, next] = [before.body, after.body];
    const rise = next.feet[1] - last.feet[1];
    const isStep = last.isGrounded && next.isGrounded && Math.abs(rise) > STEP_THRESHOLD_METRES;
    const [x, y, z] = this.#lag;
    this.#lag = [x, y + eyeHeight(before) - eyeHeight(after) - (isStep ? rise : 0), z];
    // A step is eased by the lag alone, so it must not be spread over the tick as well.
    this.#before = isStep ? [last.feet[0], next.feet[1], last.feet[2]] : last.feet;
  }

  ease(seconds: number): void {
    const left = EASING_LEFT_PER_SECOND ** seconds;
    this.#lag = [this.#lag[0] * left, this.#lag[1] * left, this.#lag[2] * left];
  }

  /** Goes on from what was `seen` to where the soldier really is, who was at `before` a tick ago. */
  correct(seen: Position, before: Soldier, soldier: Soldier, share: number): void {
    this.#before = before.body.feet;
    this.#lag = [0, 0, 0];
    const eyes = this.at(soldier, share);
    const error: Position = [seen[0] - eyes[0], seen[1] - eyes[1], seen[2] - eyes[2]];
    this.#lag = Math.hypot(...error) > EASED_CORRECTION_METRES ? [0, 0, 0] : error;
  }
}

function eyeHeight({ body, isAlive }: Soldier): number {
  return isAlive ? eyesOf(body)[1] - body.feet[1] : FALLEN_EYES_METRES;
}
