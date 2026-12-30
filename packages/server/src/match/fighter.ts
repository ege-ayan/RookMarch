import type { HandWeapon, ThrownWeapon } from "@rookmarch/shared/combat/arsenal";
import { NO_FIREARM } from "@rookmarch/shared/combat/firearm";
import { type Loadout, type LoadoutSet, type Trade, tradeOf } from "@rookmarch/shared/combat/loadouts";
import {
  type Arms,
  type Carried,
  DRAW_TICKS,
  enriched,
  exchanged,
  type FoundWeapon,
  FULL_HEALTH,
  forNight,
  freshSoldier,
  fullHealth,
  heldFirearm,
  needsSupplies,
  rearmed,
  resupplied,
  SLOW_TICKS,
  type Soldier,
  shownWeapon,
  stocked,
  takenUp,
  throwing,
  withSpares,
  withThrown,
} from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";
import { leanToRight } from "@rookmarch/shared/movement/leaning";
import { type PlayerInput, type PlayerState, Slot } from "@rookmarch/shared/movement/player";
import { isDiving, isSwimming, sunkFeet } from "@rookmarch/shared/movement/swimming";
import { hasRation, NO_RATIONS, Ration } from "@rookmarch/shared/night/rations";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { RESPAWN_TICKS, TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { BASE_POINT } from "@rookmarch/shared/spawn-points";
import { BANDAGED_HEALTH, PLATES, StrongholdKind } from "@rookmarch/shared/strongholds";
import type { Team } from "@rookmarch/shared/team";
import type { Arrival } from "@rookmarch/shared/vehicles/arrival";
import type { Berth } from "@rookmarch/shared/vehicles/seats";

import { CommandQueue } from "./command-queue.ts";
import type { Spawn } from "./spawns.ts";

/** Health comes back after this long without a hit, and sooner with a medic's flask. */
const RECOVERY_DELAY_TICKS = { usual: TICKS_PER_SECOND * 5, short: TICKS_PER_SECOND * 3 } as const;
const TICKS_PER_RECOVERED_HEALTH = 3;

/** Whoever gets out of their tank and holds the key for so long sets a charge in it. */
const SCUTTLING_TICKS = Math.round(TICKS_PER_SECOND * 0.8);

/** How far the dead lie in the water. */
const AFLOAT_METRES = 0.15;

/** A soldier this close to where they started may still change what they carry, in metres. */
const BASE_METRES = 6;

const NO_STRONGHOLDS: ReadonlySet<StrongholdKind> = new Set();

/** Whose side somebody is on, and what they carry on each of them. */
export type Outfit = { team: Team; loadouts: LoadoutSet };

type Look = Pick<PlayerInput, "yaw" | "pitch" | "aim" | "light">;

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
  /** Where they want to come back on foot, for as long as that is open to their team. */
  spawnPoint: number = BASE_POINT;
  /** Whether they are asked what to come in before a match begins for them. Bots are not. */
  getsToChoose = false;
  /** Whether they come back as soon as they may, and not only once they ask for it, as people have to. */
  respawnsByItself = false;
  #soldier: Soldier;
  #look: Look;
  #isUsing = false;
  #usingTicks = 0;
  #health = FULL_HEALTH;
  #respawnTicks = 0;
  #isChoosing = false;
  /** They want to come in, however they come back otherwise. */
  #hasAsked = false;
  #ticksSinceHit = 0;
  /** What they had in their hands before they went down. */
  #putAway: Arms | null = null;
  #loadouts: LoadoutSet;
  /** Which strongholds help them. */
  #allies: ReadonlySet<StrongholdKind> = NO_STRONGHOLDS;
  /** What is left of the plates that an armoury has put on them. */
  #plates = 0;
  #base: Position;

  constructor(id: number, { team, loadouts }: Outfit, { feet, yaw }: Spawn) {
    this.id = id;
    this.team = team;
    this.#loadouts = loadouts;
    this.#base = feet;
    this.#soldier = freshSoldier(feet, loadouts[team]);
    this.#look = { yaw, pitch: 0, aim: false, light: false };
  }

  get soldier(): Soldier {
    return this.#soldier;
  }

  /** What they carry from their next life on, if not now already. */
  get loadout(): Loadout {
    return this.#loadouts[this.team];
  }

  get trade(): Trade {
    return tradeOf(this.loadout);
  }

  get look(): Look {
    return this.#look;
  }

  get health(): number {
    return this.#health;
  }

  get plates(): number {
    return this.#plates;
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
      feet: this.isAlive ? sunkFeet(body) : floatingFeet(body),
      yaw,
      pitch,
      isCrouched: body.isCrouched,
      isAiming: aim,
      isAlive: this.isAlive,
      isReloading: heldFirearm(arms).reloadTicks > 0,
      weapon: shownWeapon(arms),
      lean: this.berth === null ? leanToRight(body.lean, yaw) : 0,
      isClimbing: body.climbTicks > 0,
      isParachuting: body.isParachuting,
      isDown: this.#soldier.isDown,
      isLit: this.isAlive && this.#look.light && !isDiving(body),
      isSwimming: this.berth === null && isSwimming(body),
    };
  }

  /** Takes over what a command has led to. */
  become(soldier: Soldier, { yaw, pitch, aim, light }: Look): void {
    this.#soldier = soldier;
    if (this.isAlive) {
      this.#look = { yaw, pitch, aim, light };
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

  get isHurt(): boolean {
    return this.isAlive && !this.isDown && this.#health < this.#fullHealth;
  }

  /** Replaces what they have used up. False when they lack nothing. */
  resupply(): boolean {
    const isInNeed = needsSupplies(this.#soldier);
    if (isInNeed) {
      this.#soldier = resupplied(this.#soldier);
    }
    return isInNeed;
  }

  /** Gives them back what they could not use where they are. */
  returnThrown(): void {
    const { arms } = this.#soldier;
    this.#soldier = { ...this.#soldier, arms: { ...arms, thrownLeft: arms.thrownLeft + 1 } };
  }

  /** Hands over something else to carry, at once at the soldier's base and else when they come back. */
  choose(loadouts: LoadoutSet): void {
    const before = this.loadout;
    this.#loadouts = loadouts;
    const { body } = this.#soldier;
    const metres = Math.hypot(body.feet[0] - this.#base[0], body.feet[2] - this.#base[2]);
    if (this.isAlive && this.berth === null && metres < BASE_METRES && !isSameLoadout(before, this.loadout)) {
      this.#soldier = rearmed(this.#soldier, this.loadout);
    }
  }

  /** Puts the soldier somewhere else, as when they get out of a vehicle. */
  place(body: PlayerState): void {
    this.#soldier = { ...this.#soldier, body };
  }

  /** Leaves them nothing but these for the night. */
  strip(weapons: Omit<Carried, "first">, thrown: ThrownWeapon): void {
    this.#soldier = forNight(this.#soldier, weapons, thrown);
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

  /** Takes a weapon in exchange for one of theirs. Returns what they leave there, the same thing if they took nothing. */
  exchange(found: FoundWeapon): FoundWeapon | null {
    const { soldier, left } = exchanged(this.#soldier, found);
    this.#soldier = soldier;
    return left;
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
    const bandaged = this.#allies.has(StrongholdKind.hospital) ? BANDAGED_HEALTH : 0;
    return fullHealth(this.#soldier) + bandaged;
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
        weapons: { ...arms.weapons, first: null, second: pistol },
        first: NO_FIREARM,
        second: { ...stocked(pistol, false, NO_RATIONS), reserve: null },
        slot: Slot.second,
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
    this.#respawnTicks = 0;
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

  /** From now on these strongholds help them, and no others. What is new does so at once. */
  relyOn(strongholds: ReadonlySet<StrongholdKind>): void {
    const before = this.#allies;
    this.#allies = strongholds;
    if (!strongholds.has(StrongholdKind.armoury)) {
      this.#plates = 0;
    }
    this.#health = Math.min(this.#health, this.#fullHealth);
    if (this.isAlive) {
      this.#equipFrom(new Set(Array.from(strongholds).filter((kind) => !before.has(kind))));
    }
  }

  #equipFrom(strongholds: ReadonlySet<StrongholdKind>): void {
    if (strongholds.has(StrongholdKind.hospital) && !this.isDown) {
      this.#health += BANDAGED_HEALTH;
    }
    if (strongholds.has(StrongholdKind.armoury)) {
      this.#plates = PLATES;
    }
    if (strongholds.has(StrongholdKind.armsDealer)) {
      this.#soldier = enriched(this.#soldier);
    }
  }

  die(): void {
    this.#plates = 0;
    this.suffer(this.#health);
  }

  /** True when they die of it. Plates stop bullets, but break nobody's fall. */
  suffer(damage: number, isStoppedByPlates = true): boolean {
    this.#ticksSinceHit = 0;
    const stopped = isStoppedByPlates ? Math.min(this.#plates, Math.round(damage)) : 0;
    this.#plates -= stopped;
    this.#health = Math.max(0, this.#health - Math.round(damage) + stopped);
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
    this.#soldier = freshSoldier(feet, this.loadout);
    this.#look = { yaw, pitch: 0, aim: false, light: false };
    this.#plates = 0;
    this.#equipFrom(this.#allies);
  }
}

/** The dead drift on the water. */
function floatingFeet({ feet, sink }: PlayerState): Position {
  return sunkFeet({ feet, sink: Math.min(sink, AFLOAT_METRES) });
}

function isSameLoadout(one: Loadout, other: Loadout): boolean {
  const { primary, secondary, blade, utility } = one;
  return (
    primary === other.primary && secondary === other.secondary && blade === other.blade && utility === other.utility
  );
}
