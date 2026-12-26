import type { PlayerCommand } from "@rookmarch/shared/movement/player";
import type { PlayedCommands } from "@rookmarch/shared/protocol/client-message";

/** A quarter of a second: how long commands may be held up and still all be played. */
export const MAX_TICKS_BEHIND = 15;

/** Commands that may wait before they are worked off at double speed. */
const COMFORTABLE_BACKLOG = 2;

/** `seenTick` is the tick at which the player saw the others. */
export type SeenCommand = PlayerCommand & { seenTick: number };

/**
 * A player's commands on their way into the match: each is played exactly once and in order, so that
 * the player predicts the same result. However many arrive, no more are played than the match has ticks.
 */
export class CommandQueue {
  #waiting: SeenCommand[] = [];
  #lastCommand = 0;
  /** Commands that may be played now. Grows by one each tick, so nobody outruns the match. */
  #allowance = MAX_TICKS_BEHIND;
  #silentTicks = 0;

  /** The number of the last command that was played, 0 for none. */
  get lastCommand(): number {
    return this.#lastCommand;
  }

  /** Whether the player has not been heard of for so long that others must act for them. */
  get isSilent(): boolean {
    return this.#lastCommand > 0 && this.#silentTicks > MAX_TICKS_BEHIND;
  }

  /** False when the numbers do not go on from the last command, which no honest client sends. */
  add({ seenTick, commands }: PlayedCommands): boolean {
    const next = (this.#waiting.at(-1)?.sequence ?? this.#lastCommand) + 1;
    if (commands[0]?.sequence !== next) {
      return false;
    }
    this.#waiting.push(...commands.map((command) => ({ ...command, seenTick })));
    this.#keep(MAX_TICKS_BEHIND);
    return true;
  }

  /** Lets one tick of the match pass and returns the commands to play in it, at most two. */
  next(): SeenCommand[] {
    this.#allowance = Math.min(this.#allowance + 1, MAX_TICKS_BEHIND);
    const wanted = this.#waiting.length > COMFORTABLE_BACKLOG + 1 ? 2 : 1;
    if (wanted > this.#allowance) {
      // The match has lost time that the player has not. They would stay this far behind for good.
      this.#keep(COMFORTABLE_BACKLOG);
    }
    const due = this.#waiting.splice(0, Math.min(wanted, this.#allowance));
    this.#allowance -= due.length;
    this.#lastCommand = due.at(-1)?.sequence ?? this.#lastCommand;
    this.#silentTicks = due.length > 0 ? 0 : this.#silentTicks + 1;
    return due;
  }

  /** Forgets all but the newest commands. */
  #keep(count: number): void {
    const excess = this.#waiting.length - count;
    if (excess > 0) {
      this.#lastCommand = this.#waiting[excess - 1]?.sequence ?? this.#lastCommand;
      this.#waiting = this.#waiting.slice(excess);
    }
  }
}
