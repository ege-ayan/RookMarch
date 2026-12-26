import type { Position } from "../movement/collision.ts";
import { type Hull, keptOut } from "../movement/hulls.ts";
import { CROUCHED, type PlayerInput, type PlayerState, Slot, STANDING, standingAt } from "../movement/player.ts";
import { isSprinting, stepPlayer } from "../movement/step-player.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { ARSENAL, type HandWeapon, Weapon } from "./arsenal.ts";
import { type FirearmState, loaded, NO_FIREARM, stepFirearm } from "./firearm.ts";
import { gearOf, type Outfit } from "./kits.ts";

export const FULL_HEALTH = 100;

/** How long it takes until a weapon just taken up can be fired. */
export const DRAW_TICKS = 24;

/** How long it takes to bring a weapon up after a sprint. */
const RAISE_TICKS = 14;

/** The hands of someone who jumps are as unsteady as they get. They take a second to calm down. */
export const MOST_UNREST = 60;
const UNREST = { perSpeed: 8, gain: 6, loss: 1 } as const;

/** How long a throw takes. The grenade leaves the hand once there are only `released` ticks left. */
export const THROW_TICKS = { all: 40, released: 22 } as const;

export type Arms = {
  outfit: Outfit;
  /** Whether the second weapon of the gear is in their hands, and not the first. */
  holdsSecond: boolean;
  /** Ticks until the held weapon is ready. */
  drawTicks: number;
  first: FirearmState;
  second: FirearmState;
  /** How many grenades, or whatever else they throw, are left. */
  thrownLeft: number;
  /** Ticks until a throw is over, 0 when there is none. Stands still while a grenade is held ready. */
  throwTicks: number;
  /** Ticks until the weapon is up again after a sprint. */
  raiseTicks: number;
  /** How unsteady the last steps have made the hands, from 0 to `MOST_UNREST`. */
  unrest: number;
};

/** Everything about a soldier that their player predicts. */
export type Soldier = { body: PlayerState; arms: Arms; isAlive: boolean };

export function freshSoldier(feet: Position, outfit: Outfit): Soldier {
  return { body: standingAt(feet), arms: fullArms(outfit), isAlive: true };
}

/** Hands a soldier the whole gear of an outfit, loaded. */
export function rearmed(soldier: Soldier, outfit: Outfit): Soldier {
  return { ...soldier, arms: fullArms(outfit) };
}

/** Replaces what a soldier has used up. What they are doing with their weapons goes on. */
export function resupplied(soldier: Soldier): Soldier {
  const { arms } = soldier;
  const full = fullArms(arms.outfit);
  const thrownLeft = canRefill(arms.outfit) ? full.thrownLeft : arms.thrownLeft;
  const first = { ...arms.first, spares: full.first.spares };
  const second = { ...arms.second, spares: full.second.spares };
  return { ...soldier, arms: { ...arms, thrownLeft, first, second } };
}

/** Whether `resupplied` would give this soldier anything. */
export function needsSupplies({ arms }: Soldier): boolean {
  const full = fullArms(arms.outfit);
  return (
    (canRefill(arms.outfit) && arms.thrownLeft < full.thrownLeft) ||
    arms.first.spares !== full.first.spares ||
    arms.second.spares !== full.second.spares
  );
}

/** A box of ammunition holds no further boxes. */
function canRefill(outfit: Outfit): boolean {
  return gearOf(outfit).thrown?.weapon !== Weapon.ammoBox;
}

function fullArms(outfit: Outfit): Arms {
  const { first, second, thrown } = gearOf(outfit);
  return {
    outfit,
    holdsSecond: false,
    drawTicks: 0,
    first: loaded(ARSENAL[first]),
    second: second === null ? NO_FIREARM : loaded(ARSENAL[second]),
    thrownLeft: thrown?.count ?? 0,
    throwTicks: 0,
    raiseTicks: 0,
    unrest: 0,
  };
}

/** The weapon in a soldier's hands. */
export function heldWeapon({ outfit, holdsSecond }: Pick<Arms, "outfit" | "holdsSecond">): HandWeapon {
  const { first, second } = gearOf(outfit);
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
  { body, arms, isAlive }: Soldier,
  input: PlayerInput,
  hulls: readonly Hull[],
): { soldier: Soldier; fired: Weapon | null } {
  const played = isAlive ? input : idle(input, body);
  const stepped = stepPlayer(world, body, played, hulls);
  if (!isAlive) {
    // The dead lie still, whatever drives over them.
    return { soldier: { body: stepped, arms, isAlive }, fired: null };
  }
  const moved = keptOut(world, stepped, hulls);
  const raiseTicks = isSprinting(input, moved) ? RAISE_TICKS : Math.max(0, arms.raiseTicks - 1);
  const { arms: next, fired } = stepArms({ ...arms, raiseTicks, unrest: unrestAfter(arms.unrest, moved) }, input);
  return { soldier: { body: moved, arms: next, isAlive }, fired };
}

type ArmsStep = { arms: Arms; fired: Weapon | null };

/** The hands get unsteady at once, and calm down slowly. */
function unrestAfter(unrest: number, { velocity, isGrounded }: PlayerState): number {
  const speed = Math.hypot(velocity[0], velocity[2]);
  const wanted = isGrounded ? Math.min(MOST_UNREST, Math.round(speed * UNREST.perSpeed)) : MOST_UNREST;
  return unrest < wanted ? Math.min(wanted, unrest + UNREST.gain) : Math.max(wanted, unrest - UNREST.loss);
}

function stepArms(arms: Arms, input: PlayerInput): ArmsStep {
  const holdsSecond = slotAfter(arms, input) === Slot.second;
  if (holdsSecond !== arms.holdsSecond) {
    // Whoever puts a weapon away while reloading starts that over.
    const put = withHeld(arms, { ...heldFirearm(arms), reloadTicks: 0 });
    const changed = { ...put, holdsSecond, drawTicks: DRAW_TICKS };
    return changed.throwTicks > 0 ? stepThrow(changed, input) : { arms: changed, fired: null };
  }
  if (arms.throwTicks > 0) {
    return stepThrow(arms, input);
  }
  if (arms.drawTicks > 0) {
    return { arms: { ...arms, drawTicks: arms.drawTicks - 1 }, fired: null };
  }
  if (input.grenade && arms.thrownLeft > 0) {
    const put = withHeld(arms, { ...heldFirearm(arms), reloadTicks: 0 });
    return { arms: { ...put, throwTicks: THROW_TICKS.all }, fired: null };
  }
  const held = heldWeapon(arms);
  // Nobody fires on the run, but a blade is always at hand.
  const isUp = arms.raiseTicks === 0 || ARSENAL[held].isBlade;
  const trigger = { fire: input.fire && isUp, reload: input.reload };
  const { state, hasFired } = stepFirearm(ARSENAL[held], heldFirearm(arms), trigger);
  return { arms: withHeld(arms, state), fired: hasFired ? held : null };
}

/** The weapon that is wanted now. Whoever has only one keeps it. */
function slotAfter({ outfit, holdsSecond }: Arms, { slot }: PlayerInput): Slot {
  const wanted = slot === Slot.none ? holdsSecond : slot === Slot.second;
  return wanted && gearOf(outfit).second !== null ? Slot.second : Slot.first;
}

function stepThrow(arms: Arms, { grenade }: PlayerInput): ArmsStep {
  if (arms.throwTicks !== THROW_TICKS.released) {
    return { arms: { ...arms, throwTicks: arms.throwTicks - 1 }, fired: null };
  }
  if (grenade) {
    return { arms, fired: null };
  }
  const next = { ...arms, thrownLeft: arms.thrownLeft - 1, throwTicks: arms.throwTicks - 1 };
  return { arms: next, fired: gearOf(arms.outfit).thrown?.weapon ?? null };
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
    use: false,
    build: false,
    slot: Slot.none,
  };
}

export function eyesOf({ feet: [x, y, z], isCrouched }: Pick<PlayerState, "feet" | "isCrouched">): Position {
  return [x, y + (isCrouched ? CROUCHED : STANDING).eyes, z];
}
