import { type Bullet, firedBullet } from "@rookmarch/shared/combat/bullet";
import { eyesOf, freshSoldier, type Soldier, stepSoldier } from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerCommand, PlayerInput } from "@rookmarch/shared/movement/player";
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

/** How far above the ground the dead see from. */
const FALLEN_EYES_METRES = 0.35;

type Prediction = { command: PlayerCommand; soldier: Soldier };

/** What a player did in a frame: the commands to send, and the bullets that left their rifle. */
export type Turn = { commands: PlayerCommand[]; bullets: Bullet[] };

/**
 * The player at this computer. Moves at once by their own commands, as the server will by the same
 * ones, and is seen from smoothly in between.
 */
export class LocalPlayer {
  readonly #world: VoxelWorld;
  readonly #id: number;
  /** The soldier after the last command that the server has answered. */
  #confirmed: { sequence: number; soldier: Soldier };
  /** The commands since then, oldest first. */
  #predictions: Prediction[] = [];
  /** Where the feet are drawn at the start of the current tick. */
  #before: Position;
  /** Time that has passed but not made a full tick yet. */
  #remainder = 0;
  /** How far the eyes still are from where they belong. */
  #lag: Position = [0, 0, 0];
  #corrections = 0;

  constructor(world: VoxelWorld, id: number, feet: Position) {
    this.#world = world;
    this.#id = id;
    this.#confirmed = { sequence: 0, soldier: freshSoldier(feet) };
    this.#before = feet;
  }

  get soldier(): Soldier {
    return this.#predictions.at(-1)?.soldier ?? this.#confirmed.soldier;
  }

  /** How often the server disagreed with what was predicted, not counting deaths and new lives. */
  get corrections(): number {
    return this.#corrections;
  }

  /** Lets time pass. */
  advance(seconds: number, input: PlayerInput): Turn {
    this.#remainder += Math.min(seconds, MAX_FRAME_SECONDS);
    const turn: Turn = { commands: [], bullets: [] };
    const sent = asSent(input);
    while (this.#remainder >= TICK_SECONDS) {
      this.#remainder -= TICK_SECONDS;
      const last = this.#predictions.at(-1)?.command.sequence ?? this.#confirmed.sequence;
      const command = { sequence: last + 1, input: sent };
      turn.commands.push(command);
      if (this.#tick(command)) {
        turn.bullets.push(firedBullet(this.#id, this.soldier.body, command));
      }
    }
    const left = EASING_LEFT_PER_SECOND ** seconds;
    this.#lag = [this.#lag[0] * left, this.#lag[1] * left, this.#lag[2] * left];
    return turn;
  }

  /** Takes the server's word for where the player was after command `sequence`. */
  reconcile(sequence: number, soldier: Soldier): void {
    const answered = this.#predictions.findLast(({ command }) => command.sequence === sequence);
    const predicted = answered?.soldier ?? this.#confirmed.soldier;
    this.#confirmed = { sequence, soldier };
    this.#predictions = this.#predictions.filter(({ command }) => command.sequence > sequence);
    if (!isSame(predicted, soldier)) {
      this.#corrections += predicted.isAlive === soldier.isAlive ? 1 : 0;
      this.#replay();
    }
  }

  /** Where the player sees from at this very moment. */
  eyes(): Position {
    const { feet } = this.soldier.body;
    const share = this.#remainder / TICK_SECONDS;
    const at = (axis: 0 | 1 | 2): number => {
      return this.#before[axis] + (feet[axis] - this.#before[axis]) * share + this.#lag[axis];
    };
    return [at(0), at(1) + eyeHeight(this.soldier), at(2)];
  }

  /** True when the player fired. */
  #tick(command: PlayerCommand): boolean {
    const before = this.soldier;
    const { soldier, hasFired } = stepSoldier(this.#world, before, command.input);
    this.#predictions.push({ command, soldier });
    const [last, next] = [before.body, soldier.body];
    const rise = next.feet[1] - last.feet[1];
    const isStep = last.isGrounded && next.isGrounded && Math.abs(rise) > STEP_THRESHOLD_METRES;
    const [x, y, z] = this.#lag;
    this.#lag = [x, y + eyeHeight(before) - eyeHeight(soldier) - (isStep ? rise : 0), z];
    // A step is eased by the lag alone, so it must not be spread over the tick as well.
    this.#before = isStep ? [last.feet[0], next.feet[1], last.feet[2]] : last.feet;
    return hasFired;
  }

  /** Predicts the unanswered commands again from what the server said. */
  #replay(): void {
    const seen = this.eyes();
    let { soldier } = this.#confirmed;
    this.#before = soldier.body.feet;
    this.#predictions = this.#predictions.map(({ command }) => {
      this.#before = soldier.body.feet;
      ({ soldier } = stepSoldier(this.#world, soldier, command.input));
      return { command, soldier };
    });
    this.#lag = [0, 0, 0];
    const eyes = this.eyes();
    const error: Position = [seen[0] - eyes[0], seen[1] - eyes[1], seen[2] - eyes[2]];
    this.#lag = Math.hypot(...error) > EASED_CORRECTION_METRES ? [0, 0, 0] : error;
  }
}

function isSame(one: Soldier, other: Soldier): boolean {
  const isNear = (axis: 0 | 1 | 2): boolean => {
    return (
      Math.abs(one.body.feet[axis] - other.body.feet[axis]) < TOLERANCE &&
      Math.abs(one.body.velocity[axis] - other.body.velocity[axis]) < TOLERANCE
    );
  };
  return hasSameState(one, other) && isNear(0) && isNear(1) && isNear(2);
}

/** Compares everything that is no measured quantity. */
function hasSameState(one: Soldier, other: Soldier): boolean {
  return (
    one.isAlive === other.isAlive &&
    one.body.isGrounded === other.body.isGrounded &&
    one.body.isCrouched === other.body.isCrouched &&
    one.rifle.rounds === other.rifle.rounds &&
    one.rifle.waitTicks === other.rifle.waitTicks &&
    one.rifle.reloadTicks === other.rifle.reloadTicks &&
    one.rifle.isTriggerFree === other.rifle.isTriggerFree
  );
}

function eyeHeight({ body, isAlive }: Soldier): number {
  return isAlive ? eyesOf(body)[1] - body.feet[1] : FALLEN_EYES_METRES;
}
