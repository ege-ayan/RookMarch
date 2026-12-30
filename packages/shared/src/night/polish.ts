import { type HandWeapon, Weapon } from "../combat/arsenal.ts";
import type { WeaponEffect } from "./afflictions.ts";

/** What each visit to the polisher costs, and how much harder the weapon hits after so many. */
const PRICES = [2000, 4500, 9000] as const;
const FORCES = [1, 2.2, 4.5, 9] as const;
export const MOST_POLISH = PRICES.length;
/** From this step on a weapon does something besides hurting. */
export const TEMPERED_FROM = 2;

/** What the polisher puts into a weapon. */
export const Temper = { fire: 0, frost: 1, lightning: 2 } as const;
export type Temper = (typeof Temper)[keyof typeof Temper];

const TEMPERS: Readonly<Record<Temper, WeaponEffect>> = {
  [Temper.fire]: { burn: { seconds: 3, share: 0.16 } },
  [Temper.frost]: { chillSeconds: 1.4 },
  [Temper.lightning]: { shockSeconds: 0.35, chain: { targets: 2, metres: 4.5, share: 0.4 } },
};

/** Whatever is in neither list gets fire. */
const FROSTY: readonly HandWeapon[] = [
  Weapon.sten,
  Weapon.mp40,
  Weapon.bren,
  Weapon.m1Carbine,
  Weapon.sabre,
  Weapon.mauserC96,
  Weapon.nailer,
  Weapon.icebox,
];
const ELECTRIC: readonly HandWeapon[] = [
  Weapon.garand,
  Weapon.kar98kScoped,
  Weapon.stg44,
  Weapon.fg42,
  Weapon.webley,
  Weapon.sledgehammer,
  Weapon.arcLamp,
  Weapon.typewriter,
];

export function temperOf(weapon: HandWeapon): Temper {
  if (FROSTY.includes(weapon)) {
    return Temper.frost;
  }
  return ELECTRIC.includes(weapon) ? Temper.lightning : Temper.fire;
}

/** What a polished weapon does besides hurting, nothing before it is tempered. */
export function temperEffect(weapon: HandWeapon, polish: number): WeaponEffect {
  return polish < TEMPERED_FROM ? {} : TEMPERS[temperOf(weapon)];
}

export function polishedForce(polish: number): number {
  return FORCES[Math.min(polish, MOST_POLISH)] ?? 1;
}

/** What the next step costs somebody whose weapon has been polished so often. */
export function polishPrice(polish: number): number {
  return PRICES[Math.min(polish, MOST_POLISH - 1)] ?? 0;
}
