import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { FirearmState } from "@rookmarch/shared/combat/firearm";
import { gearOf } from "@rookmarch/shared/combat/kits";
import { heldFirearm, heldWeapon } from "@rookmarch/shared/combat/soldier";
import { isOverGround } from "@rookmarch/shared/maps/landscape";
import type { VehiclePoses } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import type { Actor, Ride } from "@rookmarch/shared/vehicles/actor";
import { isBeyondBorder } from "@rookmarch/shared/vehicles/airspace";
import { GUN_TRAITS } from "@rookmarch/shared/vehicles/fixed-gun";
import type { PlaneState } from "@rookmarch/shared/vehicles/plane";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import { TANK_FAULTS, type TankFault } from "@rookmarch/shared/vehicles/tank-faults";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { planeModel, tankModel, type VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";

import type { HudNight } from "./night-hud-state.ts";
import type { HudZones } from "./zone-hud-state.ts";

/** A weapon of the player and what is left in it. */
export type HudWeapon = {
  weapon: Weapon;
  rounds: number;
  magazine: number;
  isReloading: boolean;
  /** How often it can be loaded again. Null for as often as the player likes. */
  spares: number | null;
};

/** What a soldier on foot has besides their weapons. */
export type HudGear = {
  /** Null for a kit with nothing to throw. */
  thrown: { weapon: Weapon; left: number } | null;
  /** Walls of sandbags left. Null for a kit without any. */
  sandbags: number | null;
};

/** What a pilot has to do something about, as the HUD words it. */
export const Alarm = { lowFuel: 0, noFuel: 1, turningBack: 2, pullUp: 3 } as const;
export type Alarm = (typeof Alarm)[keyof typeof Alarm];

/** The vehicle that the player sits in. */
export type HudVehicle = {
  seat: Seat;
  /** Null for what does not break. */
  condition: { model: VehicleModel; health: number; full: number } | null;
  /** What is broken in it, as far as its driver knows, and for how many seconds more. */
  faults: readonly { fault: TankFault; seconds: number }[];
  /** Somebody else sits in it, too. */
  hasCompany: boolean;
};

/** What a pilot must know of their flight. */
export type HudFlight = {
  /** Kilometres per hour. */
  speed: number;
  /** Metres above the lowest ground. */
  altitude: number;
  /** Seconds that the engine still runs. */
  fuel: number;
  /** Null for an aircraft that carries none. */
  bombs: HudWeapon | null;
  alarm: Alarm | null;
  /** Beyond the map nobody could land. */
  canBailOut: boolean;
};

/** On foot, or in one of the vehicles of the team. */
export type HudChoice = {
  /** Null on foot. */
  model: VehicleModel | null;
  isChosen: boolean;
  /** How many the team could send now, and how many it has. */
  ready: number;
  total: number;
  /** Seconds until there is another one. Null when it is not known, as all others are in the field. */
  secondsToNext: number | null;
};

/** What the player can go into battle in, by the numbers of the keys for it. */
export type HudDeployment = {
  /** The player has not been in this battle yet. */
  isBeginning: boolean;
  choices: readonly HudChoice[];
};

/** What the player sees right after their death. */
export type HudAftermath = {
  /** The camera has left the place where they fell. */
  isOnKiller: boolean;
  /** How far away the killer was, null for none. */
  metres: number | null;
};

/** What the player always sees of themselves. */
export type HudState = {
  team: Team;
  health: number;
  /** The one that the player's trigger fires now. */
  weapon: HudWeapon;
  isAiming: boolean;
  /** The player looks through a telescope. */
  isInScope: boolean;
  /** The weapon shoots well only for someone who crouches, and the player stands. */
  mustCrouch: boolean;
  /** Null in a vehicle. */
  gear: HudGear | null;
  /** Null on foot. */
  vehicle: HudVehicle | null;
  /** Null while the player does not fly. */
  flight: HudFlight | null;
  /** What the key for it does with the seat that the player could take now. */
  boarding: string | null;
  /** Seconds until the player may be back in the match, null while they live. */
  respawnSeconds: number | null;
  /** Null while the player lives, and once they choose how to come back. */
  aftermath: HudAftermath | null;
  /** Null while the player has nothing to choose. */
  deployment: HudDeployment | null;
  /** The player stands where they could take a vehicle, and need only look at the map for that. */
  isAtBase: boolean;
  isMapOpen: boolean;
  /** Seconds until the match ends, or the next one begins. */
  secondsLeft: number | null;
  /** Null in a match between two teams. */
  night: HudNight | null;
  /** Null in a match that is not about them. */
  zones: HudZones | null;
  /** The player asks for the scoreboard. */
  wantsScores: boolean;
};

/** Numbers that change all the time are shown in such steps, or nobody could read them. */
const STEP = { speed: 5, altitude: 5 } as const;
const KILOMETRES_PER_HOUR = 3.6;
/** With less fuel than for so many seconds it is time to go home. */
const LOW_FUEL_SECONDS = 25;
/** About where the ground of every map lies, in metres. */
const GROUND_METRES = 20;

/** The weapon that an actor's trigger fires, and its state. */
export function weaponOf({ soldier, ride }: Actor): { weapon: Weapon; state: FirearmState } {
  if (ride === null) {
    return { weapon: heldWeapon(soldier.arms), state: heldFirearm(soldier.arms) };
  }
  switch (ride.seat) {
    case Seat.driver:
      return { weapon: tankTraits(ride.tank).gun, state: ride.tank.gun };
    case Seat.gunner:
      return { weapon: Weapon.machineGun, state: ride.machineGun };
    case Seat.pilot:
      return { weapon: planeTraits(ride.plane).guns, state: ride.plane.guns };
    case Seat.gun:
      return { weapon: GUN_TRAITS[ride.kind].weapon, state: ride.gun };
  }
}

export function hudWeapon({ weapon, state: { rounds, reloadTicks, spares } }: ReturnType<typeof weaponOf>): HudWeapon {
  return { weapon, rounds, magazine: ARSENAL[weapon].magazine, isReloading: reloadTicks > 0, spares };
}

/** Null for whoever sits in a vehicle. `sandbags` is how many walls the player has left. */
export function hudGear({ soldier: { arms }, ride }: Actor, sandbags: number): HudGear | null {
  const gear = gearOf(arms.outfit);
  return ride === null
    ? {
        thrown: gear.thrown === null ? null : { weapon: gear.thrown.weapon, left: arms.thrownLeft },
        sandbags: gear.sandbags === 0 ? null : sandbags,
      }
    : null;
}

export function hudVehicle(ride: Ride, { tanks, planes }: VehiclePoses): HudVehicle {
  const { seat } = ride;
  switch (seat) {
    case Seat.driver:
    case Seat.gunner: {
      const tank = tanks.find(({ id }) => id === ride.tankId);
      if (tank === undefined) {
        return { seat, condition: null, faults: [], hasCompany: false };
      }
      const { health } = tankTraits(tank);
      const companion = seat === Seat.driver ? tank.gunnerId : tank.driverId;
      const condition = { model: tankModel(tank), health: tank.health, full: health };
      const faults = ride.seat === Seat.driver ? ride.tank.faults : null;
      const broken = faults === null ? [] : TANK_FAULTS.filter((fault) => faults[fault] > 0);
      return {
        seat,
        condition,
        faults: broken.map((fault) => ({ fault, seconds: secondsLeft(faults?.[fault] ?? 0) })),
        hasCompany: companion !== null,
      };
    }
    case Seat.pilot: {
      const plane = planes.find(({ id }) => id === ride.planeId);
      const { health: full } = planeTraits(ride.plane);
      const condition = plane === undefined ? null : { model: planeModel(plane), health: plane.health, full };
      return { seat, condition, faults: [], hasCompany: false };
    }
    case Seat.gun:
      return { seat, condition: null, faults: [], hasCompany: false };
  }
}

/** `isDiving` is whether the aircraft would soon hit something if it went on like this. */
export function hudFlight(plane: PlaneState, isDiving: boolean): HudFlight {
  const { place, speed, bombs, fuel } = plane;
  const { bombs: weapon } = planeTraits(plane);
  const seconds = Math.ceil(fuel / TICKS_PER_SECOND);
  const alarms = [
    { alarm: Alarm.pullUp, isDue: isDiving },
    { alarm: Alarm.turningBack, isDue: isBeyondBorder(place) },
    { alarm: Alarm.noFuel, isDue: seconds === 0 },
    { alarm: Alarm.lowFuel, isDue: seconds < LOW_FUEL_SECONDS },
  ];
  return {
    fuel: seconds,
    speed: inSteps(speed * KILOMETRES_PER_HOUR, STEP.speed),
    altitude: inSteps(place[1] - GROUND_METRES, STEP.altitude),
    bombs: weapon === null ? null : hudWeapon({ weapon, state: bombs }),
    alarm: alarms.find(({ isDue }) => isDue)?.alarm ?? null,
    canBailOut: isOverGround(place),
  };
}

export function secondsLeft(ticks: number): number {
  return Math.ceil(ticks / TICKS_PER_SECOND);
}

function inSteps(value: number, step: number): number {
  return Math.round(value / step) * step;
}
