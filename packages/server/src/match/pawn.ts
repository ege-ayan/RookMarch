import type { Position } from "@rookmarch/shared/movement/collision";
import { type PlayerCommand, type PlayerInput, type PlayerState, standingAt } from "@rookmarch/shared/movement/player";
import { stepPlayer } from "@rookmarch/shared/movement/step-player";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** A quarter of a second: how long commands may be held up and still all be played. */
export const MAX_TICKS_BEHIND = 15;

/** Commands that may wait before they are worked off at double speed. */
const COMFORTABLE_BACKLOG = 2;

/**
 * A player's body on the server. It moves by the player's own commands, each exactly once and in
 * order, so that the player predicts the same result. However many commands arrive, it never plays
 * more ticks than the match has.
 */
export class Pawn {
  #state: PlayerState;
  #look: Pick<PlayerInput, "yaw" | "pitch">;
  #waiting: PlayerCommand[] = [];
  #lastCommand = 0;
  /** Commands that may be played now. Grows by one each tick, so nobody outruns the match. */
  #allowance = MAX_TICKS_BEHIND;
  #silentTicks = 0;

  constructor(feet: Position, yaw: number) {
    this.#state = standingAt(feet);
    this.#look = { yaw, pitch: 0 };
  }

  get state(): PlayerState {
    return this.#state;
  }

  get look(): Pick<PlayerInput, "yaw" | "pitch"> {
    return this.#look;
  }

  /** The number of the last command that `state` includes, 0 for none. */
  get lastCommand(): number {
    return this.#lastCommand;
  }

  /** False when the numbers do not go on from the last command, which no honest client sends. */
  queue(commands: readonly PlayerCommand[]): boolean {
    const next = (this.#waiting.at(-1)?.sequence ?? this.#lastCommand) + 1;
    if (commands[0]?.sequence !== next) {
      return false;
    }
    this.#waiting.push(...commands);
    this.#dropExcess();
    return true;
  }

  /** Lets one tick of the match pass. The body rests until its player's first command. */
  step(world: VoxelWorld): void {
    this.#allowance = Math.min(this.#allowance + 1, MAX_TICKS_BEHIND);
    this.#silentTicks = this.#play(world) ? 0 : this.#silentTicks + 1;
    if (this.#waiting.length > COMFORTABLE_BACKLOG) {
      this.#play(world);
    }
    if (this.#lastCommand > 0 && this.#silentTicks > MAX_TICKS_BEHIND) {
      // The body stops, but it does not hang in the air.
      this.#state = stepPlayer(world, this.#state, this.#idle());
    }
  }

  /** False when there is no command to play now. */
  #play(world: VoxelWorld): boolean {
    const command = this.#allowance > 0 ? this.#waiting.shift() : undefined;
    if (command === undefined) {
      return false;
    }
    this.#allowance -= 1;
    this.#lastCommand = command.sequence;
    this.#look = { yaw: command.input.yaw, pitch: command.input.pitch };
    this.#state = stepPlayer(world, this.#state, command.input);
    return true;
  }

  /** Forgets the oldest commands that could never be played in time. */
  #dropExcess(): void {
    const excess = this.#waiting.length - MAX_TICKS_BEHIND;
    if (excess > 0) {
      this.#lastCommand = this.#waiting[excess - 1]?.sequence ?? this.#lastCommand;
      this.#waiting = this.#waiting.slice(excess);
    }
  }

  #idle(): PlayerInput {
    return { ...this.#look, forward: 0, right: 0, jump: false, sprint: false, crouch: this.#state.isCrouched };
  }
}
