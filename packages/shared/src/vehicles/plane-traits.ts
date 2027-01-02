import { Weapon } from "../combat/arsenal.ts";
import { TICKS_PER_SECOND } from "../rules.ts";
import { Team } from "../team.ts";
import { PlaneKind, type PlaneType } from "./plane-kinds.ts";

export type PlaneGuns =
  | typeof Weapon.mustangGuns
  | typeof Weapon.messerschmittGuns
  | typeof Weapon.yak9Guns
  | typeof Weapon.lightningGuns
  | typeof Weapon.fockeWulfGuns
  | typeof Weapon.la5Guns
  | typeof Weapon.dauntlessGuns
  | typeof Weapon.stukaGuns
  | typeof Weapon.il2Guns;
export type PlaneBombs =
  | typeof Weapon.mustangBomb
  | typeof Weapon.messerschmittBomb
  | typeof Weapon.yak9Bomb
  | typeof Weapon.dauntlessBomb
  | typeof Weapon.stukaBomb
  | typeof Weapon.il2Bomb;

export type PlaneTraits = {
  health: number;
  guns: PlaneGuns;
  /** Null for an aircraft that carries none. */
  bombs: PlaneBombs | null;
  /** Metres per second: throttled down, by itself, and at full throttle. */
  speed: { slow: number; cruise: number; fast: number };
  /** Metres per second: it never flies slower, nor dives faster. */
  limits: { least: number; most: number };
  /** Metres per second, per second. */
  enginePower: number;
  /** How quickly it turns, as a share of what a Mustang does. */
  agility: number;
  /** How many engines it has. Only one of them is ever hit. */
  engines: 1 | 2;
  /** From its middle to the tip of a wing, as it is drawn. */
  wingMetres: number;
  /** How long it takes to roll all the way round, in seconds. */
  rollSeconds: number;
  /** How long it flies with full tanks. */
  flightTicks: number;
  /** From its loss until its team has a new one. */
  replacementTicks: number;
};

/**
 * American aircraft are fast and stay up the longest. German ones climb well and strike hard, but have to go home
 * soon. Soviet ones turn the tightest and are made for a fight low over the ground.
 */
const TRAITS: Readonly<Record<PlaneKind, Readonly<Record<Team, PlaneTraits>>>> = {
  [PlaneKind.fighter]: {
    [Team.allies]: {
      health: 390,
      guns: Weapon.mustangGuns,
      bombs: Weapon.mustangBomb,
      speed: { slow: 36, cruise: 48, fast: 66 },
      limits: { least: 33, most: 82 },
      enginePower: 9,
      agility: 1,
      engines: 1,
      wingMetres: 5.55,
      rollSeconds: 1.6,
      flightTicks: TICKS_PER_SECOND * 440,
      replacementTicks: TICKS_PER_SECOND * 55,
    },
    [Team.axis]: {
      health: 360,
      guns: Weapon.messerschmittGuns,
      bombs: Weapon.messerschmittBomb,
      speed: { slow: 34, cruise: 47, fast: 63 },
      limits: { least: 31, most: 76 },
      enginePower: 13,
      agility: 1.08,
      engines: 1,
      wingMetres: 4.95,
      rollSeconds: 1.8,
      flightTicks: TICKS_PER_SECOND * 210,
      replacementTicks: TICKS_PER_SECOND * 60,
    },
    [Team.comintern]: {
      health: 330,
      guns: Weapon.yak9Guns,
      bombs: Weapon.yak9Bomb,
      speed: { slow: 31, cruise: 45, fast: 60 },
      limits: { least: 29, most: 70 },
      enginePower: 11,
      agility: 1.24,
      engines: 1,
      wingMetres: 4.95,
      rollSeconds: 1.5,
      flightTicks: TICKS_PER_SECOND * 260,
      replacementTicks: TICKS_PER_SECOND * 50,
    },
  },
  [PlaneKind.interceptor]: {
    /** It has a second engine to come home with. */
    [Team.allies]: {
      health: 480,
      guns: Weapon.lightningGuns,
      bombs: null,
      speed: { slow: 38, cruise: 54, fast: 72 },
      limits: { least: 34, most: 84 },
      enginePower: 14,
      agility: 0.92,
      engines: 2,
      wingMetres: 6.15,
      rollSeconds: 2.2,
      flightTicks: TICKS_PER_SECOND * 520,
      replacementTicks: TICKS_PER_SECOND * 65,
    },
    [Team.axis]: {
      health: 410,
      guns: Weapon.fockeWulfGuns,
      bombs: null,
      speed: { slow: 39, cruise: 54, fast: 71 },
      limits: { least: 35, most: 88 },
      enginePower: 13,
      agility: 1,
      engines: 1,
      wingMetres: 5.2,
      rollSeconds: 1.3,
      flightTicks: TICKS_PER_SECOND * 300,
      replacementTicks: TICKS_PER_SECOND * 65,
    },
    [Team.comintern]: {
      health: 370,
      guns: Weapon.la5Guns,
      bombs: null,
      speed: { slow: 34, cruise: 52, fast: 68 },
      limits: { least: 31, most: 78 },
      enginePower: 15,
      agility: 1.16,
      engines: 1,
      wingMetres: 4.95,
      rollSeconds: 1.5,
      flightTicks: TICKS_PER_SECOND * 240,
      replacementTicks: TICKS_PER_SECOND * 55,
    },
  },
  [PlaneKind.diveBomber]: {
    [Team.allies]: {
      health: 480,
      guns: Weapon.dauntlessGuns,
      bombs: Weapon.dauntlessBomb,
      speed: { slow: 29, cruise: 40, fast: 52 },
      limits: { least: 27, most: 62 },
      enginePower: 11,
      agility: 1.04,
      engines: 1,
      wingMetres: 5.95,
      rollSeconds: 2.4,
      flightTicks: TICKS_PER_SECOND * 380,
      replacementTicks: TICKS_PER_SECOND * 60,
    },
    /** The brakes under its wings hold it back in a dive, so that there is time to aim. */
    [Team.axis]: {
      health: 440,
      guns: Weapon.stukaGuns,
      bombs: Weapon.stukaBomb,
      speed: { slow: 27, cruise: 37, fast: 47 },
      limits: { least: 25, most: 56 },
      enginePower: 10,
      agility: 0.98,
      engines: 1,
      wingMetres: 5.85,
      rollSeconds: 2.7,
      flightTicks: TICKS_PER_SECOND * 240,
      replacementTicks: TICKS_PER_SECOND * 65,
    },
    /** A tub of steel with wings. */
    [Team.comintern]: {
      health: 780,
      guns: Weapon.il2Guns,
      bombs: Weapon.il2Bomb,
      speed: { slow: 28, cruise: 38, fast: 50 },
      limits: { least: 27, most: 60 },
      enginePower: 10,
      agility: 0.84,
      engines: 1,
      wingMetres: 6.05,
      rollSeconds: 2.9,
      flightTicks: TICKS_PER_SECOND * 240,
      replacementTicks: TICKS_PER_SECOND * 60,
    },
  },
};

export function planeTraits({ kind, make }: PlaneType): PlaneTraits {
  return TRAITS[kind][make];
}
