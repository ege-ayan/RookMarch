import { isNearSandbags } from "../building/sandbags.ts";
import type { Position } from "../movement/collision.ts";
import { type Hull, keptOut } from "../movement/hulls.ts";
import {
  type PlayerInput,
  type PlayerState,
  type Posture,
  Slot,
  sizeOf,
  standingAt,
  UPRIGHT,
} from "../movement/player.ts";
import { isSprinting, stepPlayer } from "../movement/step-player.ts";
import { isSwimming } from "../movement/swimming.ts";
import { nightMagazines } from "../night/ammunition.ts";
import { Drink, type Drinks, hasDrink, NO_DRINKS } from "../night/drinks.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { ARSENAL, type HandWeapon, type ThrownWeapon, type Weapon } from "./arsenal.ts";
import { type Firearm, type FirearmState, loaded, NO_FIREARM, stepFirearm } from "./firearm.ts";
import type { Loadout } from "./loadouts.ts";
import { UTILITIES } from "./utilities.ts";

export const FULL_HEALTH = 100;
const FENCED_HEALTH = 175;

/** How long it takes until a weapon just taken up can be fired. */
export const DRAW_TICKS = 24;

/** How long it takes to bring a weapon up after a sprint. */
export const RAISE_TICKS = 14;
/** The same for whoever lies down or gets up, so that nobody drops to the ground in the middle of a burst. */
const TURN_TICKS = 27;

/** The hands of someone who jumps are as unsteady as they get. They take a second to calm down. */
export const MOST_UNREST = 60;
const UNREST = { perSpeed: 8, gain: 6, loss: 1 } as const;

/** How long a throw takes. The grenade leaves the hand once there are only `released` ticks left. */
export const THROW_TICKS = { all: 40, released: 22 } as const;

/** A stab lands once this share of its time is over. */
const LANDS_AFTER = 0.34;

/** How fast someone moves whom a blow has just hit, and who crawls because they cannot stand, as shares of their speed. */
const PACE = { slowed: 0.6, down: 0.45, mule: 1.12 } as const;
/** How long a blow slows someone down. */
export const SLOW_TICKS = 24;
/** The share of the time to load and to draw that is left to whoever is wide awake. */
const AWAKE_SHARE = 0.65;

/** The weapons that someone carries. The first one is null for whoever has only a pistol. */
export type Carried = { first: HandWeapon | null; second: HandWeapon; blade: HandWeapon };

/** The slots that hold a weapon. */
export type HeldSlot = Exclude<Slot, typeof Slot.none>;

export type Arms = {
  weapons: Carried;
  /** Carries as much ammunition as in the night. */
  isRationed: boolean;
  /** Which of the weapons is in their hands. */
  slot: HeldSlot;
  /** Ticks until the held weapon is ready. */
  drawTicks: number;
  first: FirearmState;
  second: FirearmState;
  blade: FirearmState;
  /** What the utility key is for. Null for nothing. */
  thrown: ThrownWeapon | null;
  /** How many of these are left. */
  thrownLeft: number;
  /** Ticks until a throw is over, 0 when there is none. Stands still while a grenade is held ready. */
  throwTicks: number;
  /** Ticks until a stab from behind another weapon is over, 0 when there is none. */
  blowTicks: number;
  /** Ticks until the weapon is up again after a sprint. */
  raiseTicks: number;
  /** How unsteady the last steps have made the hands, from 0 to `MOST_UNREST`. */
  unrest: number;
  /** Sandbags are near on which to rest the weapon. */
  isBraced: boolean;
};

/** Everything about a soldier that their player predicts. */
export type Soldier = {
  body: PlayerState;
  arms: Arms;
  isAlive: boolean;
  /** Badly hurt: crawls until somebody helps them up. Only in the night. */
  isDown: boolean;
  /** One of the dead lies on them, so that they cannot do anything. Only in the night. */
  isPinned: boolean;
  /** Ticks until a blow no longer slows them down. */
  slowTicks: number;
  drinks: Drinks;
};

export function freshSoldier(feet: Position, loadout: Loadout): Soldier {
  return { body: standingAt(feet), arms: armsOf(loadout), isAlive: true, ...UNHURT };
}

const UNHURT = { isDown: false, isPinned: false, slowTicks: 0, drinks: NO_DRINKS } as const;

/** The health of someone who is unhurt. */
export function fullHealth({ drinks }: Pick<Soldier, "drinks">): number {
  return hasDrink(drinks, Drink.stoneFence) ? FENCED_HEALTH : FULL_HEALTH;
}

/** Hands a soldier everything that belongs to a loadout. */
export function rearmed(soldier: Soldier, loadout: Loadout): Soldier {
  return { ...soldier, arms: armsOf(loadout) };
}

function armsOf({ primary, secondary, blade, utility }: Loadout): Arms {
  const weapons = { first: primary, second: secondary, blade };
  return fullArms({ weapons, isRationed: false, thrown: utility, drinks: NO_DRINKS });
}

/** A soldier at the beginning of a night: with nothing but a pistol, a blade and something to throw. */
export function forNight(soldier: Soldier, weapons: Omit<Carried, "first">, thrown: ThrownWeapon): Soldier {
  const { drinks } = soldier;
  return { ...soldier, arms: fullArms({ weapons: { first: null, ...weapons }, isRationed: true, thrown, drinks }) };
}

/** Replaces what a soldier has used up. What they are doing with their weapons goes on. */
export function resupplied(soldier: Soldier): Soldier {
  return withSpares(lacksRefill(soldier) ? withThrown(soldier) : soldier);
}

/** Gives a soldier more than they carry by default: one magazine for each weapon, and one more for the utility key. */
export function enriched(soldier: Soldier): Soldier {
  const { arms } = soldier;
  const more = (now: FirearmState, weapon: HandWeapon | null): FirearmState => ({
    ...now,
    reserve: now.reserve === null || weapon === null ? now.reserve : now.reserve + ARSENAL[weapon].magazine,
  });
  const { first, second } = arms.weapons;
  const thrownLeft = arms.thrown === null ? 0 : arms.thrownLeft + 1;
  return {
    ...soldier,
    arms: { ...arms, first: more(arms.first, first), second: more(arms.second, second), thrownLeft },
  };
}

/** Whether `resupplied` would give this soldier anything. */
export function needsSupplies(soldier: Soldier): boolean {
  return lacksRefill(soldier) || lacksSpares(soldier);
}

/** Gives a soldier so many magazines for each weapon, but no more than they can carry. */
export function withSpares(soldier: Soldier, magazines: number = Number.POSITIVE_INFINITY): Soldier {
  const { arms } = soldier;
  const full = fullOf(soldier);
  const more = (now: FirearmState, most: FirearmState): FirearmState => ({
    ...now,
    reserve:
      now.reserve === null || most.reserve === null
        ? most.reserve
        : Math.max(now.reserve, Math.min(most.reserve, now.reserve + magazines * most.rounds)),
  });
  return { ...soldier, arms: { ...arms, first: more(arms.first, full.first), second: more(arms.second, full.second) } };
}

export function lacksSpares(soldier: Soldier): boolean {
  const { first, second } = soldier.arms;
  const full = fullOf(soldier);
  return isShort(first, full.first) || isShort(second, full.second);
}

function isShort({ reserve }: FirearmState, full: FirearmState): boolean {
  return reserve !== null && full.reserve !== null && reserve < full.reserve;
}

/** Gives a soldier all the grenades that they can carry, or whatever else they throw. */
export function withThrown(soldier: Soldier): Soldier {
  const { arms } = soldier;
  return { ...soldier, arms: { ...arms, thrownLeft: Math.max(arms.thrownLeft, fullOf(soldier).thrownLeft) } };
}

export function lacksThrown(soldier: Soldier): boolean {
  return soldier.arms.thrownLeft < fullOf(soldier).thrownLeft;
}

/** Whether a box of ammunition holds what they have thrown. */
function lacksRefill(soldier: Soldier): boolean {
  const { thrown } = soldier.arms;
  return thrown !== null && UTILITIES[thrown].isRefilled && lacksThrown(soldier);
}

/** Puts a weapon into a soldier's hands. It takes an empty place, or else that of the one in their hands. */
export function takenUp(soldier: Soldier, weapon: HandWeapon): Soldier {
  const { arms, drinks } = soldier;
  const slot = placeFor(arms, weapon);
  const name = NAMES[slot];
  return {
    ...soldier,
    arms: {
      ...arms,
      weapons: { ...arms.weapons, [name]: weapon },
      [name]: stocked(weapon, arms.isRationed, drinks),
      slot,
      drawTicks: DRAW_TICKS,
      throwTicks: 0,
      blowTicks: 0,
    },
  };
}

/** A weapon that somebody has had before, with what is left in it. */
export type FoundWeapon = { weapon: HandWeapon; state: FirearmState };

/** What a soldier would lay down for a weapon. */
export function laidDownFor(arms: Arms, weapon: HandWeapon): HandWeapon | null {
  return arms.weapons[NAMES[placeFor(arms, weapon)]];
}

/**
 * Takes a weapon that somebody has had before, in exchange for the one that it takes the place of. Of another one of
 * the same kind only the ammunition is of use. `left` is what remains there, the same thing if nothing was taken.
 */
export function exchanged(soldier: Soldier, found: FoundWeapon): { soldier: Soldier; left: FoundWeapon | null } {
  const { arms } = soldier;
  const name = NAMES[placeFor(arms, found.weapon)];
  const weapon = arms.weapons[name];
  const state = arms[name];
  if (weapon === found.weapon) {
    const most = fullOf(soldier)[name].reserve;
    if (state.reserve === null || most === null || state.reserve >= most) {
      return { soldier, left: found };
    }
    const reserve = Math.min(most, state.reserve + found.state.rounds + (found.state.reserve ?? 0));
    return { soldier: { ...soldier, arms: { ...arms, [name]: { ...state, reserve } } }, left: null };
  }
  const taken = takenUp(soldier, found.weapon);
  return {
    soldier: { ...taken, arms: { ...taken.arms, [name]: atRest(found.state) } },
    left: weapon === null ? null : { weapon, state: atRest(state) },
  };
}

/** What a soldier lets go of when they die: what they fire with, or else what they stab with. */
export function dropped({ arms }: Soldier): FoundWeapon {
  const { weapons, slot } = arms;
  const name = slot === Slot.blade && weapons.first !== null ? "first" : NAMES[slot];
  return { weapon: weapons[name] ?? weapons.second, state: atRest(arms[name]) };
}

function atRest(state: FirearmState): FirearmState {
  return { ...state, waitTicks: 0, reloadTicks: 0, isTriggerFree: true };
}

const NAMES = { [Slot.first]: "first", [Slot.second]: "second", [Slot.blade]: "blade" } as const;

function placeFor({ weapons, slot }: Arms, weapon: HandWeapon): HeldSlot {
  if (ARSENAL[weapon].isBlade) {
    return Slot.blade;
  }
  return weapons.first !== null && slot === Slot.second ? Slot.second : Slot.first;
}

function fullOf({ arms, drinks }: Soldier): Arms {
  return fullArms({ ...arms, drinks });
}

/** Lets a soldier throw something else from now on. */
export function throwing(soldier: Soldier, thrown: ThrownWeapon): Soldier {
  return withThrown({ ...soldier, arms: { ...soldier.arms, thrown, thrownLeft: 0 } });
}

type Kept = Pick<Arms, "weapons" | "isRationed" | "thrown"> & Pick<Soldier, "drinks">;

/** These weapons, with everything that belongs to them. */
function fullArms({ weapons, isRationed, thrown, drinks }: Kept): Arms {
  const { first, second, blade } = weapons;
  const more = hasDrink(drinks, Drink.moscowMule) ? 1 : 0;
  return {
    weapons: { first, second, blade },
    isRationed,
    slot: first === null ? Slot.second : Slot.first,
    drawTicks: 0,
    first: first === null ? NO_FIREARM : stocked(first, isRationed, drinks),
    second: stocked(second, isRationed, drinks),
    blade: stocked(blade, isRationed, drinks),
    thrown,
    thrownLeft: thrown === null ? 0 : UTILITIES[thrown].count + more,
    throwTicks: 0,
    blowTicks: 0,
    raiseTicks: 0,
    unrest: 0,
    isBraced: false,
  };
}

/** A loaded weapon and all the ammunition that belongs to it. */
export function stocked(weapon: HandWeapon, isRationed: boolean, drinks: Drinks): FirearmState {
  const firearm = ARSENAL[weapon];
  return loaded(isRationed ? { ...firearm, spares: nightMagazines(firearm, drinks) } : firearm);
}

/** The weapon in a soldier's hands. */
export function heldWeapon({ weapons, slot }: Pick<Arms, "weapons" | "slot">): HandWeapon {
  return weapons[NAMES[slot]] ?? weapons.second;
}

/** The weapon that others see: the blade for as long as they stab with it. */
export function shownWeapon(arms: Pick<Arms, "weapons" | "slot" | "blowTicks">): HandWeapon {
  return arms.blowTicks > 0 ? arms.weapons.blade : heldWeapon(arms);
}

export function heldFirearm(arms: Arms): FirearmState {
  return arms[NAMES[arms.slot]];
}

/**
 * Plays one tick of a soldier on foot, among the hulls of vehicles. `fired` is what went off or was
 * thrown. The same arguments always give the same result.
 */
export function stepSoldier(
  world: VoxelWorld,
  soldier: Soldier,
  wish: PlayerInput,
  hulls: readonly Hull[],
): { soldier: Soldier; fired: Weapon | null } {
  const { body, arms, isAlive, drinks } = soldier;
  if (!isAlive) {
    // The dead lie still, whatever drives over them.
    return { soldier: { ...soldier, body: stepPlayer(world, body, idle(wish, body), hulls) }, fired: null };
  }
  const input = wishOf(soldier, wish);
  const stepped = stepPlayer(world, body, input, hulls, paceOf(soldier, input));
  const moved = keptOut(world, stepped, hulls);
  const isAfloat = isSwimming(moved);
  const isBusy = isSprinting(input, moved) || moved.climbTicks > 0 || isAfloat;
  const hasTurnedOver = moved.isProne !== body.isProne;
  const raiseTicks = Math.max(isBusy ? RAISE_TICKS : 0, hasTurnedOver ? TURN_TICKS : 0, arms.raiseTicks - 1);
  const isBraced = moved.isGrounded && !isAfloat && isNearSandbags(world, moved.feet);
  const { arms: next, fired } = stepArms(
    { ...(isAfloat ? unloading(arms) : arms), raiseTicks, isBraced, unrest: unrestAfter(arms.unrest, moved) },
    isAfloat ? { ...input, reload: false, utility: false } : input,
    hastinessOf(drinks),
  );
  const slowTicks = Math.max(0, soldier.slowTicks - 1);
  return { soldier: { ...soldier, body: moved, arms: next, slowTicks }, fired };
}

/** What someone can do of what they want to. */
function wishOf({ body, isDown, isPinned }: Soldier, wish: PlayerInput): PlayerInput {
  if (isPinned) {
    return idle(wish, body);
  }
  return isDown ? crawling(wish, isSwimming(body)) : wish;
}

/** Whoever is down can only drag themselves along and fire, or keep their head above water. */
function crawling(input: PlayerInput, isAfloat: boolean): PlayerInput {
  return {
    ...input,
    crouch: !isAfloat,
    prone: false,
    jump: false,
    sprint: false,
    utility: false,
    melee: false,
    lean: 0,
    slot: Slot.none,
  };
}

/** How fast someone moves, as a share of what is usual. */
function paceOf({ isDown, slowTicks, drinks }: Soldier, input: PlayerInput): number {
  if (isDown) {
    return PACE.down;
  }
  const isMule = hasDrink(drinks, Drink.moscowMule);
  if (slowTicks > 0 && !isMule) {
    return PACE.slowed;
  }
  return isMule && input.sprint ? PACE.mule : 1;
}

type ArmsStep = { arms: Arms; fired: Weapon | null };

/** The hands get unsteady at once, and calm down slowly. */
function unrestAfter(unrest: number, { velocity, isGrounded }: PlayerState): number {
  const speed = Math.hypot(velocity[0], velocity[2]);
  const wanted = isGrounded ? Math.min(MOST_UNREST, Math.round(speed * UNREST.perSpeed)) : MOST_UNREST;
  return unrest < wanted ? Math.min(wanted, unrest + UNREST.gain) : Math.max(wanted, unrest - UNREST.loss);
}

/** `share` is how much of the usual time it takes them to load and to draw. */
function stepArms(arms: Arms, input: PlayerInput, share: number): ArmsStep {
  const slot = slotAfter(arms, input);
  if (slot !== arms.slot) {
    const changed = { ...unloading(arms), blowTicks: 0, slot, drawTicks: Math.round(DRAW_TICKS * share) };
    return changed.throwTicks > 0 ? stepThrow(changed, input) : { arms: changed, fired: null };
  }
  if (arms.throwTicks > 0) {
    return stepThrow(arms, input);
  }
  if (arms.drawTicks > 0) {
    return { arms: { ...arms, drawTicks: arms.drawTicks - 1 }, fired: null };
  }
  const held = heldWeapon(arms);
  const { isBlade } = ARSENAL[held];
  if (!isBlade && (arms.blowTicks > 0 || input.melee)) {
    return stepBlow(arms);
  }
  if (input.utility && arms.thrownLeft > 0) {
    return { arms: { ...unloading(arms), throwTicks: THROW_TICKS.all }, fired: null };
  }
  // Nobody fires on the run, but a blade is always at hand.
  const isUp = arms.raiseTicks === 0 || isBlade;
  const isPulled = input.fire || (input.melee && isBlade);
  const trigger = { fire: isPulled && isUp, reload: input.reload };
  const { state, hasFired } = stepFirearm(quickened(ARSENAL[held], share), heldFirearm(arms), trigger);
  return { arms: withHeld(arms, state), fired: hasFired ? held : null };
}

/** A stab goes on whatever its holder does. It costs them what they have loaded so far. */
function stepBlow(arms: Arms): ArmsStep {
  const { blade } = arms.weapons;
  const { ticksPerShot } = ARSENAL[blade];
  const blowTicks = (arms.blowTicks > 0 ? arms.blowTicks : ticksPerShot) - 1;
  const firearm = heldFirearm(arms);
  const next = withHeld(arms, { ...firearm, reloadTicks: 0, waitTicks: Math.max(0, firearm.waitTicks - 1) });
  const hasLanded = blowTicks === Math.round(ticksPerShot * (1 - LANDS_AFTER));
  return { arms: { ...next, blowTicks }, fired: hasLanded ? blade : null };
}

/** Whoever stops loading starts that over. */
function unloading(arms: Arms): Arms {
  return withHeld(arms, { ...heldFirearm(arms), reloadTicks: 0 });
}

/** How long it takes a soldier to load what they hold. */
export function loadingTicks({ arms, drinks }: Pick<Soldier, "arms" | "drinks">): number {
  return quickened(ARSENAL[heldWeapon(arms)], hastinessOf(drinks)).reloadTicks;
}

/** How much of the usual time it takes someone to load and to draw. */
function hastinessOf(drinks: Drinks): number {
  return hasDrink(drinks, Drink.irishCoffee) ? AWAKE_SHARE : 1;
}

function quickened(firearm: Firearm, share: number): Firearm {
  return share === 1 ? firearm : { ...firearm, reloadTicks: Math.round(firearm.reloadTicks * share) };
}

/** The slot that is wanted now. Whoever has nothing there keeps what they hold. */
function slotAfter({ weapons, slot: now }: Arms, { slot }: PlayerInput): HeldSlot {
  return slot === Slot.none || weapons[NAMES[slot]] === null ? now : slot;
}

function stepThrow(arms: Arms, { utility }: PlayerInput): ArmsStep {
  if (arms.throwTicks !== THROW_TICKS.released) {
    return { arms: { ...arms, throwTicks: arms.throwTicks - 1 }, fired: null };
  }
  if (utility && arms.thrown !== null && !UTILITIES[arms.thrown].isWork) {
    return { arms, fired: null };
  }
  const next = { ...arms, thrownLeft: arms.thrownLeft - 1, throwTicks: arms.throwTicks - 1 };
  return { arms: next, fired: arms.thrown };
}

function withHeld(arms: Arms, state: FirearmState): Arms {
  return { ...arms, [NAMES[arms.slot]]: state };
}

/** Looks the same way and keeps the stance, but does nothing. */
export function idle(
  { yaw, pitch }: Pick<PlayerInput, "yaw" | "pitch">,
  { isCrouched, isProne = false }: Posture,
): PlayerInput {
  return {
    yaw,
    pitch,
    crouch: isCrouched,
    prone: isProne,
    forward: 0,
    right: 0,
    jump: false,
    sprint: false,
    fire: false,
    aim: false,
    reload: false,
    utility: false,
    melee: false,
    use: false,
    lean: 0,
    slot: Slot.none,
    light: false,
  };
}

/** Where someone looks out of, who may lean out to a side. */
export function eyesOf({
  feet: [x, y, z],
  isCrouched,
  isProne = false,
  lean: [leanX, leanZ] = UPRIGHT,
  sink = 0,
}: Pick<PlayerState, "feet"> & Posture & Partial<Pick<PlayerState, "lean" | "sink">>): Position {
  return [x + leanX, y - sink + sizeOf({ isCrouched, isProne }).eyes, z + leanZ];
}
