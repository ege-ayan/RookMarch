import type { Position } from "@rookmarch/shared/movement/collision";
import { CROUCHED, type PlayerInput, type PlayerState, STANDING, standingAt } from "@rookmarch/shared/movement/player";
import { stepPlayer } from "@rookmarch/shared/movement/step-player";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** After a longer pause, such as a hidden tab, the player goes on from where they stood. */
const MAX_FRAME_SECONDS = 0.1;

/** How quickly the eyes follow a step or a change of stance: this share is left after a second. */
const EASING_LEFT_PER_SECOND = 1e-6;

/** A rise or fall within one tick that on the ground can only be a step. */
const STEP_THRESHOLD_METRES = 0.2;

/** The player at this computer: moves at the tick rate and is seen from smoothly in between. */
export class LocalPlayer {
  readonly #world: VoxelWorld;
  #before: PlayerState;
  #now: PlayerState;
  /** Time that has passed but not made a full tick yet. */
  #remainder = 0;
  /** How far the eyes still are from where the stance puts them. */
  #eyeLag = 0;

  constructor(world: VoxelWorld, feet: Position) {
    this.#world = world;
    this.#now = standingAt(feet);
    this.#before = this.#now;
  }

  get state(): PlayerState {
    return this.#now;
  }

  advance(seconds: number, input: PlayerInput): void {
    this.#remainder += Math.min(seconds, MAX_FRAME_SECONDS);
    while (this.#remainder >= TICK_SECONDS) {
      this.#remainder -= TICK_SECONDS;
      this.#tick(input);
    }
    this.#eyeLag *= EASING_LEFT_PER_SECOND ** seconds;
  }

  /** Where the player sees from at this very moment. */
  eyes(): Position {
    const share = this.#remainder / TICK_SECONDS;
    const between = (axis: 0 | 1 | 2): number => {
      const from = this.#before.feet[axis];
      return from + (this.#now.feet[axis] - from) * share;
    };
    return [between(0), between(1) + eyeHeight(this.#now) + this.#eyeLag, between(2)];
  }

  #tick(input: PlayerInput): void {
    const last = this.#now;
    const next = stepPlayer(this.#world, last, input);
    this.#eyeLag += eyeHeight(last) - eyeHeight(next);
    const rise = next.feet[1] - last.feet[1];
    const isStep = last.isGrounded && next.isGrounded && Math.abs(rise) > STEP_THRESHOLD_METRES;
    if (isStep) {
      this.#eyeLag -= rise;
    }
    // A step is eased by the lag alone, so it must not be spread over the tick as well.
    this.#before = isStep ? { ...last, feet: [last.feet[0], next.feet[1], last.feet[2]] } : last;
    this.#now = next;
  }
}

function eyeHeight({ isCrouched }: PlayerState): number {
  return (isCrouched ? CROUCHED : STANDING).eyes;
}
