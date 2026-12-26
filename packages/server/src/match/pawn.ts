import { type Bullet, firedBullet } from "@rookmarch/shared/combat/bullet";
import { freshSoldier, idle, type Soldier, stepSoldier } from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerCommand, PlayerInput } from "@rookmarch/shared/movement/player";
import type { PlayedCommands } from "@rookmarch/shared/protocol/client-message";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** A quarter of a second: how long commands may be held up and still all be played. */
export const MAX_TICKS_BEHIND = 15;

/** Commands that may wait before they are worked off at double speed. */
const COMFORTABLE_BACKLOG = 2;

/** `seenTick` is the tick at which the shooter saw the others. */
export type Shot = { bullet: Bullet; seenTick: number };

type Look = Pick<PlayerInput, "yaw" | "pitch" | "aim">;
type WaitingCommand = PlayerCommand & { seenTick: number };

/**
 * A player's soldier on the server. It acts by the player's own commands, each exactly once and in
 * order, so that the player predicts the same result. However many commands arrive, it never plays
 * more ticks than the match has.
 */
export class Pawn {
  readonly #playerId: number;
  #soldier: Soldier;
  #look: Look;
  #waiting: WaitingCommand[] = [];
  #lastCommand = 0;
  /** Commands that may be played now. Grows by one each tick, so nobody outruns the match. */
  #allowance = MAX_TICKS_BEHIND;
  #silentTicks = 0;

  constructor(playerId: number, feet: Position, yaw: number) {
    this.#playerId = playerId;
    this.#soldier = freshSoldier(feet);
    this.#look = { yaw, pitch: 0, aim: false };
  }

  get soldier(): Soldier {
    return this.#soldier;
  }

  get look(): Look {
    return this.#look;
  }

  /** The number of the last command that `soldier` includes, 0 for none. */
  get lastCommand(): number {
    return this.#lastCommand;
  }

  /** False when the numbers do not go on from the last command, which no honest client sends. */
  queue({ seenTick, commands }: PlayedCommands): boolean {
    const next = (this.#waiting.at(-1)?.sequence ?? this.#lastCommand) + 1;
    if (commands[0]?.sequence !== next) {
      return false;
    }
    this.#waiting.push(...commands.map((command) => ({ ...command, seenTick })));
    this.#dropExcess();
    return true;
  }

  die(): void {
    this.#soldier = { ...this.#soldier, isAlive: false };
  }

  respawn(feet: Position, yaw: number): void {
    this.#soldier = freshSoldier(feet);
    this.#look = { yaw, pitch: 0, aim: false };
  }

  /** Lets one tick of the match pass and returns the shots fired in it. Rests until the first command. */
  step(world: VoxelWorld): Shot[] {
    this.#allowance = Math.min(this.#allowance + 1, MAX_TICKS_BEHIND);
    const shots: Shot[] = [];
    this.#silentTicks = this.#play(world, shots) ? 0 : this.#silentTicks + 1;
    if (this.#waiting.length > COMFORTABLE_BACKLOG) {
      this.#play(world, shots);
    }
    if (this.#lastCommand > 0 && this.#silentTicks > MAX_TICKS_BEHIND) {
      // The body stops, but it does not hang in the air.
      const input = idle(this.#look, this.#soldier.body);
      this.#soldier = stepSoldier(world, this.#soldier, input).soldier;
    }
    return shots;
  }

  /** False when there is no command to play now. */
  #play(world: VoxelWorld, shots: Shot[]): boolean {
    const command = this.#allowance > 0 ? this.#waiting.shift() : undefined;
    if (command === undefined) {
      return false;
    }
    const { yaw, pitch, aim } = command.input;
    this.#allowance -= 1;
    this.#lastCommand = command.sequence;
    const { soldier, hasFired } = stepSoldier(world, this.#soldier, command.input);
    this.#soldier = soldier;
    if (soldier.isAlive) {
      this.#look = { yaw, pitch, aim };
    }
    if (hasFired) {
      shots.push({ bullet: firedBullet(this.#playerId, soldier.body, command), seenTick: command.seenTick });
    }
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
}
