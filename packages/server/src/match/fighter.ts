import type { HandWeapon, ThrownWeapon } from "@rookmarch/shared/combat/arsenal";
import { NO_FIREARM } from "@rookmarch/shared/combat/firearm";
import { gearOf, type Kit, type Outfit } from "@rookmarch/shared/combat/kits";
import {
  type Arms,
  DRAW_TICKS,
  FULL_HEALTH,
  freshSoldier,
  fullHealth,
  heldFirearm,
  heldWeapon,
  needsSupplies,
  rationed,
  rearmed,
  resupplied,
  SLOW_TICKS,
  type Soldier,
  stocked,
  takenUp,
  throwing,
  withSpares,
  withThrown,
} from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput, PlayerState } from "@rookmarch/shared/movement/player";
import { hasRation, NO_RATIONS, Ration } from "@rookmarch/shared/night/rations";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import type { Arrival } from "@rookmarch/shared/vehicles/arrival";
import type { Berth } from "@rookmarch/shared/vehicles/seats";

import { CommandQueue } from "./command-queue.ts";
import type { Spawn } from "./spawns.ts";

const RESPAWN_TICKS = TICKS_PER_SECOND * 5;
/** Whoever does not choose what to come in begins on foot after this. */
const CHOICE_TICKS = TICKS_PER_SECOND * 12;

/** Health comes back after this long without a hit, and sooner with a medic's flask. */
const RECOVERY_DELAY_TICKS = { usual: TICKS_PER_SECOND * 5, short: TICKS_PER_SECOND * 3 } as const;
const TICKS_PER_RECOVERED_HEALTH = 3;

/** Whoever gets out of their tank and holds the key for so long sets a charge in it. */
const SCUTTLING_TICKS = Math.round(TICKS_PER_SECOND * 0.8);

/** A soldier this close to where they started may still change their kit, in metres. */
const BASE_METRES = 6;

type Look = Pick<PlayerInput, "yaw" | "pitch" | "aim">;

/** A player's part in the match: their soldier, its health, and the wait after its death. */
export class Fighter {
  readonly id: number;
  /** Another one only from their next life on. */
  team: Team;
  readonly commands = new CommandQueue();
  /** Their seat in a vehicle, null on foot. */
  berth: Berth | null = null;
  /** The tank that they got out of with the key that they still hold. */
  lastTankId: number | null = null;
  /** What they want to come back in next time. */
  arrival: Arrival = null;
  /** Whether they are asked what to come in before a match begins for them. Bots are not. */
  getsToChoose = false;
  /** Whether they come back as soon as they may, and not only once they ask for it. */
  respawnsByItself = true;
  /** How many walls of sandbags they can still put up. */
  sandbags: number;
  #soldier: Soldier;
  #look: Look;
  #isUsing = false;
  #usingTicks = 0;
  #isBuilding = false;
  #health = FULL_HEALTH;
  #respawnTicks = 0;
  #isChoosing = false;
  /** They want to come in, however they come back otherwise. */
  #hasAsked = false;
  #ticksSinceHit = 0;
  /** What they had in their hands before they went down. */
  #putAway: Arms | null = null;
  #kit: Kit;
  #base: Position;

  constructor(id: number, { team, kit }: Outfit, { feet, yaw }: Spawn) {
    this.id = id;
    this.team = team;
    this.#kit = kit;
    this.#base = feet;
    this.#soldier = freshSoldier(feet, { team, kit });
    this.sandbags = gearOf({ team, kit }).sandbags;
    this.#look = { yaw, pitch: 0, aim: false };
  }

  get soldier(): Soldier {
    return this.#soldier;
  }

  /** What they carry from their next life on, if not now already. */
  get kit(): Kit {
    return this.#kit;
  }

  get look(): Look {
    return this.#look;
  }

  get health(): number {
    return this.#health;
  }

  /** Ticks until the soldier may come back, 0 while they live or could come at any time. */
  get respawnTicks(): number {
    return this.#respawnTicks;
  }

  get isAlive(): boolean {
    return this.#health > 0;
  }

  /** Whether they have not come into the match yet, so that nobody sees them. */
  get isChoosing(): boolean {
    return this.#isChoosing;
  }

  /** Whether they can neither stand nor heal until somebody helps them. */
  get isDown(): boolean {
    return this.#soldier.isDown;
  }

  /** Whether they hold the key to get in, or to help someone. */
  get isUsing(): boolean {
    return this.#isUsing && this.isAlive;
  }

  /** How the soldier is to be drawn, as if on foot. */
  get pose(): Omit<PlayerPose, "isMarked"> {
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
      isReloading: heldFirearm(arms).reloadTicks > 0,
      weapon: heldWeapon(arms),
      isParachuting: body.isParachuting,
      isDown: this.#soldier.isDown,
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
    this.#usingTicks = use && !isNew ? this.#usingTicks + 1 : 0;
    if (isNew || !use) {
      this.lastTankId = null;
    }
    return isNew && this.isAlive;
  }

  /** True once when they have held the key for long enough after they got out of their tank. */
  get wantsScuttling(): boolean {
    return this.isAlive && this.lastTankId !== null && this.#usingTicks === SCUTTLING_TICKS;
  }

  /** True once each time that a living player on foot presses the key to build. */
  hasPressedBuild({ build }: Pick<PlayerInput, "build">): boolean {
    const isNew = build && !this.#isBuilding;
    this.#isBuilding = build;
    return isNew && this.isAlive && this.berth === null;
  }

  /** Replaces what they have used up. False when they lack nothing. */
  resupply(): boolean {
    const isInNeed = needsSupplies(this.#soldier);
    if (isInNeed) {
      this.#soldier = resupplied(this.#soldier);
    }
    return isInNeed;
  }

  /** Hands over another kit, at once at the soldier's base and else when they come back. */
  choose(kit: Kit): void {
    this.#kit = kit;
    const { body, arms } = this.#soldier;
    const metres = Math.hypot(body.feet[0] - this.#base[0], body.feet[2] - this.#base[2]);
    if (this.isAlive && this.berth === null && metres < BASE_METRES && arms.outfit.kit !== kit) {
      this.#soldier = rearmed(this.#soldier, { team: this.team, kit });
      this.sandbags = gearOf({ team: this.team, kit }).sandbags;
    }
  }

  /** Puts the soldier somewhere else, as when they get out of a vehicle. */
  place(body: PlayerState): void {
    this.#soldier = { ...this.#soldier, body };
  }

  /** Leaves them only so much ammunition from now on. */
  ration(): void {
    this.#soldier = rationed(this.#soldier);
  }

  /** Gives them so many magazines for each weapon, all that they can carry by default. */
  loadUp(magazines?: number): void {
    this.#soldier = withSpares(this.#soldier, magazines);
  }

  takeThrown(): void {
    this.#soldier = withThrown(this.#soldier);
  }

  /** From now on they throw this. */
  throwInstead(weapon: ThrownWeapon): void {
    this.#soldier = throwing(this.#soldier, weapon);
  }

  /** Makes them feel better, by so much or as far as they can. */
  heal(health: number): void {
    this.#health = Math.min(this.#fullHealth, this.#health + health);
  }

  takeUp(weapon: HandWeapon): void {
    this.#soldier = takenUp(this.#soldier, weapon);
  }

  eat(ration: Ration): void {
    const before = this.#fullHealth;
    this.#soldier = { ...this.#soldier, rations: this.#soldier.rations | ration };
    this.#health += this.#fullHealth - before;
  }

  /** Takes the good of a ration away again. */
  useUp(ration: Ration): void {
    this.#soldier = { ...this.#soldier, rations: this.#soldier.rations & ~ration };
  }

  /** Something that would have killed them leaves them with hardly any health. */
  cling(): void {
    this.#health = 1;
    this.#ticksSinceHit = 0;
  }

  get #fullHealth(): number {
    return fullHealth(this.#soldier);
  }

  get #recoveryDelay(): number {
    return hasRation(this.#soldier.rations, Ration.flask) ? RECOVERY_DELAY_TICKS.short : RECOVERY_DELAY_TICKS.usual;
  }

  /** Lets a blow slow them down. */
  slow(): void {
    this.#soldier = { ...this.#soldier, slowTicks: SLOW_TICKS };
  }

  /** One of the dead lies on them, or lets go of them. */
  pin(isPinned: boolean): void {
    if (this.#soldier.isPinned !== isPinned) {
      this.#soldier = { ...this.#soldier, isPinned };
    }
  }

  /** Something throws them through the air, in metres per second. */
  shove(velocity: Position): void {
    this.#soldier = { ...this.#soldier, body: { ...this.#soldier.body, velocity, isGrounded: false } };
  }

  /** They are nearly dead, and can only crawl and fire this pistol. */
  goDown(pistol: HandWeapon): void {
    const { arms } = this.#soldier;
    this.#putAway = arms;
    this.#health = 1;
    this.#soldier = {
      ...this.#soldier,
      isDown: true,
      isPinned: false,
      arms: {
        ...arms,
        weapons: { first: pistol, second: null },
        first: { ...stocked(pistol, false, NO_RATIONS), spares: null },
        second: NO_FIREARM,
        holdsSecond: false,
        throwTicks: 0,
        blowTicks: 0,
        drawTicks: DRAW_TICKS,
      },
    };
  }

  getUp(health: number): void {
    const arms = this.#putAway ?? this.#soldier.arms;
    this.#putAway = null;
    this.#health = Math.min(health, this.#fullHealth);
    this.#ticksSinceHit = 0;
    this.#soldier = { ...this.#soldier, isDown: false, arms: { ...arms, throwTicks: 0, drawTicks: DRAW_TICKS } };
  }

  /** Lets them come back after so many ticks, once they are dead. */
  wait(ticks: number): void {
    this.#respawnTicks = this.isAlive ? 0 : ticks;
  }

  /** Lets them look at the map from their base, until they have chosen what to come in. */
  letChoose(spawn: Spawn): void {
    this.respawn(spawn);
    this.#health = 0;
    this.#soldier = { ...this.#soldier, isAlive: false };
    this.#isChoosing = true;
    this.#respawnTicks = CHOICE_TICKS;
  }

  /** They want to come in, at once if they have not been in the match yet and else as soon as they may. */
  ask(): void {
    this.#hasAsked = !this.isAlive;
    if (this.#isChoosing) {
      this.wait(0);
    }
  }

  /** Lets one tick pass. True when it is time to come back. */
  recover(): boolean {
    if (!this.isAlive) {
      this.#respawnTicks = Math.max(0, this.#respawnTicks - 1);
      return this.#respawnTicks === 0 && (this.respawnsByItself || this.#hasAsked);
    }
    this.#ticksSinceHit += this.isDown ? 0 : 1;
    const isHealing =
      this.#ticksSinceHit > this.#recoveryDelay && this.#ticksSinceHit % TICKS_PER_RECOVERED_HEALTH === 0;
    if (isHealing && this.#health < this.#fullHealth) {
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
    this.#putAway = null;
    this.#soldier = { ...this.#soldier, isAlive: false, isDown: false, isPinned: false };
    return true;
  }

  respawn({ feet, yaw }: Spawn): void {
    this.#health = FULL_HEALTH;
    this.#isChoosing = false;
    this.#hasAsked = false;
    this.#respawnTicks = 0;
    this.#ticksSinceHit = 0;
    this.#base = feet;
    const outfit = { team: this.team, kit: this.#kit };
    this.#soldier = freshSoldier(feet, outfit);
    this.sandbags = gearOf(outfit).sandbags;
    this.#look = { yaw, pitch: 0, aim: false };
  }
}
