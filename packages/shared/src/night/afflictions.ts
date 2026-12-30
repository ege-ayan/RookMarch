import { Weapon } from "../combat/arsenal.ts";

/** What can be wrong with one of the dead, besides being dead. Each is a bit, so that a number holds any of them. */
export const Affliction = {
  /** Loses health until it is over. */
  burn: 1,
  /** Moves as through snow, and not at all once it is cold enough. */
  chill: 2,
  /** Twitches on the spot. */
  shock: 4,
  /** Has been dismissed, and takes it out on its colleagues. */
  dismissed: 8,
} as const;
export type Affliction = (typeof Affliction)[keyof typeof Affliction];

/** Any of them together. */
export type Afflictions = number;

/** What a weapon does to one of the dead on top of its damage. */
export type WeaponEffect = {
  /** How long it burns, and what a second of that takes, as a share of the health that is common in the wave. */
  burn?: { seconds: number; share: number };
  /** How long it is cold. */
  chillSeconds?: number;
  /** How long it twitches. */
  shockSeconds?: number;
  /** Jumps on to so many others that are this near, each time with a share of the damage. */
  chain?: { targets: number; metres: number; share: number };
  /** Throws it back, in metres per second. */
  push?: number;
  /** Writes it so many letters. `LETTERS_OF_DISMISSAL` of them, and it has lost its job. */
  letters?: number;
};

export const LETTERS_OF_DISMISSAL = 6;

const EFFECTS: ReadonlyMap<Weapon, WeaponEffect> = new Map<Weapon, WeaponEffect>([
  [Weapon.flamethrower, { burn: { seconds: 4, share: 0.3 } }],
  [Weapon.molotov, { burn: { seconds: 5, share: 0.3 } }],
  [Weapon.arcLamp, { shockSeconds: 1.1, chain: { targets: 5, metres: 7, share: 0.75 } }],
  [Weapon.icebox, { chillSeconds: 3 }],
  [Weapon.nailer, { chillSeconds: 0.8 }],
  [Weapon.thunderBell, { push: 15, shockSeconds: 0.8 }],
  [Weapon.sledgehammer, { push: 9 }],
  [Weapon.sawnOff, { push: 5 }],
  [Weapon.auto5, { push: 3 }],
  [Weapon.pocket88, { push: 8 }],
  [Weapon.typewriter, { letters: 1 }],
  [Weapon.champagne, { push: 7, chain: { targets: 4, metres: 6, share: 0.8 } }],
  [Weapon.blizzard, { chillSeconds: 5 }],
  [Weapon.chandelier, { push: 6 }],
  [Weapon.moonbeam, { burn: { seconds: 2, share: 0.12 } }],
]);

const NO_EFFECT: WeaponEffect = {};

export function effectOf(weapon: Weapon | null): WeaponEffect {
  return (weapon === null ? undefined : EFFECTS.get(weapon)) ?? NO_EFFECT;
}

/** Both together, the stronger of each kind. */
export function joined(one: WeaponEffect, other: WeaponEffect): WeaponEffect {
  return { ...other, ...one };
}
