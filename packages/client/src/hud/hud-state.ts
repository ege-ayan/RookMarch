import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { FirearmState } from "@rookmarch/shared/combat/firearm";
import { heldFirearm, heldWeapon } from "@rookmarch/shared/combat/soldier";
import { isOverGround } from "@rookmarch/shared/maps/landscape";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import type { Actor } from "@rookmarch/shared/vehicles/actor";
import { isBeyondBorder } from "@rookmarch/shared/vehicles/airspace";
import type { PlaneState } from "@rookmarch/shared/vehicles/plane";
import { Seat } from "@rookmarch/shared/vehicles/seats";

/** A weapon of the player and what is left in it. */
export type HudWeapon = { weapon: Weapon; rounds: number; magazine: number; isReloading: boolean };

/** What a pilot must know of their flight. */
export type HudFlight = {
  /** Kilometres per hour. */
  speed: number;
  /** Metres above the lowest ground. */
  altitude: number;
  bombs: HudWeapon;
  /** The aircraft has left the battle and turns around by itself. */
  isTurningBack: boolean;
  /** Beyond the map nobody could land. */
  canBailOut: boolean;
};

/** What the player always sees of themselves. */
export type HudState = {
  team: Team;
  health: number;
  /** The one that the player's trigger fires now. */
  weapon: HudWeapon;
  isAiming: boolean;
  /** Null in a vehicle, where nobody throws any. */
  grenades: number | null;
  /** Null on foot. `health` is null for what does not break. */
  vehicle: { seat: Seat; health: number | null; hasCompany: boolean } | null;
  /** Null while the player does not fly. */
  flight: HudFlight | null;
  /** The seat that the player could take now. */
  seatInReach: Seat | null;
  /** Seconds until the player is back in the match, null while they live. */
  respawnSeconds: number | null;
  /** Seconds until the match ends, or the next one begins. */
  secondsLeft: number | null;
  /** The player asks for the scoreboard. */
  wantsScores: boolean;
};

/** Numbers that change all the time are shown in such steps, or nobody could read them. */
const STEP = { speed: 5, altitude: 5 } as const;
const KILOMETRES_PER_HOUR = 3.6;
/** Where the ground of the village lies, in metres. */
const GROUND_METRES = 14;

/** The weapon that an actor's trigger fires, and its state. */
export function weaponOf({ soldier, ride }: Actor): { weapon: Weapon; state: FirearmState } {
  if (ride === null) {
    return { weapon: heldWeapon(soldier.arms), state: heldFirearm(soldier.arms) };
  }
  switch (ride.seat) {
    case Seat.driver:
      return { weapon: Weapon.cannon, state: ride.tank.gun };
    case Seat.gunner:
      return { weapon: Weapon.machineGun, state: ride.machineGun };
    case Seat.pilot:
      return { weapon: Weapon.wingGuns, state: ride.plane.guns };
    case Seat.flak:
      return { weapon: Weapon.flak, state: ride.gun };
  }
}

export function hudWeapon({ weapon, state: { rounds, reloadTicks } }: ReturnType<typeof weaponOf>): HudWeapon {
  return { weapon, rounds, magazine: ARSENAL[weapon].magazine, isReloading: reloadTicks > 0 };
}

export function hudFlight({ place, speed, bombs }: PlaneState): HudFlight {
  return {
    speed: inSteps(speed * KILOMETRES_PER_HOUR, STEP.speed),
    altitude: inSteps(place[1] - GROUND_METRES, STEP.altitude),
    bombs: hudWeapon({ weapon: Weapon.bomb, state: bombs }),
    isTurningBack: isBeyondBorder(place),
    canBailOut: isOverGround(place),
  };
}

export function secondsLeft(ticks: number): number | null {
  return ticks === 0 ? null : Math.ceil(ticks / TICKS_PER_SECOND);
}

function inSteps(value: number, step: number): number {
  return Math.round(value / step) * step;
}
