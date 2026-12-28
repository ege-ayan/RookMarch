import type { Position } from "../movement/collision.ts";
import { type Hull, keptOut } from "../movement/hulls.ts";
import { CROUCHED, type PlayerInput, type PlayerState, Slot, STANDING, standingAt } from "../movement/player.ts";
import { isSprinting, stepPlayer } from "../movement/step-player.ts";
import { nightSpares } from "../night/ammunition.ts";
import { hasRation, NO_RATIONS, Ration, type Rations } from "../night/rations.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { ARSENAL, type HandWeapon, type ThrownWeapon, Weapon } from "./arsenal.ts";
import { type Butt, buttOf, landingTicks } from "./butts.ts";
import { type Firearm, type FirearmState, loaded, NO_FIREARM, stepFirearm } from "./firearm.ts";
import { gearOf, type Outfit } from "./kits.ts";

export const FULL_HEALTH = 100;
const IRON_HEALTH = 150;

/** How long it takes until a weapon just taken up can be fired. */
export const DRAW_TICKS = 24;

/** How long it takes to bring a weapon up after a sprint. */
const RAISE_TICKS = 14;

/** The hands of someone who jumps are as unsteady as they get. They take a second to calm down. */
export const MOST_UNREST = 60;
const UNREST = { perSpeed: 8, gain: 6, loss: 1 } as const;

/** How long a throw takes. The grenade leaves the hand once there are only `released` ticks left. */
export const THROW_TICKS = { all: 40, released: 22 } as const;

/** How fast someone moves whom a blow has just hit, and who crawls because they cannot stand, as shares of their speed. */
const PACE = { slowed: 0.6, down: 0.45, socks: 1.1 } as const;
/** How long a blow slows someone down. */
export const SLOW_TICKS = 24;
/** The share of the time to load and to draw that is left to whoever is wide awake. */
const AWAKE_SHARE = 0.65;

/** The one or two weapons that someone carries. */
export type Pair = { first: HandWeapon; second: HandWeapon | null };

export type Arms = {
  outfit: Outfit;
  /** Those of the outfit, unless they have got others since. */
  weapons: Pair;
  /** Has only so much ammunition, as in the night. */
  isRationed: boolean;
  /** Whether the second weapon of the gear is in their hands, and not the first. */
  holdsSecond: boolean;
  /** Ticks until the held weapon is ready. */
  drawTicks: number;
  first: FirearmState;
  second: FirearmState;
  /** That of the outfit, unless they have got something else since. Null for nothing. */
  thrown: ThrownWeapon | null;
  /** How many grenades, or whatever else they throw, are left. */
  thrownLeft: number;
  /** Ticks until a throw is over, 0 when there is none. Stands still while a grenade is held ready. */
  throwTicks: number;
  /** Ticks until a blow with the butt is over, 0 when there is none. */
  blowTicks: number;
  /** Ticks until the weapon is up again after a sprint. */
  raiseTicks: number;
  /** How unsteady the last steps have made the hands, from 0 to `MOST_UNREST`. */
  unrest: number;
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
  rations: Rations;
};

export function freshSoldier(feet: Position, outfit: Outfit): Soldier {
  return { body: standingAt(feet), arms: fullArms(outfit), isAlive: true, ...UNHURT };
}

const UNHURT = { isDown: false, isPinned: false, slowTicks: 0, rations: NO_RATIONS } as const;

/** The health of someone who is unhurt. */
export function fullHealth({ rations }: Pick<Soldier, "rations">): number {
  return hasRation(rations, Ration.iron) ? IRON_HEALTH : FULL_HEALTH;
}

/** Hands a soldier the whole gear of an outfit, loaded. */
export function rearmed(soldier: Soldier, outfit: Outfit): Soldier {
  return { ...soldier, arms: fullArms(outfit) };
}

/** Replaces what a soldier has used up. What they are doing with their weapons goes on. */
export function resupplied(soldier: Soldier): Soldier {
  return withSpares(lacksThrown(soldier) ? withThrown(soldier) : soldier);
}

/** Whether `resupplied` would give this soldier anything. */
export function needsSupplies(soldier: Soldier): boolean {
  return lacksThrown(soldier) || lacksSpares(soldier);
}

/** Gives a soldier so many magazines for each weapon, but no more than they can carry. */
export function withSpares(soldier: Soldier, magazines: number = Number.POSITIVE_INFINITY): Soldier {
  const { arms } = soldier;
  const full = fullOf(soldier);
  const more = (now: FirearmState, most: FirearmState): FirearmState => ({
    ...now,
    spares: now.spares === null || most.spares === null ? most.spares : Math.min(most.spares, now.spares + magazines),
  });
  return { ...soldier, arms: { ...arms, first: more(arms.first, full.first), second: more(arms.second, full.second) } };
}

export function lacksSpares(soldier: Soldier): boolean {
  const { arms } = soldier;
  const full = fullOf(soldier);
  return arms.first.spares !== full.first.spares || arms.second.spares !== full.second.spares;
}

/** Gives a soldier all the grenades of their kit, or whatever else belongs to it. */
export function withThrown(soldier: Soldier): Soldier {
  const { thrownLeft } = fullOf(soldier);
  return { ...soldier, arms: { ...soldier.arms, thrownLeft } };
}

/** Never true for boxes of ammunition, as none holds further ones. */
export function lacksThrown(soldier: Soldier): boolean {
  const { arms } = soldier;
  return arms.thrown !== Weapon.ammoBox && arms.thrownLeft < fullOf(soldier).thrownLeft;
}

/** Puts a weapon into a soldier's hands, instead of the one that is there if they already have two. */
export function takenUp(soldier: Soldier, weapon: HandWeapon): Soldier {
  const { arms, rations } = soldier;
  const isSecond = arms.holdsSecond || arms.weapons.second === null;
  const state = stocked(weapon, arms.isRationed, rations);
  const changed = isSecond
    ? { weapons: { ...arms.weapons, second: weapon }, second: state }
    : { weapons: { ...arms.weapons, first: weapon }, first: state };
  return {
    ...soldier,
    arms: { ...arms, ...changed, holdsSecond: isSecond, drawTicks: DRAW_TICKS, throwTicks: 0, blowTicks: 0 },
  };
}

function fullOf({ arms, rations }: Soldier): Arms {
  return fullArms(arms.outfit, { ...arms, rations });
}

/** How many somebody carries of what they do not have from their kit. */
const THROWN_CARRIED = 3;

/** Lets a soldier throw something else from now on. */
export function throwing(soldier: Soldier, thrown: ThrownWeapon): Soldier {
  return withThrown({ ...soldier, arms: { ...soldier.arms, thrown } });
}

/** Everything that belongs to an outfit, or to one whose weapons are not the usual ones. */
function fullArms(
  outfit: Outfit,
  changed?: Pick<Arms, "weapons" | "isRationed" | "thrown"> & Pick<Soldier, "rations">,
): Arms {
  const { thrown: usualThrown, ...usual } = gearOf(outfit);
  const thrown = changed === undefined ? (usualThrown?.weapon ?? null) : changed.thrown;
  const thrownCarried = usualThrown !== null && thrown === usualThrown.weapon ? usualThrown.count : THROWN_CARRIED;
  const { first, second } = changed?.weapons ?? usual;
  const isRationed = changed?.isRationed ?? false;
  const rations = changed?.rations ?? NO_RATIONS;
  return {
    outfit,
    weapons: { first, second },
    isRationed,
    holdsSecond: false,
    drawTicks: 0,
    first: stocked(first, isRationed, rations),
    second: second === null ? NO_FIREARM : stocked(second, isRationed, rations),
    thrown,
    thrownLeft: thrown === null ? 0 : thrownCarried + (hasRation(rations, Ration.pockets) ? 1 : 0),
    throwTicks: 0,
    blowTicks: 0,
    raiseTicks: 0,
    unrest: 0,
  };
}

/** A loaded weapon and all the ammunition that belongs to it. */
export function stocked(weapon: HandWeapon, isRationed: boolean, rations: Rations): FirearmState {
  const firearm = ARSENAL[weapon];
  return { ...loaded(firearm), spares: isRationed ? nightSpares(firearm, rations) : firearm.spares };
}

/** The same soldier for a night, with only so much ammunition. */
export function rationed(soldier: Soldier): Soldier {
  const { arms, rations } = soldier;
  return { ...soldier, arms: fullArms(arms.outfit, { ...arms, isRationed: true, rations }) };
}

/** The weapon in a soldier's hands. */
export function heldWeapon({
  weapons: { first, second },
  holdsSecond,
}: Pick<Arms, "weapons" | "holdsSecond">): HandWeapon {
  return holdsSecond && second !== null ? second : first;
}

export function heldFirearm(arms: Arms): FirearmState {
  return arms.holdsSecond ? arms.second : arms.first;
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
  const { body, arms, isAlive, rations } = soldier;
  if (!isAlive) {
    // The dead lie still, whatever drives over them.
    return { soldier: { ...soldier, body: stepPlayer(world, body, idle(wish, body), hulls) }, fired: null };
  }
  const input = wishOf(soldier, wish);
  const stepped = stepPlayer(world, body, input, hulls, paceOf(soldier, input));
  const moved = keptOut(world, stepped, hulls);
  const raiseTicks = isSprinting(input, moved) ? RAISE_TICKS : Math.max(0, arms.raiseTicks - 1);
  const { arms: next, fired } = stepArms(
    { ...arms, raiseTicks, unrest: unrestAfter(arms.unrest, moved) },
    input,
    hasRation(rations, Ration.coffee) ? AWAKE_SHARE : 1,
  );
  const slowTicks = Math.max(0, soldier.slowTicks - 1);
  return { soldier: { ...soldier, body: moved, arms: next, slowTicks }, fired };
}

/** What someone can do of what they want to. */
function wishOf({ body, isDown, isPinned }: Soldier, wish: PlayerInput): PlayerInput {
  if (isPinned) {
    return idle(wish, body);
  }
  return isDown ? crawling(wish) : wish;
}

/** Whoever is down can only drag themselves along and fire. */
function crawling(input: PlayerInput): PlayerInput {
  return {
    ...input,
    crouch: true,
    jump: false,
    sprint: false,
    grenade: false,
    melee: false,
    build: false,
    slot: Slot.none,
  };
}

/** How fast someone moves, as a share of what is usual. */
function paceOf({ isDown, slowTicks, rations }: Soldier, input: PlayerInput): number {
  if (isDown) {
    return PACE.down;
  }
  const hasSocks = hasRation(rations, Ration.socks);
  if (slowTicks > 0 && !hasSocks) {
    return PACE.slowed;
  }
  return hasSocks && input.sprint ? PACE.socks : 1;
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
  const holdsSecond = slotAfter(arms, input) === Slot.second;
  if (holdsSecond !== arms.holdsSecond) {
    const changed = { ...unloading(arms), blowTicks: 0, holdsSecond, drawTicks: Math.round(DRAW_TICKS * share) };
    return changed.throwTicks > 0 ? stepThrow(changed, input) : { arms: changed, fired: null };
  }
  if (arms.throwTicks > 0) {
    return stepThrow(arms, input);
  }
  if (arms.drawTicks > 0) {
    return { arms: { ...arms, drawTicks: arms.drawTicks - 1 }, fired: null };
  }
  const held = heldWeapon(arms);
  const butt = buttOf(held);
  if (butt !== null && (arms.blowTicks > 0 || input.melee)) {
    return stepBlow(arms, butt);
  }
  if (input.grenade && arms.thrownLeft > 0) {
    return { arms: { ...unloading(arms), throwTicks: THROW_TICKS.all }, fired: null };
  }
  // Nobody fires on the run, but a blade is always at hand.
  const isUp = arms.raiseTicks === 0 || ARSENAL[held].isBlade;
  const isPulled = input.fire || (input.melee && butt === null);
  const trigger = { fire: isPulled && isUp, reload: input.reload };
  const { state, hasFired } = stepFirearm(quickened(ARSENAL[held], share), heldFirearm(arms), trigger);
  return { arms: withHeld(arms, state), fired: hasFired ? held : null };
}

/** A blow goes on whatever its holder does. It costs them what they have loaded so far. */
function stepBlow(arms: Arms, butt: Butt): ArmsStep {
  const blowTicks = (arms.blowTicks > 0 ? arms.blowTicks : butt.ticks) - 1;
  const firearm = heldFirearm(arms);
  const next = withHeld(arms, { ...firearm, reloadTicks: 0, waitTicks: Math.max(0, firearm.waitTicks - 1) });
  return { arms: { ...next, blowTicks }, fired: blowTicks === landingTicks(butt) ? Weapon.butt : null };
}

/** Whoever stops loading starts that over. */
function unloading(arms: Arms): Arms {
  return withHeld(arms, { ...heldFirearm(arms), reloadTicks: 0 });
}

function quickened(firearm: Firearm, share: number): Firearm {
  return share === 1 ? firearm : { ...firearm, reloadTicks: Math.round(firearm.reloadTicks * share) };
}

/** The weapon that is wanted now. Whoever has only one keeps it. */
function slotAfter({ weapons, holdsSecond }: Arms, { slot }: PlayerInput): Slot {
  const wanted = slot === Slot.none ? holdsSecond : slot === Slot.second;
  return wanted && weapons.second !== null ? Slot.second : Slot.first;
}

function stepThrow(arms: Arms, { grenade }: PlayerInput): ArmsStep {
  if (arms.throwTicks !== THROW_TICKS.released) {
    return { arms: { ...arms, throwTicks: arms.throwTicks - 1 }, fired: null };
  }
  if (grenade) {
    return { arms, fired: null };
  }
  const next = { ...arms, thrownLeft: arms.thrownLeft - 1, throwTicks: arms.throwTicks - 1 };
  return { arms: next, fired: arms.thrown };
}

function withHeld(arms: Arms, state: FirearmState): Arms {
  return arms.holdsSecond ? { ...arms, second: state } : { ...arms, first: state };
}

/** Looks the same way and keeps the stance, but does nothing. */
export function idle(
  { yaw, pitch }: Pick<PlayerInput, "yaw" | "pitch">,
  { isCrouched }: Pick<PlayerState, "isCrouched">,
): PlayerInput {
  return {
    yaw,
    pitch,
    crouch: isCrouched,
    forward: 0,
    right: 0,
    jump: false,
    sprint: false,
    fire: false,
    aim: false,
    reload: false,
    grenade: false,
    melee: false,
    use: false,
    build: false,
    slot: Slot.none,
  };
}

export function eyesOf({ feet: [x, y, z], isCrouched }: Pick<PlayerState, "feet" | "isCrouched">): Position {
  return [x, y + (isCrouched ? CROUCHED : STANDING).eyes, z];
}
