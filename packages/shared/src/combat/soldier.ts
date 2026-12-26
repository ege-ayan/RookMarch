import type { Position } from "../movement/collision.ts";
import { type Hull, keptOut } from "../movement/hulls.ts";
import { CROUCHED, type PlayerInput, type PlayerState, Slot, STANDING, standingAt } from "../movement/player.ts";
import { stepPlayer } from "../movement/step-player.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { ARSENAL, GRENADE, LAUNCHER, RIFLE, Weapon } from "./arsenal.ts";
import { type FirearmState, loaded, stepFirearm } from "./firearm.ts";

export const FULL_HEALTH = 100;

/** How long it takes until a weapon just taken up can be fired. */
export const DRAW_TICKS = 24;

/** How long a throw takes. The grenade leaves the hand once there are only `released` ticks left. */
export const THROW_TICKS = { all: 40, released: 22 } as const;

/** What a soldier carries. */
export type HandWeapon = typeof Weapon.rifle | typeof Weapon.launcher;

export type Arms = {
  held: HandWeapon;
  /** Ticks until the held weapon is ready. */
  drawTicks: number;
  rifle: FirearmState;
  launcher: FirearmState;
  grenades: number;
  /** Ticks until a throw is over, 0 when there is none. Stands still while a grenade is held ready. */
  throwTicks: number;
};

/** Everything about a soldier that their player predicts. */
export type Soldier = { body: PlayerState; arms: Arms; isAlive: boolean };

export function freshSoldier(feet: Position): Soldier {
  const firearms = { held: Weapon.rifle, drawTicks: 0, rifle: loaded(RIFLE), launcher: loaded(LAUNCHER) };
  const arms = { ...firearms, grenades: GRENADE.magazine, throwTicks: 0 };
  return { body: standingAt(feet), arms, isAlive: true };
}

/** The weapon in a soldier's hands. */
export function heldFirearm(arms: Arms): FirearmState {
  return arms.held === Weapon.rifle ? arms.rifle : arms.launcher;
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
  const moved = keptOut(world, stepPlayer(world, body, played), hulls);
  if (!isAlive) {
    return { soldier: { body: moved, arms, isAlive }, fired: null };
  }
  const { arms: next, fired } = stepArms(arms, input);
  return { soldier: { body: moved, arms: next, isAlive }, fired };
}

type ArmsStep = { arms: Arms; fired: Weapon | null };

function stepArms(arms: Arms, input: PlayerInput): ArmsStep {
  const wanted = wantedWeapon(arms.held, input.slot);
  if (wanted !== arms.held) {
    // Whoever puts a weapon away while reloading starts that over.
    const put = withHeld(arms, { ...heldFirearm(arms), reloadTicks: 0 });
    const changed = { ...put, held: wanted, drawTicks: DRAW_TICKS };
    return changed.throwTicks > 0 ? stepThrow(changed, input) : { arms: changed, fired: null };
  }
  if (arms.throwTicks > 0) {
    return stepThrow(arms, input);
  }
  if (arms.drawTicks > 0) {
    return { arms: { ...arms, drawTicks: arms.drawTicks - 1 }, fired: null };
  }
  if (input.grenade && arms.grenades > 0) {
    const put = withHeld(arms, { ...heldFirearm(arms), reloadTicks: 0 });
    return { arms: { ...put, throwTicks: THROW_TICKS.all }, fired: null };
  }
  const { state, hasFired } = stepFirearm(ARSENAL[arms.held], heldFirearm(arms), input);
  return { arms: withHeld(arms, state), fired: hasFired ? arms.held : null };
}

function stepThrow(arms: Arms, { grenade }: PlayerInput): ArmsStep {
  if (arms.throwTicks !== THROW_TICKS.released) {
    return { arms: { ...arms, throwTicks: arms.throwTicks - 1 }, fired: null };
  }
  if (grenade) {
    return { arms, fired: null };
  }
  const thrown = { ...arms, grenades: arms.grenades - 1, throwTicks: arms.throwTicks - 1 };
  return { arms: thrown, fired: Weapon.grenade };
}

function wantedWeapon(held: HandWeapon, slot: Slot): HandWeapon {
  switch (slot) {
    case Slot.none:
      return held;
    case Slot.first:
      return Weapon.rifle;
    case Slot.second:
      return Weapon.launcher;
  }
}

function withHeld(arms: Arms, state: FirearmState): Arms {
  return arms.held === Weapon.rifle ? { ...arms, rifle: state } : { ...arms, launcher: state };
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
    slot: Slot.none,
  };
}

export function eyesOf({ feet: [x, y, z], isCrouched }: Pick<PlayerState, "feet" | "isCrouched">): Position {
  return [x, y + (isCrouched ? CROUCHED : STANDING).eyes, z];
}
