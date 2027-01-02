import type { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Bullet } from "@rookmarch/shared/combat/bullet";
import type { Loadout } from "@rookmarch/shared/combat/loadouts";
import { freshSoldier, type Soldier } from "@rookmarch/shared/combat/soldier";
import { type Ball, stepBall } from "@rookmarch/shared/football/ball";
import type { Position } from "@rookmarch/shared/movement/collision";
import { deckUnder, type Hull, hullAfter } from "@rookmarch/shared/movement/hulls";
import type { PlayerCommand, PlayerInput } from "@rookmarch/shared/movement/player";
import { asSent } from "@rookmarch/shared/protocol/quantities";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { type Actor, type Deed, stepActor } from "@rookmarch/shared/vehicles/actor";
import type { Airborne } from "@rookmarch/shared/vehicles/airframe";
import { type Engine, STOCK_ENGINE } from "@rookmarch/shared/vehicles/engine";
import type { PlaneState } from "@rookmarch/shared/vehicles/plane";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import type { TankState } from "@rookmarch/shared/vehicles/tank";
import { tankHull } from "@rookmarch/shared/vehicles/tank-hulls";
import type { Aimed } from "@rookmarch/shared/vehicles/turret";
import { firedWith } from "@rookmarch/shared/vehicles/vehicle-fire";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { agree, isSameRole } from "./agreement.ts";
import { between } from "./ball-in-play.ts";
import { planeOnWay, tankOnWay } from "./others.ts";
import { OwnEyes } from "./own-eyes.ts";
import { OwnVehicle, type Travel } from "./own-vehicle.ts";
import type { Ruins } from "./ruins.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** After a longer pause, such as a hidden tab, the player goes on from where they stood. */
const MAX_FRAME_SECONDS = 0.1;

/** Feet this near to the top of a vehicle stand on it. */
const FOOTING_METRES = 0.15;

const BY_ROAD: Travel<Aimed> = { onWay: tankOnWay, easedMetres: 4 };
const BY_AIR: Travel<Airborne> = { onWay: planeOnWay, easedMetres: 15 };

type Prediction = { command: PlayerCommand; actor: Actor };

/** What a player did in a frame: the commands to send, and the bullets of each shot that they fired. */
export type Turn = { commands: PlayerCommand[]; shots: Bullet[][] };

/**
 * The player at this computer. Moves at once by their own commands, on foot or in a vehicle, as the
 * server will by the same ones, and is seen from smoothly in between.
 */
export class LocalPlayer {
  /** The room that vehicles take up, by the newest word of the server. */
  hulls: readonly Hull[] = [];
  readonly #world: VoxelWorld;
  readonly #ruins: Ruins;
  readonly #id: number;
  /** That of every tank in the match. */
  readonly #engine: Engine;
  /** The player after the last command that the server has answered. */
  #confirmed: { sequence: number; actor: Actor };
  /** The commands since then, oldest first. */
  #predictions: Prediction[] = [];
  /** Time that has passed but not made a full tick yet. */
  #remainder = 0;
  readonly #eyes: OwnEyes;
  /** Null while the player does not drive. */
  #tank: OwnVehicle<Aimed> | null = null;
  /** Null while the player does not fly. */
  #plane: OwnVehicle<Airborne> | null = null;
  #corrections = 0;

  /** `ruins` are those of the same world. */
  constructor(
    world: VoxelWorld,
    ruins: Ruins,
    { id, feet, loadout, engine = STOCK_ENGINE }: { id: number; feet: Position; loadout: Loadout; engine?: Engine },
  ) {
    this.#world = world;
    this.#ruins = ruins;
    this.#id = id;
    this.#engine = engine;
    this.#confirmed = { sequence: 0, actor: { soldier: freshSoldier(feet, loadout), ride: null } };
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
    const turn: Turn = { commands: [], shots: [] };
    const sent = asSent(input);
    while (this.#remainder >= TICK_SECONDS) {
      this.#remainder -= TICK_SECONDS;
      const last = this.#predictions.at(-1)?.command.sequence ?? this.#confirmed.sequence;
      const command = { sequence: last + 1, input: sent };
      turn.commands.push(command);
      for (const weapon of this.#tick(command)) {
        const bullets = firedWith(weapon, this.#id, this.actor, command, seat);
        if (bullets.length > 0) {
          turn.shots.push(bullets);
        }
      }
    }
    this.#eyes.ease(seconds);
    this.#tank?.ease(seconds);
    this.#plane?.ease(seconds);
    return turn;
  }

  /** Takes the server's word for how the player was after command `sequence`. */
  reconcile(sequence: number, actor: Actor): void {
    const seen: Seen = {
      eyes: this.eyes(),
      tank: this.#tank === null ? null : this.tank(),
      plane: this.#plane === null ? null : this.plane(),
    };
    const answered = this.#predictions.findLast(({ command }) => command.sequence === sequence);
    const predicted = answered?.actor ?? this.#confirmed.actor;
    this.#confirmed = { sequence, actor };
    this.#predictions = this.#predictions.filter(({ command }) => command.sequence > sequence);
    this.#ruins.settle(sequence);
    if (!agree(predicted, actor)) {
      this.#corrections += isSameRole(predicted, actor) ? 1 : 0;
      this.#ruins.retrace(() => {
        this.#replay(seen);
      });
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

  /** The aircraft that the player flies at this very moment, null while they do not. */
  plane(): Airborne | null {
    const plane = planeOf(this.actor);
    return plane === null ? null : (this.#plane?.at(plane, this.#share) ?? plane);
  }

  /** The tank that the player stands on, where it is for them: ahead of where others are shown. */
  footing(): Pick<Hull, "tankId" | "place" | "yaw"> | null {
    const { body, isAlive } = this.soldier;
    if (this.actor.ride !== null || !isAlive || !body.isGrounded) {
      return null;
    }
    const ticks = Math.max(0, this.#predictions.length - 1);
    const deck = deckUnder(this.#hullsAfter(ticks), body.feet, FOOTING_METRES);
    const isOnDeck = deck !== null && deck.height > body.feet[1] - FOOTING_METRES;
    const hull = isOnDeck ? this.hulls.find(({ tankId }) => tankId === deck.hull.tankId) : undefined;
    return hull === undefined ? null : hullAfter(hull, ticks + this.#share);
  }

  /** Where a bomb is for the player that the server has last told of, once their own tank has pushed it. */
  foreseen(ball: Ball): Position {
    let [before, after] = [ball, ball];
    for (const [index, { actor }] of this.#predictions.entries()) {
      before = after;
      ({ ball: after } = stepBall(after, this.#hullsAround(actor, index + 1)));
    }
    return between(before.place, after.place, this.#share);
  }

  /** All hulls so many ticks after the last word of the server, that of the player where they steer it. */
  #hullsAround({ ride }: Actor, ticks: number): readonly Hull[] {
    const hulls = this.#hullsAfter(ticks);
    if (ride?.seat !== Seat.driver) {
      return hulls;
    }
    const { tankId, tank } = ride;
    const { place, yaw, pitch, roll, speed, turn } = tank;
    return hulls.map((hull) => {
      return hull.tankId === tankId ? { tankId, place, yaw, pitch, roll, speed, turn, ...tankHull(tank) } : hull;
    });
  }

  /** Vehicles go on moving in the ticks that the server has not told of yet. */
  #hullsAfter(ticks: number): readonly Hull[] {
    return this.hulls.map((hull) => hullAfter(hull, ticks));
  }

  /** How much of the current tick has passed. */
  get #share(): number {
    return this.#remainder / TICK_SECONDS;
  }

  /** Returns what the player fired. */
  #tick(command: PlayerCommand): readonly Weapon[] {
    const before = this.actor;
    const { actor, fired } = this.#step(before, command, this.#predictions.length);
    this.#predictions.push({ command, actor });
    this.#eyes.tick(before.soldier, actor.soldier);
    const [tank, plane] = [tankOf(before), planeOf(before)];
    if (tank !== null) {
      this.#tank?.tick(tank);
    }
    if (plane !== null) {
      this.#plane?.tick(plane);
    }
    return fired;
  }

  /** Plays a command, `ticks` after the last one that the server has answered. */
  #step(before: Actor, { sequence, input }: PlayerCommand, ticks: number): Deed {
    const deed = stepActor(this.#world, before, input, this.#hullsAfter(ticks), this.#engine);
    const tank = tankOf(deed.actor);
    if (tank !== null) {
      this.#ruins.foresee(sequence, tank);
    }
    return deed;
  }

  /** Predicts the unanswered commands again from what the server said. `seen` is how all this was shown so far. */
  #replay(seen: Seen): void {
    let { actor } = this.#confirmed;
    let before = actor;
    this.#predictions = this.#predictions.map(({ command }, index) => {
      before = actor;
      ({ actor } = this.#step(actor, command, index));
      return { command, actor };
    });
    this.#eyes.correct(seen.eyes, before.soldier, actor.soldier, this.#share);
    this.#tank = corrected(this.#tank, BY_ROAD, seen.tank, [tankOf(before), tankOf(actor)], this.#share);
    this.#plane = corrected(this.#plane, BY_AIR, seen.plane, [planeOf(before), planeOf(actor)], this.#share);
  }
}

/** How everything was shown before the server's word arrived. */
type Seen = { eyes: Position; tank: Aimed | null; plane: Airborne | null };

/** `states` are how the vehicle was a tick ago and is now. Both are null when the player is not in one. */
function corrected<Shown extends { place: Position; yaw: number }>(
  own: OwnVehicle<Shown> | null,
  travel: Travel<Shown>,
  seen: Shown | null,
  [before, now]: readonly [Shown | null, Shown | null],
  share: number,
): OwnVehicle<Shown> | null {
  if (before === null || now === null) {
    return null;
  }
  if (own === null || seen === null) {
    return new OwnVehicle(travel, before);
  }
  own.correct(seen, before, now, share);
  return own;
}

function tankOf({ ride }: Actor): TankState | null {
  return ride?.seat === Seat.driver ? ride.tank : null;
}

function planeOf({ ride }: Actor): PlaneState | null {
  return ride?.seat === Seat.pilot ? ride.plane : null;
}
