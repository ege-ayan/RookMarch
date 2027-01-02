import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { PuddleKind } from "@rookmarch/shared/night/puddles";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

/** What some of the dead fire and throw. */
export type DeadGun = typeof Weapon.card | typeof Weapon.spark | typeof Weapon.gob;

export const MoveKind = {
  charge: 0,
  shoot: 1,
  pounce: 2,
  quake: 3,
  breathe: 4,
  sink: 5,
  spit: 6,
} as const;
export type MoveKind = (typeof MoveKind)[keyof typeof MoveKind];

/**
 * Something that one of the dead does instead of only walking. It does so when somebody is between `from` and `to`
 * metres away, and then waits for `rests` ticks before the next move.
 */
export type Move = { from: number; to: number; rests: number } & (
  | { kind: typeof MoveKind.charge }
  /** Aims for a while first. */
  | { kind: typeof MoveKind.shoot; weapon: DeadGun; aims: number; count: number; strays: number }
  /** Jumps, and shakes the ground where it comes down. */
  | { kind: typeof MoveKind.pounce; metres: number; damage: number }
  | { kind: typeof MoveKind.quake; metres: number; damage: number; push: number }
  | { kind: typeof MoveKind.breathe; damage: number; leaves: PuddleKind }
  | { kind: typeof MoveKind.sink }
  | { kind: typeof MoveKind.spit; puddle: PuddleKind; count: number; strays: number }
);

const seconds = (count: number): number => Math.round(count * TICKS_PER_SECOND);

const { charge, shoot, pounce, quake, breathe, sink, spit } = MoveKind;
const { spark, card } = Weapon;
const { fire } = PuddleKind;

/** One after the other, as far as each is possible. */
export const MOVES: Readonly<Partial<Record<ZombieKind, readonly Move[]>>> = {
  [ZombieKind.digger]: [{ kind: sink, from: 8, to: 40, rests: seconds(8) }],
  [ZombieKind.wireman]: [
    { kind: shoot, weapon: spark, from: 4, to: 24, aims: 48, count: 1, strays: 0.2, rests: seconds(3) },
  ],
  [ZombieKind.butcher]: [
    { kind: pounce, from: 5, to: 17, metres: 4, damage: 28, rests: seconds(4) },
    { kind: quake, from: 0, to: 7, metres: 5, damage: 20, push: 9, rests: seconds(5) },
  ],
  [ZombieKind.stoker]: [
    { kind: breathe, from: 0, to: 9, damage: 7, leaves: fire, rests: seconds(4) },
    { kind: spit, from: 8, to: 30, puddle: fire, count: 3, strays: 2.5, rests: seconds(4) },
  ],
  [ZombieKind.foreman]: [
    { kind: charge, from: 5, to: 20, rests: seconds(6) },
    { kind: quake, from: 0, to: 8, metres: 8, damage: 26, push: 11, rests: seconds(5) },
  ],
  [ZombieKind.marshal]: [
    { kind: shoot, weapon: card, from: 5, to: 45, aims: 44, count: 7, strays: 2.4, rests: seconds(2.5) },
    { kind: quake, from: 0, to: 9, metres: 10, damage: 28, push: 12, rests: seconds(4) },
    { kind: charge, from: 6, to: 26, rests: seconds(4) },
  ],
  [ZombieKind.ox]: [{ kind: charge, from: 6, to: 24, rests: seconds(6) }],
};

/** These do not walk around the furniture. */
const PLOUGHS: readonly ZombieKind[] = [ZombieKind.stoker, ZombieKind.foreman, ZombieKind.marshal, ZombieKind.ox];

export function ploughs(kind: ZombieKind): boolean {
  return PLOUGHS.includes(kind);
}
