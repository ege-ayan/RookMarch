import { Weapon } from "../combat/arsenal.ts";
import { TICKS_PER_SECOND } from "../rules.ts";

export const PlaneKind = { fighter: 0, interceptor: 1, diveBomber: 2 } as const;
export type PlaneKind = (typeof PlaneKind)[keyof typeof PlaneKind];
export const PLANE_KINDS: readonly PlaneKind[] = Object.values(PlaneKind);

export type PlaneGuns = typeof Weapon.wingGuns | typeof Weapon.wingCannon;
export type PlaneBombs = typeof Weapon.bomb | typeof Weapon.heavyBomb;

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
  /** How quickly it turns, as a share of what a fighter does. */
  agility: number;
  /** How long it flies with full tanks. */
  flightTicks: number;
};

export const PLANE_TRAITS: Readonly<Record<PlaneKind, PlaneTraits>> = {
  /** Shoots at whatever is below, and holds its own in the air. */
  [PlaneKind.fighter]: {
    health: 400,
    guns: Weapon.wingGuns,
    bombs: Weapon.bomb,
    speed: { slow: 35, cruise: 46, fast: 62 },
    limits: { least: 32, most: 74 },
    enginePower: 9,
    agility: 1,
    flightTicks: TICKS_PER_SECOND * 130,
  },
  /** Made to catch other aircraft: fast, with cannons, and with fuel to wait for them. */
  [PlaneKind.interceptor]: {
    health: 360,
    guns: Weapon.wingCannon,
    bombs: null,
    speed: { slow: 38, cruise: 54, fast: 72 },
    limits: { least: 34, most: 86 },
    enginePower: 13,
    agility: 1.05,
    flightTicks: TICKS_PER_SECOND * 220,
  },
  /** Slow and steady. Its one bomb breaks a tank or a house. */
  [PlaneKind.diveBomber]: {
    health: 520,
    guns: Weapon.wingGuns,
    bombs: Weapon.heavyBomb,
    speed: { slow: 29, cruise: 38, fast: 49 },
    limits: { least: 27, most: 66 },
    enginePower: 11,
    agility: 0.95,
    flightTicks: TICKS_PER_SECOND * 110,
  },
};
