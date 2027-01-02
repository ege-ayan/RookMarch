import { isNearSandbags } from "../building/sandbags.ts";
import { Find, type Finds, hasFind, NO_FINDS } from "../last-stand/finds.ts";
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
import type { VoxelWorld } from "../world/voxel-world.ts";
import { ARSENAL, type HandWeapon, type ThrownWeapon, type Weapon } from "./arsenal.ts";
import { type Firearm, type FirearmState, loaded, stepFirearm } from "./firearm.ts";
import type { Loadout } from "./loadouts.ts";
import { UTILITIES } from "./utilities.ts";

export const FULL_HEALTH = 100;
const VEST_HEALTH = 75;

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

/** How fast someone moves whom a blow has just hit, who crawls or who sprints in good boots, as shares of their speed. */
const PACE = { slowed: 0.6, down: 0.45, boots: 1.12 } as const;
/** How long a blow slows someone down. */
export const SLOW_TICKS = 24;
/** The share of the time to load and to draw that is left to whoever is wide awake. */
const AWAKE_SHARE = 0.65;

/** The weapons that someone carries. */
export type Carried = { first: HandWeapon; second: HandWeapon; blade: HandWeapon };

/** The slots that hold a weapon. */
export type HeldSlot = Exclude<Slot, typeof Slot.none>;

export type Arms = {
  weapons: Carried;
  /** Which of the weapons is in their hands. */
  slot: HeldSlot;
  /** Ticks until the held weapon is ready. */
  drawTicks: number;
  first: FirearmState;
  second: FirearmState;
  blade: FirearmState;
  /** What the utility key is for. */
  thrown: ThrownWeapon;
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
  /** Badly hurt: crawls until somebody helps them up. Only in a last stand. */
  isDown: boolean;
  /** Ticks until a blow no longer slows them down. */
  slowTicks: number;
  /** What they have picked up in a last stand. */
  finds: Finds;
};

export function freshSoldier(feet: Position, loadout: Loadout): Soldier {
  return { body: standingAt(feet), arms: armsOf(loadout), isAlive: true, ...UNHURT };
}

const UNHURT = { isDown: false, slowTicks: 0, finds: NO_FINDS } as const;

/** The health of someone who is unhurt. */
export function fullHealth({ finds }: Pick<Soldier, "finds">): number {
  return FULL_HEALTH + (hasFind(finds, Find.vest) ? VEST_HEALTH : 0);
}

/** Hands a soldier everything that belongs to a loadout. */
export function rearmed(soldier: Soldier, loadout: Loadout): Soldier {
  return { ...soldier, arms: armsOf(loadout) };
}

/** Replaces what a soldier has used up. What they are doing with their weapons goes on. */
export function resupplied(soldier: Soldier): Soldier {
  return withSpares(lacksRefill(soldier) ? withThrown(soldier) : soldier);
}

/** Gives a soldier more than they carry by default: one magazine for each weapon, and one more for the utility key. */
export function enriched(soldier: Soldier): Soldier {
  const { arms } = soldier;
  const more = (now: FirearmState, weapon: HandWeapon): FirearmState => ({
    ...now,
    reserve: now.reserve === null ? null : now.reserve + ARSENAL[weapon].magazine,
  });
  const { first, second } = arms.weapons;
  return {
    ...soldier,
    arms: {
      ...arms,
      first: more(arms.first, first),
      second: more(arms.second, second),
      thrownLeft: arms.thrownLeft + 1,
    },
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

function lacksThrown(soldier: Soldier): boolean {
  return soldier.arms.thrownLeft < fullOf(soldier).thrownLeft;
}

/** Whether a box of ammunition holds what they have thrown. */
function lacksRefill(soldier: Soldier): boolean {
  const { thrown } = soldier.arms;
  return UTILITIES[thrown].isRefilled && lacksThrown(soldier);
}

/** Puts a weapon into a soldier's hands. It takes an empty place, or else that of the one in their hands. */
function takenUp(soldier: Soldier, weapon: HandWeapon): Soldier {
  const { arms } = soldier;
  const slot = placeFor(arms, weapon);
  const name = NAMES[slot];
  return {
    ...soldier,
    arms: {
      ...arms,
      weapons: { ...arms.weapons, [name]: weapon },
      [name]: loaded(ARSENAL[weapon]),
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
export function laidDownFor(arms: Arms, weapon: HandWeapon): HandWeapon {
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
    left: { weapon, state: atRest(state) },
  };
}

/** What a soldier lets go of when they die: what they fire with, or else what they stab with. */
export function dropped({ arms }: Soldier): FoundWeapon {
  const { weapons, slot } = arms;
  const name = slot === Slot.blade ? "first" : NAMES[slot];
  return { weapon: weapons[name], state: atRest(arms[name]) };
}

function atRest(state: FirearmState): FirearmState {
  return { ...state, waitTicks: 0, reloadTicks: 0, isTriggerFree: true };
}

const NAMES = { [Slot.first]: "first", [Slot.second]: "second", [Slot.blade]: "blade" } as const;

function placeFor({ slot }: Arms, weapon: HandWeapon): HeldSlot {
  if (ARSENAL[weapon].isBlade) {
    return Slot.blade;
  }
  return slot === Slot.second ? Slot.second : Slot.first;
}

/** What a soldier carries, with everything that belongs to it. */
function fullOf({ arms: { weapons, thrown }, finds }: Soldier): Arms {
  const { first: primary, second: secondary, blade } = weapons;
  const full = armsOf({ primary, secondary, blade, utility: thrown });
  return hasFind(finds, Find.boots) ? { ...full, thrownLeft: full.thrownLeft + 1 } : full;
}

function armsOf({ primary, secondary, blade, utility }: Loadout): Arms {
  return {
    weapons: { first: primary, second: secondary, blade },
    slot: Slot.first,
    drawTicks: 0,
    first: loaded(ARSENAL[primary]),
    second: loaded(ARSENAL[secondary]),
    blade: loaded(ARSENAL[blade]),
    thrown: utility,
    thrownLeft: UTILITIES[utility].count,
    throwTicks: 0,
    blowTicks: 0,
    raiseTicks: 0,
    unrest: 0,
    isBraced: false,
  };
}

/** The weapon in a soldier's hands. */
export function heldWeapon({ weapons, slot }: Pick<Arms, "weapons" | "slot">): HandWeapon {
  return weapons[NAMES[slot]];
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
  const { body, arms, isAlive, finds } = soldier;
  if (!isAlive) {
    // The dead lie still, whatever drives over them.
    return { soldier: { ...soldier, body: stepPlayer(world, body, idle(wish, body), hulls) }, fired: null };
  }
  const input = soldier.isDown ? crawling(wish, isSwimming(body)) : wish;
  const moved = keptOut(world, stepPlayer(world, body, input, hulls, paceOf(soldier, input)), hulls);
  const isAfloat = isSwimming(moved);
  const isBusy = isSprinting(input, moved) || moved.climbTicks > 0 || isAfloat;
  const hasTurnedOver = moved.isProne !== body.isProne;
  const raiseTicks = Math.max(isBusy ? RAISE_TICKS : 0, hasTurnedOver ? TURN_TICKS : 0, arms.raiseTicks - 1);
  const isBraced = moved.isGrounded && !isAfloat && isNearSandbags(world, moved.feet);
  const { arms: next, fired } = stepArms(
    { ...(isAfloat ? unloading(arms) : arms), raiseTicks, isBraced, unrest: unrestAfter(arms.unrest, moved) },
    isAfloat ? { ...input, reload: false, utility: false } : input,
    hasFind(finds, Find.coffee) ? AWAKE_SHARE : 1,
  );
  const slowTicks = Math.max(0, soldier.slowTicks - 1);
  return { soldier: { ...soldier, body: moved, arms: next, slowTicks }, fired };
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
function paceOf({ isDown, slowTicks, finds }: Soldier, input: PlayerInput): number {
  if (isDown) {
    return PACE.down;
  }
  const hasBoots = hasFind(finds, Find.boots);
  if (slowTicks > 0 && !hasBoots) {
    return PACE.slowed;
  }
  return hasBoots && input.sprint ? PACE.boots : 1;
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
export function loadingTicks({ arms, finds }: Pick<Soldier, "arms" | "finds">): number {
  return quickened(ARSENAL[heldWeapon(arms)], hasFind(finds, Find.coffee) ? AWAKE_SHARE : 1).reloadTicks;
}

function quickened(firearm: Firearm, share: number): Firearm {
  return share === 1 ? firearm : { ...firearm, reloadTicks: Math.round(firearm.reloadTicks * share) };
}

/** The slot that is wanted now. */
function slotAfter({ slot: now }: Arms, { slot }: PlayerInput): HeldSlot {
  return slot === Slot.none ? now : slot;
}

function stepThrow(arms: Arms, { utility }: PlayerInput): ArmsStep {
  if (arms.throwTicks !== THROW_TICKS.released) {
    return { arms: { ...arms, throwTicks: arms.throwTicks - 1 }, fired: null };
  }
  if (utility && !UTILITIES[arms.thrown].isWork) {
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
