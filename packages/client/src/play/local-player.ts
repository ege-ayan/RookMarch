import { type Bullet, firedBullet } from "@rookmarch/shared/combat/bullet";
import { freshSoldier, type Soldier } from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Hull } from "@rookmarch/shared/movement/hulls";
import type { PlayerCommand, PlayerInput } from "@rookmarch/shared/movement/player";
import { asSent } from "@rookmarch/shared/protocol/quantities";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { type Actor, stepActor } from "@rookmarch/shared/vehicles/actor";
import { Seat, type TankState } from "@rookmarch/shared/vehicles/tank";
import { firedByGunner, firedShell } from "@rookmarch/shared/vehicles/tank-fire";
import type { Aimed } from "@rookmarch/shared/vehicles/turret";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { agree, isSameRole } from "./agreement.ts";
import { OwnEyes } from "./own-eyes.ts";
import { OwnTank } from "./own-tank.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** After a longer pause, such as a hidden tab, the player goes on from where they stood. */
const MAX_FRAME_SECONDS = 0.1;

type Prediction = { command: PlayerCommand; actor: Actor };

/** What a player did in a frame: the commands to send, and what they fired. */
export type Turn = { commands: PlayerCommand[]; bullets: Bullet[] };

/**
 * The player at this computer. Moves at once by their own commands, on foot or at the wheel, as the
 * server will by the same ones, and is seen from smoothly in between.
 */
export class LocalPlayer {
  /** The room that tanks take up, by the newest word of the server. */
  hulls: readonly Hull[] = [];
  readonly #world: VoxelWorld;
  readonly #id: number;
  /** The player after the last command that the server has answered. */
  #confirmed: { sequence: number; actor: Actor };
  /** The commands since then, oldest first. */
  #predictions: Prediction[] = [];
  /** Time that has passed but not made a full tick yet. */
  #remainder = 0;
  readonly #eyes: OwnEyes;
  /** Null while the player does not drive. */
  #tank: OwnTank | null = null;
  #corrections = 0;

  constructor(world: VoxelWorld, id: number, feet: Position) {
    this.#world = world;
    this.#id = id;
    this.#confirmed = { sequence: 0, actor: { soldier: freshSoldier(feet), ride: null } };
    this.#eyes = new OwnEyes(feet);
  }

  get actor(): Actor {
    return this.#predictions.at(-1)?.actor ?? this.#confirmed.actor;
  }

  get soldier(): Soldier {
    return this.actor.soldier;
  }

  /** How often the server disagreed with what was predicted, not counting what only it decides. */
  get corrections(): number {
    return this.#corrections;
  }

  /** Lets time pass. `seat` is the tank that the player sits in as it is shown, if there is one. */
  advance(seconds: number, input: PlayerInput, seat: Aimed | null = null): Turn {
    this.#remainder += Math.min(seconds, MAX_FRAME_SECONDS);
    const turn: Turn = { commands: [], bullets: [] };
    const sent = asSent(input);
    while (this.#remainder >= TICK_SECONDS) {
      this.#remainder -= TICK_SECONDS;
      const last = this.#predictions.at(-1)?.command.sequence ?? this.#confirmed.sequence;
      const command = { sequence: last + 1, input: sent };
      turn.commands.push(command);
      if (this.#tick(command)) {
        turn.bullets.push(...this.#fired(command, seat));
      }
    }
    this.#eyes.ease(seconds);
    this.#tank?.ease(seconds);
    return turn;
  }

  /** Takes the server's word for how the player was after command `sequence`. */
  reconcile(sequence: number, actor: Actor): void {
    const seen = { eyes: this.eyes(), tank: this.#tank === null ? null : this.tank() };
    const answered = this.#predictions.findLast(({ command }) => command.sequence === sequence);
    const predicted = answered?.actor ?? this.#confirmed.actor;
    this.#confirmed = { sequence, actor };
    this.#predictions = this.#predictions.filter(({ command }) => command.sequence > sequence);
    if (!agree(predicted, actor)) {
      this.#corrections += isSameRole(predicted, actor) ? 1 : 0;
      this.#replay(seen);
    }
  }

  /** Where the soldier sees from at this very moment. */
  eyes(): Position {
    return this.#eyes.at(this.soldier, this.#share);
  }

  /** The tank that the player drives at this very moment, null while they do not. */
  tank(): Aimed | null {
    const tank = tankOf(this.actor);
    return tank === null ? null : (this.#tank?.at(tank, this.#share) ?? tank);
  }

  /** How much of the current tick has passed. */
  get #share(): number {
    return this.#remainder / TICK_SECONDS;
  }

  /** True when the player fired. */
  #tick(command: PlayerCommand): boolean {
    const before = this.actor;
    const { actor, hasFired } = stepActor(this.#world, before, command.input, this.hulls);
    this.#predictions.push({ command, actor });
    this.#eyes.tick(before.soldier, actor.soldier);
    const tank = tankOf(before);
    if (tank !== null) {
      this.#tank?.tick(tank);
    }
    return hasFired;
  }

  #fired(command: PlayerCommand, seat: Aimed | null): Bullet[] {
    const { soldier, ride } = this.actor;
    if (ride === null) {
      return [firedBullet(this.#id, soldier, command)];
    }
    switch (ride.seat) {
      case Seat.driver:
        return [firedShell(ride.tank)];
      case Seat.gunner:
        return seat === null ? [] : [firedByGunner(this.#id, seat, command)];
    }
  }

  /** Predicts the unanswered commands again from what the server said. `seen` is how all this was shown so far. */
  #replay(seen: { eyes: Position; tank: Aimed | null }): void {
    let { actor } = this.#confirmed;
    let before = actor;
    this.#predictions = this.#predictions.map(({ command }) => {
      before = actor;
      ({ actor } = stepActor(this.#world, actor, command.input, this.hulls));
      return { command, actor };
    });
    this.#eyes.correct(seen.eyes, before.soldier, actor.soldier, this.#share);
    const [tankBefore, tank] = [tankOf(before), tankOf(actor)];
    if (tankBefore === null || tank === null) {
      this.#tank = null;
      return;
    }
    this.#tank ??= new OwnTank(tankBefore);
    this.#tank.correct(seen.tank ?? tank, tankBefore, tank, this.#share);
  }
}

function tankOf({ ride }: Actor): TankState | null {
  return ride?.seat === Seat.driver ? ride.tank : null;
}
