import { Weapon } from "../combat/arsenal.ts";
import type { ArmourDamage } from "../combat/firearm.ts";
import { TICKS_PER_SECOND } from "../rules.ts";
import { Team } from "../team.ts";
import { TankKind, type TankType } from "./tank-kinds.ts";

/** What its second seat fires. */
export type TankMachineGun = typeof Weapon.machineGun | typeof Weapon.quadMaxim;

export const TANK_MACHINE_GUNS: readonly TankMachineGun[] = [Weapon.machineGun, Weapon.quadMaxim];

/** What the driver of a tank fires. */
export type TankGun =
  | typeof Weapon.shermanGun
  | typeof Weapon.panzer4Gun
  | typeof Weapon.t34Gun
  | typeof Weapon.pershingGun
  | typeof Weapon.tigerGun
  | typeof Weapon.is2Gun
  | typeof Weapon.skinkGuns
  | typeof Weapon.wirbelwindGuns
  | typeof Weapon.zsu37Gun;

export type TankTraits = {
  health: number;
  /** The share of a hit that goes through, by the side that it hits. */
  armour: ArmourDamage;
  /** The share that goes through from above. */
  roof: number;
  /** Has no roof at all: even bullets from above hurt it. */
  isOpen: boolean;
  /** Bullets go through it anywhere, and it has no insides worth a word. */
  isSoft: boolean;
  /** Null for a car. */
  gun: TankGun | null;
  machineGun: TankMachineGun;
  /** Metres per second. */
  speed: number;
  reverseSpeed: number;
  /** Metres per second, per second. */
  acceleration: number;
  /** How quickly it turns, as a share of what a Sherman does. */
  agility: number;
  /** Radians per second. */
  turretRate: number;
  gunRate: number;
  /** How far the gun tilts, in radians. */
  gunReach: { down: number; up: number };
  /** From its destruction until its team has a new one. */
  replacementTicks: number;
};

const CLOSED = { roof: 1, isOpen: false, isSoft: false, machineGun: Weapon.machineGun } as const;
/** Flak turrets look at the sky, and the sky looks into them. */
const OPEN = { roof: 2.6, isOpen: true, isSoft: false, machineGun: Weapon.machineGun } as const;
const CAR = {
  armour: { front: 1, side: 1, rear: 1 },
  roof: 1,
  isOpen: true,
  isSoft: true,
  gun: null,
  machineGun: Weapon.machineGun,
  reverseSpeed: 5.5,
  turretRate: 0,
  gunRate: 0,
  gunReach: { down: 0, up: 0 },
  replacementTicks: TICKS_PER_SECOND * 45,
} as const;

/**
 * American tanks aim and load quickly, and there is always another one. German ones have the best guns and the
 * thickest plates, but crawl, and are missed for long. Soviet ones are fast and well sloped, but their turrets are
 * cramped: their guns hardly look down, and load slowly.
 */
const TRAITS: Readonly<Record<TankKind, Readonly<Record<Team, TankTraits>>>> = {
  [TankKind.medium]: {
    [Team.allies]: {
      health: 1000,
      armour: { front: 1, side: 1, rear: 1 },
      ...CLOSED,
      gun: Weapon.shermanGun,
      speed: 8.8,
      reverseSpeed: 4.6,
      acceleration: 4.2,
      agility: 1,
      turretRate: 1.6,
      gunRate: 0.9,
      gunReach: { down: -0.2, up: 0.42 },
      replacementTicks: TICKS_PER_SECOND * 55,
    },
    [Team.axis]: {
      health: 960,
      armour: { front: 0.85, side: 1.05, rear: 1.05 },
      ...CLOSED,
      gun: Weapon.panzer4Gun,
      speed: 8,
      reverseSpeed: 3.8,
      acceleration: 3.4,
      agility: 0.9,
      turretRate: 0.9,
      gunRate: 0.65,
      gunReach: { down: -0.17, up: 0.36 },
      replacementTicks: TICKS_PER_SECOND * 90,
    },
    [Team.comintern]: {
      health: 980,
      armour: { front: 0.9, side: 0.88, rear: 1 },
      ...CLOSED,
      gun: Weapon.t34Gun,
      speed: 10.6,
      reverseSpeed: 4,
      acceleration: 4.8,
      agility: 1.15,
      turretRate: 1.1,
      gunRate: 0.6,
      gunReach: { down: -0.09, up: 0.4 },
      replacementTicks: TICKS_PER_SECOND * 60,
    },
  },
  [TankKind.heavy]: {
    [Team.allies]: {
      health: 1450,
      armour: { front: 0.88, side: 1, rear: 1 },
      ...CLOSED,
      gun: Weapon.pershingGun,
      speed: 7.4,
      reverseSpeed: 4,
      acceleration: 3.1,
      agility: 0.86,
      turretRate: 1,
      gunRate: 0.7,
      gunReach: { down: -0.17, up: 0.36 },
      replacementTicks: TICKS_PER_SECOND * 110,
    },
    [Team.axis]: {
      health: 1600,
      armour: { front: 0.72, side: 0.84, rear: 0.95 },
      ...CLOSED,
      gun: Weapon.tigerGun,
      speed: 5.6,
      reverseSpeed: 2.6,
      acceleration: 2.1,
      agility: 0.64,
      turretRate: 0.5,
      gunRate: 0.42,
      gunReach: { down: -0.14, up: 0.3 },
      replacementTicks: TICKS_PER_SECOND * 170,
    },
    [Team.comintern]: {
      health: 1500,
      armour: { front: 0.74, side: 0.94, rear: 1.05 },
      ...CLOSED,
      gun: Weapon.is2Gun,
      speed: 6.8,
      reverseSpeed: 2.8,
      acceleration: 2.7,
      agility: 0.76,
      turretRate: 0.66,
      gunRate: 0.45,
      gunReach: { down: -0.07, up: 0.34 },
      replacementTicks: TICKS_PER_SECOND * 140,
    },
  },
  [TankKind.flak]: {
    [Team.allies]: {
      health: 820,
      armour: { front: 1, side: 1, rear: 1 },
      ...OPEN,
      gun: Weapon.skinkGuns,
      speed: 8.8,
      reverseSpeed: 4.6,
      acceleration: 4.2,
      agility: 1,
      turretRate: 2.1,
      gunRate: 1.6,
      gunReach: { down: -0.1, up: 1.4 },
      replacementTicks: TICKS_PER_SECOND * 75,
    },
    [Team.axis]: {
      health: 680,
      armour: { front: 0.9, side: 1.1, rear: 1.1 },
      ...OPEN,
      gun: Weapon.wirbelwindGuns,
      speed: 8,
      reverseSpeed: 3.8,
      acceleration: 3.4,
      agility: 0.9,
      turretRate: 1.7,
      gunRate: 1.7,
      gunReach: { down: -0.14, up: 1.45 },
      replacementTicks: TICKS_PER_SECOND * 90,
    },
    /** A light tank, and as thin as one. */
    [Team.comintern]: {
      health: 540,
      armour: { front: 1, side: 1.15, rear: 1.2 },
      ...OPEN,
      gun: Weapon.zsu37Gun,
      speed: 10.2,
      reverseSpeed: 5.4,
      acceleration: 5.2,
      agility: 1.25,
      turretRate: 1.8,
      gunRate: 1.4,
      gunReach: { down: -0.08, up: 1.35 },
      replacementTicks: TICKS_PER_SECOND * 60,
    },
  },
  /** Fast, and gone after a few bullets. */
  [TankKind.car]: {
    [Team.allies]: { ...CAR, health: 320, speed: 17.5, acceleration: 7.5, agility: 1.9 },
    [Team.axis]: { ...CAR, health: 240, speed: 19, acceleration: 9, agility: 2.2 },
    [Team.comintern]: {
      ...CAR,
      health: 420,
      machineGun: Weapon.quadMaxim,
      speed: 13.5,
      acceleration: 4.6,
      agility: 1.4,
    },
  },
};

export function tankTraits({ kind, make }: TankType): TankTraits {
  return TRAITS[kind][make];
}
