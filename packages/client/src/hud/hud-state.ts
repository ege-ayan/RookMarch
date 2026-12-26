import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { FirearmState } from "@rookmarch/shared/combat/firearm";
import { heldFirearm } from "@rookmarch/shared/combat/soldier";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import type { Actor } from "@rookmarch/shared/vehicles/actor";
import { Seat } from "@rookmarch/shared/vehicles/tank";

/** The weapon that the player's trigger fires now. */
export type HudWeapon = { weapon: Weapon; rounds: number; magazine: number; isReloading: boolean };

/** What the player always sees of themselves. */
export type HudState = {
  team: Team;
  health: number;
  weapon: HudWeapon;
  isAiming: boolean;
  /** The tank that the player sits in, null on foot. */
  tank: { health: number; seat: Seat; hasCompany: boolean } | null;
  /** The seat that the player could take now. */
  seatInReach: Seat | null;
  /** Seconds until the player is back in the match, null while they live. */
  respawnSeconds: number | null;
};

/** The weapon that an actor's trigger fires, and its state. */
export function weaponOf({ soldier, ride }: Actor): { weapon: Weapon; state: FirearmState } {
  if (ride === null) {
    return { weapon: soldier.arms.held, state: heldFirearm(soldier.arms) };
  }
  return ride.seat === Seat.driver
    ? { weapon: Weapon.cannon, state: ride.tank.gun }
    : { weapon: Weapon.machineGun, state: ride.machineGun };
}

export function hudWeapon(actor: Actor): HudWeapon {
  const { weapon, state } = weaponOf(actor);
  const { rounds, reloadTicks } = state;
  return { weapon, rounds, magazine: ARSENAL[weapon].magazine, isReloading: reloadTicks > 0 };
}

export function secondsLeft(ticks: number): number | null {
  return ticks === 0 ? null : Math.ceil(ticks / TICKS_PER_SECOND);
}
