import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { PuddleKind } from "@rookmarch/shared/night/puddles";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

/** What some of the dead fire and throw. */
export type DeadGun =
  | typeof Weapon.ironGun
  | typeof Weapon.berthaGun
  | typeof Weapon.satchel
  | typeof Weapon.musket
  | typeof Weapon.spark
  | typeof Weapon.gob;

export const MoveKind = {
  charge: 0,
  shoot: 1,
  pounce: 2,
  quake: 3,
  breathe: 4,
  call: 5,
  sink: 6,
  mend: 7,
  spit: 8,
  drum: 9,
} as const;
export type MoveKind = (typeof MoveKind)[keyof typeof MoveKind];

/**
 * Something that one of the dead does instead of only walking. It does so when somebody is between `from` and `to`
 * metres away, and then waits for `rests` ticks before the next move.
 */
export type Move = { from: number; to: number; rests: number } & (
  | {
      kind: typeof MoveKind.charge;
      /** Whether it leaves whoever stands behind a wall alone, and does not try to break through. */
      needsSight?: boolean;
    }
  /** Aims for a while, and stops to if its plates are gone and it `needsPlates`. */
  | {
      kind: typeof MoveKind.shoot;
      weapon: DeadGun;
      aims: number;
      count: number;
      strays: number;
      needsPlates?: boolean;
    }
  /** Jumps, and shakes the ground where it comes down. */
  | { kind: typeof MoveKind.pounce; metres: number; damage: number }
  | { kind: typeof MoveKind.quake; metres: number; damage: number; push: number }
  | { kind: typeof MoveKind.breathe; damage: number; leaves: PuddleKind }
  | { kind: typeof MoveKind.call; count: number; of: ZombieKind | null }
  | { kind: typeof MoveKind.sink }
  | { kind: typeof MoveKind.mend; metres: number; share: number }
  | { kind: typeof MoveKind.spit; puddle: PuddleKind; count: number; strays: number }
  | { kind: typeof MoveKind.drum; metres: number }
);

const seconds = (count: number): number => Math.round(count * TICKS_PER_SECOND);

/** Any distance at which there is a fight at all. */
const ANYWHERE = { from: 0, to: 60 } as const;
const CHARGE = { kind: MoveKind.charge, from: 5, to: 20, rests: seconds(6) } as const;
const QUAKE = { kind: MoveKind.quake, from: 0, to: 7, push: 9 } as const;

/** One after the other, as far as each is possible. */
export const MOVES: Readonly<Partial<Record<ZombieKind, readonly Move[]>>> = {
  [ZombieKind.conscript]: [
    {
      kind: MoveKind.shoot,
      weapon: Weapon.musket,
      from: 7,
      to: 34,
      aims: 55,
      count: 2,
      strays: 0.9,
      rests: seconds(2.4),
    },
  ],
  [ZombieKind.digger]: [{ kind: MoveKind.sink, from: 8, to: 40, rests: seconds(8) }],
  [ZombieKind.sawbones]: [{ kind: MoveKind.mend, ...ANYWHERE, metres: 12, share: 0.45, rests: seconds(5) }],
  [ZombieKind.drummer]: [{ kind: MoveKind.drum, from: 4, to: 45, metres: 20, rests: seconds(2.5) }],
  [ZombieKind.spitter]: [
    { kind: MoveKind.spit, from: 6, to: 26, puddle: PuddleKind.bile, count: 1, strays: 0.5, rests: seconds(4) },
  ],
  [ZombieKind.wireman]: [
    { kind: MoveKind.shoot, weapon: Weapon.spark, from: 4, to: 24, aims: 48, count: 1, strays: 0.2, rests: seconds(3) },
  ],

  [ZombieKind.ox]: [CHARGE],
  [ZombieKind.butcher]: [
    { kind: MoveKind.pounce, from: 5, to: 17, metres: 4, damage: 28, rests: seconds(4) },
    { ...QUAKE, metres: 5, damage: 20, rests: seconds(5) },
  ],
  [ZombieKind.undertaker]: [
    { kind: MoveKind.call, ...ANYWHERE, count: 5, of: null, rests: seconds(7) },
    { kind: MoveKind.sink, from: 9, to: 60, rests: seconds(5) },
  ],
  [ZombieKind.stoker]: [
    { kind: MoveKind.breathe, from: 0, to: 9, damage: 7, leaves: PuddleKind.fire, rests: seconds(4) },
    { kind: MoveKind.spit, from: 8, to: 30, puddle: PuddleKind.fire, count: 2, strays: 2.5, rests: seconds(4) },
  ],
  [ZombieKind.bellringer]: [
    { ...QUAKE, to: 11, metres: 12, damage: 22, push: 13, rests: seconds(6) },
    { ...CHARGE, rests: seconds(5) },
  ],
  [ZombieKind.sapper]: [
    { kind: MoveKind.shoot, weapon: Weapon.satchel, from: 6, to: 32, aims: 60, count: 3, strays: 3, rests: seconds(4) },
    { kind: MoveKind.sink, from: 14, to: 60, rests: seconds(6) },
  ],
  [ZombieKind.matron]: [
    { kind: MoveKind.mend, ...ANYWHERE, metres: 20, share: 0.7, rests: seconds(5) },
    { kind: MoveKind.spit, from: 5, to: 28, puddle: PuddleKind.bile, count: 3, strays: 3, rests: seconds(4) },
    { ...CHARGE, rests: seconds(4) },
  ],
  [ZombieKind.hussar]: [{ ...CHARGE, needsSight: true, from: 4, to: 28, rests: seconds(1.6) }],

  [ZombieKind.oldIron]: [
    {
      ...{ kind: MoveKind.shoot, weapon: Weapon.ironGun, from: 9, to: 55, aims: 78, count: 1, strays: 0 },
      ...{ needsPlates: true, rests: seconds(4) },
    },
    CHARGE,
  ],
  [ZombieKind.organist]: [
    { kind: MoveKind.shoot, weapon: Weapon.musket, from: 5, to: 40, aims: 66, count: 9, strays: 4, rests: seconds(3) },
    { kind: MoveKind.call, ...ANYWHERE, count: 6, of: null, rests: seconds(5) },
    { ...QUAKE, metres: 8, damage: 26, rests: seconds(4) },
  ],
  [ZombieKind.millpond]: [
    { kind: MoveKind.spit, from: 4, to: 38, puddle: PuddleKind.bile, count: 5, strays: 5, rests: seconds(4) },
    { kind: MoveKind.call, ...ANYWHERE, count: 2, of: ZombieKind.drowned, rests: seconds(6) },
    { ...QUAKE, to: 9, metres: 9, damage: 28, rests: seconds(4) },
  ],
  [ZombieKind.bertha]: [
    {
      kind: MoveKind.shoot,
      weapon: Weapon.berthaGun,
      from: 9,
      to: 60,
      aims: 84,
      count: 3,
      strays: 5,
      rests: seconds(4),
    },
    CHARGE,
    { ...QUAKE, metres: 8, damage: 28, rests: seconds(4) },
  ],
  [ZombieKind.baron]: [
    { kind: MoveKind.pounce, from: 6, to: 32, metres: 5.5, damage: 32, rests: seconds(2) },
    {
      kind: MoveKind.shoot,
      weapon: Weapon.musket,
      from: 5,
      to: 45,
      aims: 50,
      count: 12,
      strays: 3,
      rests: seconds(2.5),
    },
    { kind: MoveKind.call, ...ANYWHERE, count: 2, of: ZombieKind.leaper, rests: seconds(5) },
  ],
  [ZombieKind.boilerman]: [
    { kind: MoveKind.breathe, from: 0, to: 13, damage: 9, leaves: PuddleKind.fire, rests: seconds(2.5) },
    { kind: MoveKind.spit, from: 6, to: 40, puddle: PuddleKind.fire, count: 6, strays: 6, rests: seconds(3) },
    CHARGE,
    { kind: MoveKind.call, ...ANYWHERE, count: 3, of: ZombieKind.cinder, rests: seconds(5) },
  ],
  [ZombieKind.elmo]: [
    { kind: MoveKind.shoot, weapon: Weapon.spark, from: 3, to: 45, aims: 54, count: 7, strays: 2.5, rests: seconds(2) },
    { kind: MoveKind.sink, from: 8, to: 60, rests: seconds(2) },
    { ...QUAKE, to: 10, metres: 10, damage: 30, push: 11, rests: seconds(3) },
    { kind: MoveKind.call, ...ANYWHERE, count: 2, of: ZombieKind.wireman, rests: seconds(5) },
  ],
  [ZombieKind.colossus]: [
    { ...QUAKE, to: 14, metres: 15, damage: 34, push: 14, rests: seconds(3) },
    {
      kind: MoveKind.shoot,
      weapon: Weapon.ironGun,
      from: 10,
      to: 60,
      aims: 84,
      count: 4,
      strays: 6,
      rests: seconds(3),
    },
    { ...CHARGE, to: 30, rests: seconds(4) },
    { kind: MoveKind.call, ...ANYWHERE, count: 8, of: null, rests: seconds(4) },
  ],
  [ZombieKind.winter]: [
    { kind: MoveKind.breathe, from: 0, to: 14, damage: 9, leaves: PuddleKind.frost, rests: seconds(2) },
    { kind: MoveKind.spit, from: 6, to: 45, puddle: PuddleKind.frost, count: 7, strays: 7, rests: seconds(3) },
    { ...CHARGE, to: 26, rests: seconds(3) },
    { kind: MoveKind.call, ...ANYWHERE, count: 3, of: ZombieKind.frostbite, rests: seconds(4) },
    { ...QUAKE, to: 11, metres: 11, damage: 32, push: 11, rests: seconds(3) },
  ],
  [ZombieKind.miller]: [
    { kind: MoveKind.pounce, from: 7, to: 34, metres: 7, damage: 36, rests: seconds(2) },
    {
      kind: MoveKind.shoot,
      weapon: Weapon.berthaGun,
      from: 9,
      to: 60,
      aims: 66,
      count: 4,
      strays: 6,
      rests: seconds(2),
    },
    { kind: MoveKind.breathe, from: 0, to: 12, damage: 9, leaves: PuddleKind.fire, rests: seconds(2) },
    { kind: MoveKind.call, ...ANYWHERE, count: 9, of: null, rests: seconds(3) },
    { ...QUAKE, to: 12, metres: 13, damage: 36, push: 14, rests: seconds(2) },
    { kind: MoveKind.spit, from: 6, to: 45, puddle: PuddleKind.bile, count: 7, strays: 7, rests: seconds(2) },
    { ...CHARGE, to: 28, rests: seconds(2) },
    { kind: MoveKind.sink, from: 12, to: 60, rests: seconds(1) },
  ],
};

/** These do not look for a door. */
const PLOUGHS: readonly ZombieKind[] = [
  ZombieKind.ox,
  ZombieKind.oldIron,
  ZombieKind.millpond,
  ZombieKind.bertha,
  ZombieKind.boilerman,
  ZombieKind.colossus,
  ZombieKind.winter,
  ZombieKind.miller,
];

export function ploughs(kind: ZombieKind): boolean {
  return PLOUGHS.includes(kind);
}
