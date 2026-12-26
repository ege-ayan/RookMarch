import {
  FULL_HEALTH,
  freshSoldier,
  heldWeapon,
  type PrimaryWeapon,
  rearmed,
  type Soldier,
} from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput, PlayerState } from "@rookmarch/shared/movement/player";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import type { Berth } from "@rookmarch/shared/vehicles/seats";

import { CommandQueue } from "./command-queue.ts";
import type { Spawn } from "./spawns.ts";

const RESPAWN_TICKS = TICKS_PER_SECOND * 5;

/** Health comes back after this long without a hit. */
const RECOVERY_DELAY_TICKS = TICKS_PER_SECOND * 5;
const TICKS_PER_RECOVERED_HEALTH = 3;

/** A soldier this close to where they started may still change their weapon, in metres. */
const BASE_METRES = 6;

type Look = Pick<PlayerInput, "yaw" | "pitch" | "aim">;

/** A player's part in the match: their soldier, its health, and the wait after its death. */
export class Fighter {
  readonly id: number;
  readonly team: Team;
  readonly commands = new CommandQueue();
  /** Their seat in a vehicle, null on foot. */
  berth: Berth | null = null;
  #soldier: Soldier;
  #look: Look;
  #isUsing = false;
  #health = FULL_HEALTH;
  #respawnTicks = 0;
  #ticksSinceHit = 0;
  #primary: PrimaryWeapon;
  #base: Position;

  constructor(id: number, team: Team, primary: PrimaryWeapon, { feet, yaw }: Spawn) {
    this.id = id;
    this.team = team;
    this.#primary = primary;
    this.#base = feet;
    this.#soldier = freshSoldier(feet, primary);
    this.#look = { yaw, pitch: 0, aim: false };
  }

  get soldier(): Soldier {
    return this.#soldier;
  }

  get look(): Look {
    return this.#look;
  }

  get health(): number {
    return this.#health;
  }

  /** Ticks until the soldier may come back, 0 while they live. */
  get respawnTicks(): number {
    return this.#respawnTicks;
  }

  get isAlive(): boolean {
    return this.#health > 0;
  }

  /** How the soldier is to be drawn, as if on foot. */
  get pose(): PlayerPose {
    const { body, arms } = this.#soldier;
    const { yaw, pitch, aim } = this.#look;
    return {
      id: this.id,
      feet: body.feet,
      yaw,
      pitch,
      isCrouched: body.isCrouched,
      isAiming: aim,
      isAlive: this.isAlive,
      weapon: heldWeapon(arms),
      isParachuting: body.isParachuting,
    };
  }

  /** Takes over what a command has led to. */
  become(soldier: Soldier, { yaw, pitch, aim }: Look): void {
    this.#soldier = soldier;
    if (this.isAlive) {
      this.#look = { yaw, pitch, aim };
    }
  }

  /** True once each time that the living player presses the key to get in or out. */
  hasPressedUse({ use }: Pick<PlayerInput, "use">): boolean {
    const isNew = use && !this.#isUsing;
    this.#isUsing = use;
    return isNew && this.isAlive;
  }

  /** Hands over another primary weapon, at once at the soldier's base and else when they come back. */
  choose(primary: PrimaryWeapon): void {
    this.#primary = primary;
    const { body, arms } = this.#soldier;
    const metres = Math.hypot(body.feet[0] - this.#base[0], body.feet[2] - this.#base[2]);
    if (this.isAlive && this.berth === null && metres < BASE_METRES && arms.primary !== primary) {
      this.#soldier = rearmed(this.#soldier, primary);
    }
  }

  /** Puts the soldier somewhere else, as when they get out of a vehicle. */
  place(body: PlayerState): void {
    this.#soldier = { ...this.#soldier, body };
  }

  /** Lets one tick pass. True when it is time to come back. */
  recover(): boolean {
    if (!this.isAlive) {
      this.#respawnTicks -= 1;
      return this.#respawnTicks <= 0;
    }
    this.#ticksSinceHit += 1;
    const isHealing =
      this.#ticksSinceHit > RECOVERY_DELAY_TICKS && this.#ticksSinceHit % TICKS_PER_RECOVERED_HEALTH === 0;
    if (isHealing && this.#health < FULL_HEALTH) {
      this.#health += 1;
    }
    return false;
  }

  /** True when they die of it. */
  suffer(damage: number): boolean {
    this.#ticksSinceHit = 0;
    this.#health = Math.max(0, this.#health - Math.round(damage));
    if (this.isAlive) {
      return false;
    }
    this.#respawnTicks = RESPAWN_TICKS;
    this.#soldier = { ...this.#soldier, isAlive: false };
    return true;
  }

  respawn({ feet, yaw }: Spawn): void {
    this.#health = FULL_HEALTH;
    this.#respawnTicks = 0;
    this.#ticksSinceHit = 0;
    this.#base = feet;
    this.#soldier = freshSoldier(feet, this.#primary);
    this.#look = { yaw, pitch: 0, aim: false };
  }
}
