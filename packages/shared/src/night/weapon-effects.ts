import { Weapon } from "../combat/arsenal.ts";

/** What a weapon does to one of the dead on top of its damage. */
export type WeaponEffect = {
  /** How long it burns, and what a second of that takes, as a share of the health that is common in the push. */
  burn?: { seconds: number; share: number };
  /** Throws it back, in metres per second. */
  push?: number;
};

const EFFECTS: ReadonlyMap<Weapon, WeaponEffect> = new Map<Weapon, WeaponEffect>([
  [Weapon.flamethrower, { burn: { seconds: 4, share: 0.3 } }],
  [Weapon.molotov, { burn: { seconds: 5, share: 0.3 } }],
  [Weapon.sledgehammer, { push: 9 }],
  [Weapon.sawnOff, { push: 5 }],
  [Weapon.auto5, { push: 3 }],
]);

const NO_EFFECT: WeaponEffect = {};

export function effectOf(weapon: Weapon | null): WeaponEffect {
  return (weapon === null ? undefined : EFFECTS.get(weapon)) ?? NO_EFFECT;
}
