import { Weapon } from "../combat/arsenal.ts";
import { TICKS_PER_SECOND } from "../rules.ts";

export const TankKind = { medium: 0, heavy: 1, flak: 2 } as const;
export type TankKind = (typeof TankKind)[keyof typeof TankKind];
export const TANK_KINDS: readonly TankKind[] = Object.values(TankKind);

/** What the driver of a tank fires. */
export type TankGun = typeof Weapon.cannon | typeof Weapon.heavyCannon | typeof Weapon.autocannon;

export type TankTraits = {
  health: number;
  gun: TankGun;
  /** Metres per second. */
  speed: number;
  reverseSpeed: number;
  /** Metres per second, per second. */
  acceleration: number;
  /** How quickly it turns, as a share of what a medium tank does. */
  agility: number;
  /** Radians per second. */
  turretRate: number;
  gunRate: number;
  /** How far the gun tilts, in radians. */
  gunReach: { down: number; up: number };
  /** From its destruction until there is a new one. */
  replacementTicks: number;
};

export const TANK_TRAITS: Readonly<Record<TankKind, TankTraits>> = {
  /** Good at everything, best at nothing. */
  [TankKind.medium]: {
    health: 1000,
    gun: Weapon.cannon,
    speed: 9,
    reverseSpeed: 4.5,
    acceleration: 4,
    agility: 1,
    turretRate: 1.1,
    gunRate: 0.7,
    gunReach: { down: -0.17, up: 0.4 },
    replacementTicks: TICKS_PER_SECOND * 90,
  },
  /** Slow to come, slow to aim, and hard to stop. */
  [TankKind.heavy]: {
    health: 1600,
    gun: Weapon.heavyCannon,
    speed: 6.2,
    reverseSpeed: 3,
    acceleration: 2.6,
    agility: 0.72,
    turretRate: 0.62,
    gunRate: 0.5,
    gunReach: { down: -0.14, up: 0.32 },
    replacementTicks: TICKS_PER_SECOND * 150,
  },
  /** Clears the sky and the streets, but has nothing against another tank. */
  [TankKind.flak]: {
    health: 650,
    gun: Weapon.autocannon,
    speed: 9.6,
    reverseSpeed: 5,
    acceleration: 4.4,
    agility: 1.1,
    turretRate: 2,
    gunRate: 1.6,
    gunReach: { down: -0.12, up: 1.35 },
    replacementTicks: TICKS_PER_SECOND * 90,
  },
};
