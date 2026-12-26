import type { Position } from "@rookmarch/shared/movement/collision";
import {
  CROUCHED,
  type PlayerCommand,
  type PlayerInput,
  type PlayerState,
  STANDING,
  standingAt,
} from "@rookmarch/shared/movement/player";
import { stepPlayer } from "@rookmarch/shared/movement/step-player";
import { asSent } from "@rookmarch/shared/protocol/quantities";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** After a longer pause, such as a hidden tab, the player goes on from where they stood. */
const MAX_FRAME_SECONDS = 0.1;

/** How quickly the eyes follow a step, a change of stance or a correction: this share is left after a second. */
const EASING_LEFT_PER_SECOND = 1e-6;

/** A rise or fall within one tick that on the ground can only be a step. */
const STEP_THRESHOLD_METRES = 0.2;

/** Browsers may round sines differently, by far less than this. */
const TOLERANCE = 1e-3;

/** A correction beyond this is a new place, not a drift, so the eyes go there at once. */
const EASED_CORRECTION_METRES = 2;

type Prediction = { command: PlayerCommand; state: PlayerState };

/**
 * The player at this computer. Moves at once by their own commands, as the server will by the same
 * ones, and is seen from smoothly in between.
 */
export class LocalPlayer {
  readonly #world: VoxelWorld;
  /** The state after the last command that the server has answered. */
  #confirmed: { sequence: number; state: PlayerState };
  /** The commands since then, oldest first. */
  #predictions: Prediction[] = [];
  /** Where the feet are drawn at the start of the current tick. */
  #before: Position;
  /** Time that has passed but not made a full tick yet. */
  #remainder = 0;
  /** How far the eyes still are from where they belong. */
  #lag: Position = [0, 0, 0];
  #corrections = 0;

  constructor(world: VoxelWorld, feet: Position) {
    this.#world = world;
    this.#confirmed = { sequence: 0, state: standingAt(feet) };
    this.#before = feet;
  }

  get state(): PlayerState {
    return this.#predictions.at(-1)?.state ?? this.#confirmed.state;
  }

  /** How often the server disagreed with what was predicted. */
  get corrections(): number {
    return this.#corrections;
  }

  /** Lets time pass. Returns the commands to send to the server. */
  advance(seconds: number, input: PlayerInput): PlayerCommand[] {
    this.#remainder += Math.min(seconds, MAX_FRAME_SECONDS);
    const commands: PlayerCommand[] = [];
    const sent = asSent(input);
    while (this.#remainder >= TICK_SECONDS) {
      this.#remainder -= TICK_SECONDS;
      const last = this.#predictions.at(-1)?.command.sequence ?? this.#confirmed.sequence;
      const command = { sequence: last + 1, input: sent };
      this.#tick(command);
      commands.push(command);
    }
    const left = EASING_LEFT_PER_SECOND ** seconds;
    this.#lag = [this.#lag[0] * left, this.#lag[1] * left, this.#lag[2] * left];
    return commands;
  }

  /** Takes the server's word for where the player was after command `sequence`. */
  reconcile(sequence: number, state: PlayerState): void {
    const answered = this.#predictions.findLast(({ command }) => command.sequence === sequence);
    const predicted = answered?.state ?? this.#confirmed.state;
    this.#confirmed = { sequence, state };
    this.#predictions = this.#predictions.filter(({ command }) => command.sequence > sequence);
    if (!isSame(predicted, state)) {
      this.#corrections += 1;
      this.#replay();
    }
  }

  /** Where the player sees from at this very moment. */
  eyes(): Position {
    const { feet } = this.state;
    const share = this.#remainder / TICK_SECONDS;
    const at = (axis: 0 | 1 | 2): number => {
      return this.#before[axis] + (feet[axis] - this.#before[axis]) * share + this.#lag[axis];
    };
    return [at(0), at(1) + eyeHeight(this.state), at(2)];
  }

  #tick(command: PlayerCommand): void {
    const last = this.state;
    const next = stepPlayer(this.#world, last, command.input);
    this.#predictions.push({ command, state: next });
    const rise = next.feet[1] - last.feet[1];
    const isStep = last.isGrounded && next.isGrounded && Math.abs(rise) > STEP_THRESHOLD_METRES;
    const [x, y, z] = this.#lag;
    this.#lag = [x, y + eyeHeight(last) - eyeHeight(next) - (isStep ? rise : 0), z];
    // A step is eased by the lag alone, so it must not be spread over the tick as well.
    this.#before = isStep ? [last.feet[0], next.feet[1], last.feet[2]] : last.feet;
  }

  /** Predicts the unanswered commands again from what the server said. */
  #replay(): void {
    const seen = this.eyes();
    let { state } = this.#confirmed;
    this.#before = state.feet;
    this.#predictions = this.#predictions.map(({ command }) => {
      this.#before = state.feet;
      state = stepPlayer(this.#world, state, command.input);
      return { command, state };
    });
    this.#lag = [0, 0, 0];
    const eyes = this.eyes();
    const error: Position = [seen[0] - eyes[0], seen[1] - eyes[1], seen[2] - eyes[2]];
    this.#lag = Math.hypot(...error) > EASED_CORRECTION_METRES ? [0, 0, 0] : error;
  }
}

function isSame(one: PlayerState, other: PlayerState): boolean {
  const isNear = (axis: 0 | 1 | 2): boolean => {
    return (
      Math.abs(one.feet[axis] - other.feet[axis]) < TOLERANCE &&
      Math.abs(one.velocity[axis] - other.velocity[axis]) < TOLERANCE
    );
  };
  return (
    one.isGrounded === other.isGrounded && one.isCrouched === other.isCrouched && isNear(0) && isNear(1) && isNear(2)
  );
}

function eyeHeight({ isCrouched }: PlayerState): number {
  return (isCrouched ? CROUCHED : STANDING).eyes;
}
