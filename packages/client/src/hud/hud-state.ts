import { ARSENAL, type HandWeapon, type Weapon } from "@rookmarch/shared/combat/arsenal";
import type { FirearmState } from "@rookmarch/shared/combat/firearm";
import { heldFirearm, heldWeapon, loadingTicks } from "@rookmarch/shared/combat/soldier";
import type { Medal } from "@rookmarch/shared/honours";
import { isOverGround } from "@rookmarch/shared/maps/landscape";
import { shortestTurn } from "@rookmarch/shared/movement/angles";
import { Slot } from "@rookmarch/shared/movement/player";
import { isDiving, isSwimming, MOST_AIR_TICKS } from "@rookmarch/shared/movement/swimming";
import type { VehiclePoses } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { StrongholdKind } from "@rookmarch/shared/strongholds";
import type { Team } from "@rookmarch/shared/team";
import type { Actor, Ride } from "@rookmarch/shared/vehicles/actor";
import { isBeyondBorder } from "@rookmarch/shared/vehicles/airspace";
import { GUN_TRAITS } from "@rookmarch/shared/vehicles/fixed-gun";
import type { PlaneState } from "@rookmarch/shared/vehicles/plane";
import { PLANE_FAULTS, type PlaneFault, PlanePart } from "@rookmarch/shared/vehicles/plane-faults";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import type { TankState } from "@rookmarch/shared/vehicles/tank";
import { TANK_FAULTS, type TankFault } from "@rookmarch/shared/vehicles/tank-faults";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { planeModel, tankModel, type VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";
import { MathUtils } from "three";

import type { Lamp } from "../controls/controls.ts";
import type { Holder } from "../scene/zones/holder.ts";
import type { HudPrompt } from "./hud-prompt.ts";
import type { HudStand } from "./stand-hud-state.ts";
import type { HudZones } from "./zone-hud-state.ts";

/** A weapon of the player and what is left in it. */
export type HudWeapon = {
  weapon: Weapon;
  rounds: number;
  magazine: number;
  isReloading: boolean;
  /** How many rounds are left to load. Null for no end of them. */
  reserve: number | null;
};

/** One of the weapons that a soldier carries, with the number key that takes it into their hands. */
export type HudSlot = { key: number; weapon: HandWeapon; isHeld: boolean };

/** What a soldier on foot has. */
export type HudGear = {
  slots: readonly HudSlot[];
  /** What the key for it does. */
  utility: { weapon: Weapon; left: number };
  /** How much the armour under their coat still stops. */
  plates: number;
  /** They rest their weapon on sandbags. */
  isBraced: boolean;
  /** They are in deep water, with their head above it. */
  isAfloat: boolean;
  /** How much of their breath is left, from 0 to 1. Null for whoever has all of it on dry land. */
  breath: number | null;
};

/** The HUD tells so many amounts of breath apart. */
const BREATHS = 50;

/** What a pilot has to do something about, as the HUD words it. */
export const Alarm = { lowFuel: 0, noFuel: 1, turningBack: 2, pullUp: 3, goingDown: 4 } as const;
export type Alarm = (typeof Alarm)[keyof typeof Alarm];

/** What a driver must know of their drive. */
export type HudDrive = {
  /** Kilometres per hour, also backwards. */
  speed: number;
  /** Degrees to the right of straight ahead that the turret points. Null without one. */
  turret: number | null;
};

/** The vehicle that the player sits in. */
export type HudVehicle = {
  seat: Seat;
  /** Null for what does not break. */
  condition: { model: VehicleModel; health: number; full: number } | null;
  /** What is broken in it, as far as its driver knows, and for how many seconds more. */
  faults: readonly { fault: TankFault; seconds: number }[];
  /** Somebody else sits in it, too. */
  hasCompany: boolean;
  /** Null for whoever does not drive on the ground. */
  drive: HudDrive | null;
};

/** What a pilot must know of their flight. */
export type HudFlight = {
  /** Kilometres per hour. */
  speed: number;
  /** Metres above the lowest ground. */
  altitude: number;
  /** Seconds that the engine still runs. */
  fuel: number;
  /** The same with full tanks. */
  fullTanks: number;
  /** Null for an aircraft that carries none. */
  bombs: HudWeapon | null;
  alarm: Alarm | null;
  /** Beyond the map nobody could land. */
  canBailOut: boolean;
  isInCockpit: boolean;
  /** What is broken, and for how many seconds more an engine without oil runs. Null where nothing counts down. */
  faults: readonly { fault: PlaneFault; seconds: number | null }[];
  /** It falls, and all that is left to its pilot is to get out. */
  isLost: boolean;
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

/** A place where the player may come in, or could if their team held it. */
export type HudPoint = {
  number: number;
  name: string;
  /** Null for the base, for a zone and for the front. */
  kind: StrongholdKind | null;
  isFront: boolean;
  isChosen: boolean;
  /** Not while others hold it or are after it. */
  isOpen: boolean;
  holder: Holder;
  /** Where on the map it is, from its upper left corner, in shares of its size. */
  x: number;
  y: number;
};

/** What the player can go into battle in, by the numbers of the keys for it, and where. */
export type HudDeployment = {
  /** The player has not been in this battle yet. */
  isBeginning: boolean;
  /** None for somebody who is in the battle already. */
  points: readonly HudPoint[];
  choices: readonly HudChoice[];
};

/** What the player sees right after their death. */
export type HudAftermath = {
  /** The camera has left the place where they fell. */
  isOnKiller: boolean;
  /** How far away the killer was, null for none. */
  metres: number | null;
};

/** How it stands with the bomb of a match of football. */
export type HudFootball = {
  /** How much of what it can take it has taken, in percent. */
  strain: number;
  /** Seconds until the next one falls, null while there is one. */
  secondsToNext: number | null;
};

/** What the player always sees of themselves. */
export type HudState = {
  team: Team;
  health: number;
  /** The most that they can have now. */
  fullHealth: number;
  /** The one that the player's trigger fires now. Null at the wheel of a car. */
  weapon: HudWeapon | null;
  isAiming: boolean;
  /** The player looks through a telescope. */
  isInScope: boolean;
  /** The weapon shoots well only for someone who crouches, and the player stands. */
  mustCrouch: boolean;
  /** Lies on the ground. */
  isProne: boolean;
  /** Null in a vehicle. */
  gear: HudGear | null;
  /** Null on foot. */
  vehicle: HudVehicle | null;
  /** Null while the player does not fly. */
  flight: HudFlight | null;
  /** What the player has earned in this match, the first one first. */
  medals: readonly Medal[];
  /** What the key to use something does with the seat or the weapon that the player could take now. */
  offer: HudPrompt | null;
  /** Seconds until the player may be back in the match, null while they live. */
  respawnSeconds: number | null;
  /** Null while the player lives, and once they choose how to come back. */
  aftermath: HudAftermath | null;
  /** Null while the player has nothing to choose. */
  deployment: HudDeployment | null;
  /** The player stands where they could take a vehicle, and need only look at the map for that. */
  isAtBase: boolean;
  isMapOpen: boolean;
  /** What the player could light to see more, null when that is lit already or it is day. */
  unlit: Exclude<Lamp, "none"> | null;
  /** Seconds until the match ends, or the next one begins. */
  secondsLeft: number | null;
  /** Null in everything but a last stand. */
  stand: HudStand | null;
  /** The zones of a match that is about them, and the strongholds of the map. Null without any. */
  zones: HudZones | null;
  /** Null in a match of anything else. */
  football: HudFootball | null;
  /** The player asks for the scoreboard. */
  wantsScores: boolean;
};

/** Numbers that change all the time are shown in such steps, or nobody could read them. */
const STEP = { speed: 5, altitude: 5, turret: 3 } as const;
const KILOMETRES_PER_HOUR = 3.6;
/** With less fuel than for so many seconds it is time for a last attack. */
export const LOW_FUEL_SECONDS = 25;
/** About where the ground of every map lies, in metres. */
const GROUND_METRES = 20;

/** The weapon that an actor's trigger fires, and its state. */
export function weaponOf({ soldier, ride }: Actor): { weapon: Weapon; state: FirearmState } {
  if (ride === null) {
    return { weapon: heldWeapon(soldier.arms), state: heldFirearm(soldier.arms) };
  }
  switch (ride.seat) {
    case Seat.driver:
      return { weapon: tankTraits(ride.tank).gun ?? tankTraits(ride.tank).machineGun, state: ride.tank.gun };
    case Seat.gunner:
      return { weapon: ride.weapon, state: ride.machineGun };
    case Seat.pilot:
      return { weapon: planeTraits(ride.plane).guns, state: ride.plane.guns };
    case Seat.gun:
      return { weapon: GUN_TRAITS[ride.kind].weapon, state: ride.gun };
  }
}

/** How long it takes to load that weapon. */
export function fullReloadTicks(actor: Actor): number {
  return actor.ride === null ? loadingTicks(actor.soldier) : ARSENAL[weaponOf(actor).weapon].reloadTicks;
}

export function hudWeapon({ weapon, state: { rounds, reloadTicks, reserve } }: ReturnType<typeof weaponOf>): HudWeapon {
  return { weapon, rounds, magazine: ARSENAL[weapon].magazine, isReloading: reloadTicks > 0, reserve };
}

/** Whether the trigger does anything where the player sits. Whoever drives a car leaves the gun to another. */
export function hasTrigger(ride: Ride | null): boolean {
  return ride?.seat !== Seat.driver || tankTraits(ride.tank).gun !== null;
}

/** Null for whoever sits in a vehicle. */
export function hudGear({ soldier: { arms, body }, ride }: Actor, plates: number): HudGear | null {
  if (ride !== null) {
    return null;
  }
  const { weapons, thrown, thrownLeft, isBraced } = arms;
  const carried = [
    { slot: Slot.first, weapon: weapons.first },
    { slot: Slot.second, weapon: weapons.second },
    { slot: Slot.blade, weapon: weapons.blade },
  ];
  const isInWater = isSwimming(body);
  const breath = Math.ceil((body.airTicks / MOST_AIR_TICKS) * BREATHS) / BREATHS;
  return {
    slots: carried.map(({ slot, weapon }) => ({ key: slot, weapon, isHeld: slot === arms.slot })),
    utility: { weapon: thrown, left: thrownLeft },
    plates,
    isBraced,
    isAfloat: isInWater && !isDiving(body),
    breath: isInWater || breath < 1 ? breath : null,
  };
}

/** What the keys to crouch and to lie would do for a soldier on foot. */
export function hudPosture(actor: Actor, isAiming: boolean): Pick<HudState, "mustCrouch" | "isProne"> {
  const { body } = actor.soldier;
  const isOnFoot = actor.ride === null;
  return {
    mustCrouch: isOnFoot && isAiming && !body.isCrouched && ARSENAL[weaponOf(actor).weapon].needsRest,
    isProne: isOnFoot && body.isProne,
  };
}

export function hudVehicle(ride: Ride, { tanks, planes }: VehiclePoses): HudVehicle {
  const { seat } = ride;
  switch (seat) {
    case Seat.driver:
    case Seat.gunner: {
      const tank = tanks.find(({ id }) => id === ride.tankId);
      if (tank === undefined) {
        return { seat, condition: null, faults: [], hasCompany: false, drive: null };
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
        drive: ride.seat === Seat.driver ? hudDrive(ride.tank) : null,
      };
    }
    case Seat.pilot: {
      const plane = planes.find(({ id }) => id === ride.planeId);
      const { health: full } = planeTraits(ride.plane);
      const condition = plane === undefined ? null : { model: planeModel(plane), health: plane.health, full };
      return { seat, condition, faults: [], hasCompany: false, drive: null };
    }
    case Seat.gun:
      return { seat, condition: null, faults: [], hasCompany: false, drive: null };
  }
}

function hudDrive(tank: TankState): HudDrive {
  const turn = -MathUtils.radToDeg(shortestTurn(0, tank.turretYaw));
  return {
    speed: Math.round(Math.abs(tank.speed) * KILOMETRES_PER_HOUR),
    turret: tankTraits(tank).gun === null ? null : inSteps(turn, STEP.turret),
  };
}

/** `isSinking` is whether the aircraft would soon hit something if it went on like this. */
export function hudFlight(
  plane: PlaneState,
  { isSinking, isInCockpit }: { isSinking: boolean; isInCockpit: boolean },
): HudFlight {
  const { place, speed, bombs, fuel, faults, oil, isLost } = plane;
  const { bombs: weapon, flightTicks } = planeTraits(plane);
  const seconds = Math.ceil(fuel / TICKS_PER_SECOND);
  const alarms = [
    { alarm: Alarm.goingDown, isDue: isLost },
    { alarm: Alarm.pullUp, isDue: isSinking },
    { alarm: Alarm.turningBack, isDue: isBeyondBorder(place) },
    { alarm: Alarm.noFuel, isDue: seconds === 0 },
    { alarm: Alarm.lowFuel, isDue: seconds < LOW_FUEL_SECONDS },
  ];
  return {
    fuel: seconds,
    fullTanks: flightTicks / TICKS_PER_SECOND,
    speed: inSteps(speed * KILOMETRES_PER_HOUR, STEP.speed),
    altitude: inSteps(place[1] - GROUND_METRES, STEP.altitude),
    bombs: weapon === null ? null : hudWeapon({ weapon, state: bombs }),
    alarm: alarms.find(({ isDue }) => isDue)?.alarm ?? null,
    canBailOut: isOverGround(place),
    isInCockpit,
    faults: PLANE_FAULTS.filter((fault) => faults[fault]).map((fault) => {
      return { fault, seconds: fault === PlanePart.engine ? secondsLeft(oil) : null };
    }),
    isLost,
  };
}

export function secondsLeft(ticks: number): number {
  return Math.ceil(ticks / TICKS_PER_SECOND);
}

function inSteps(value: number, step: number): number {
  return Math.round(value / step) * step;
}
