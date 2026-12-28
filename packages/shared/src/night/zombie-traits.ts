import { BodyPart, type PartBox } from "../combat/hit-boxes.ts";
import { Affliction } from "./afflictions.ts";
import { ZombieKind } from "./zombie-kinds.ts";

export type ZombieTraits = {
  /** As a share of the health that is common in the wave. */
  health: number;
  /** What it holds or wears in front of it can take so much more, as such a share. 0 if there is nothing. */
  armour: number;
  /** Whether that is of iron, to which bullets do little. */
  isIron: boolean;
  /** Metres per second. */
  speed: number;
  /** Next to a soldier. */
  size: number;
  /** What a blow of it does, as a share of what is common in the wave. */
  force: number;
  /** What it does not care about. */
  shrugsOff: readonly Affliction[];
};

const COMMON = { health: 1, armour: 0, isIron: false, size: 1, force: 1, shrugsOff: [] } as const;
/** Nothing holds one of these up for long. */
const HEAVY = { armour: 0, isIron: false, shrugsOff: [Affliction.chill, Affliction.shock] } as const;
const { burn, chill, shock } = Affliction;

export const ZOMBIE_TRAITS: Readonly<Record<ZombieKind, ZombieTraits>> = {
  [ZombieKind.shambler]: { ...COMMON, speed: 1.8 },
  [ZombieKind.jogger]: { ...COMMON, speed: 3.8 },
  [ZombieKind.sprinter]: { ...COMMON, health: 0.7, speed: 6 },
  [ZombieKind.creeper]: { ...COMMON, health: 0.6, speed: 5.4, force: 0.8 },
  [ZombieKind.trencher]: { ...COMMON, health: 1.4, armour: 1.6, speed: 2.7, size: 1.06, force: 1.3 },
  [ZombieKind.drowned]: { ...COMMON, health: 2.6, speed: 2.3, size: 1.14 },
  [ZombieKind.howler]: { ...COMMON, health: 1.8, speed: 2.6, size: 1.05 },
  [ZombieKind.leaper]: { ...COMMON, health: 1.4, speed: 5 },
  [ZombieKind.doorman]: { ...COMMON, health: 1.8, armour: 3, speed: 2.3, size: 1.12, force: 1.5 },
  [ZombieKind.conscript]: { ...COMMON, health: 1.2, speed: 2.8 },
  [ZombieKind.cinder]: { ...COMMON, health: 1.6, speed: 3.6, size: 1.04, shrugsOff: [burn] },
  [ZombieKind.courier]: { ...COMMON, health: 0.8, speed: 6.2 },
  [ZombieKind.digger]: { ...COMMON, health: 1.7, speed: 3.2, size: 1.08, force: 1.4 },
  [ZombieKind.sawbones]: { ...COMMON, health: 1.6, speed: 3, size: 1.05 },
  [ZombieKind.drummer]: { ...COMMON, health: 1.9, speed: 2.6, size: 1.05 },
  [ZombieKind.spitter]: { ...COMMON, health: 1.5, speed: 2.8, size: 1.1 },
  [ZombieKind.frostbite]: { ...COMMON, health: 2.2, speed: 2.6, size: 1.1, force: 1.2, shrugsOff: [chill] },
  [ZombieKind.wireman]: { ...COMMON, health: 1.7, speed: 3, size: 1.05, shrugsOff: [shock] },
  [ZombieKind.shade]: { ...COMMON, health: 0.9, speed: 4.6, force: 1.5 },
  [ZombieKind.widow]: { ...COMMON, health: 4, speed: 7.2, size: 1.08, force: 2.6, shrugsOff: [shock] },
  [ZombieKind.ox]: { ...HEAVY, health: 9.5, speed: 3, size: 1.45, force: 2 },
  [ZombieKind.butcher]: { ...HEAVY, health: 10, speed: 3.9, size: 1.42, force: 2.2 },
  [ZombieKind.undertaker]: { ...HEAVY, health: 11, speed: 3, size: 1.5, force: 1.8 },
  [ZombieKind.stoker]: { ...HEAVY, health: 13, speed: 2.8, size: 1.5, force: 1.8, shrugsOff: [burn, chill, shock] },
  [ZombieKind.bellringer]: { ...HEAVY, health: 14, speed: 2.9, size: 1.6, force: 2.2 },
  [ZombieKind.sapper]: { ...HEAVY, health: 14, armour: 4, isIron: true, speed: 3, size: 1.45, force: 1.8 },
  [ZombieKind.matron]: { ...HEAVY, health: 16, speed: 3.4, size: 1.55, force: 2 },
  [ZombieKind.hussar]: { ...HEAVY, health: 17, armour: 3, isIron: true, speed: 4.4, size: 1.5, force: 2.2 },
  [ZombieKind.oldIron]: { ...HEAVY, health: 16, armour: 7, isIron: true, speed: 2.4, size: 2.1, force: 2.4 },
  [ZombieKind.organist]: { ...HEAVY, health: 26, speed: 2.8, size: 1.9, force: 2.2 },
  [ZombieKind.millpond]: { ...HEAVY, health: 34, speed: 2.4, size: 2.3, force: 2.4, shrugsOff: [burn, chill, shock] },
  [ZombieKind.bertha]: { ...HEAVY, health: 34, armour: 9, isIron: true, speed: 2.2, size: 2.4, force: 2.6 },
  [ZombieKind.baron]: { ...HEAVY, health: 38, speed: 4.6, size: 1.8, force: 2.4 },
  [ZombieKind.boilerman]: {
    ...HEAVY,
    ...{ health: 40, armour: 9, isIron: true, speed: 2.8, size: 2.3, force: 2.6, shrugsOff: [burn, chill, shock] },
  },
  [ZombieKind.elmo]: { ...HEAVY, health: 44, speed: 3.8, size: 2, force: 2.4 },
  [ZombieKind.colossus]: { ...HEAVY, health: 58, speed: 2.6, size: 3.1, force: 3 },
  [ZombieKind.winter]: { ...HEAVY, health: 54, armour: 10, isIron: true, speed: 3, size: 2.5, force: 2.6 },
  [ZombieKind.miller]: { ...HEAVY, health: 76, armour: 12, isIron: true, speed: 3.6, size: 2.4, force: 2.8 },
};

/** Without legs they crawl, whatever they were. */
export const CRAWL_SPEED = 1.5;

/** All boxes are as a soldier would wear them. */
type Extras = { shield?: PartBox; sore?: PartBox };

const { shield, sore } = BodyPart;
const PLATES: PartBox = { part: shield, from: [-0.36, 0.55, -0.42], to: [0.36, 1.5, -0.22] };
const ON_ITS_BACK: PartBox = { part: sore, from: [-0.24, 0.85, 0.24], to: [0.24, 1.45, 0.55] };
const IN_ITS_BELLY: PartBox = { part: sore, from: [-0.2, 0.75, -0.32], to: [0.2, 1.15, -0.14] };
const IN_ITS_CHEST: PartBox = { part: sore, from: [-0.16, 1.08, -0.32], to: [0.16, 1.4, -0.14] };

/** What there is to hit on some of the dead besides their body: a shield while they have it, and where it hurts. */
const EXTRAS: Readonly<Partial<Record<ZombieKind, Extras>>> = {
  [ZombieKind.trencher]: { shield: { part: shield, from: [-0.27, 0.78, -0.3], to: [0.27, 1.42, -0.17] } },
  [ZombieKind.doorman]: { shield: { part: shield, from: [-0.52, 0.3, -0.62], to: [0.52, 1.95, -0.5] } },
  [ZombieKind.cinder]: { sore: { part: sore, from: [-0.18, 0.85, 0.24], to: [0.18, 1.38, 0.5] } },
  [ZombieKind.courier]: { sore: { part: sore, from: [0.2, 0.6, -0.2], to: [0.46, 1, 0.2] } },
  [ZombieKind.ox]: { sore: { part: sore, from: [-0.17, 0.95, 0.24], to: [0.17, 1.4, 0.5] } },
  [ZombieKind.butcher]: { sore: IN_ITS_BELLY },
  [ZombieKind.undertaker]: { sore: ON_ITS_BACK },
  [ZombieKind.stoker]: { sore: ON_ITS_BACK },
  [ZombieKind.bellringer]: { sore: IN_ITS_CHEST },
  [ZombieKind.sapper]: { shield: PLATES, sore: ON_ITS_BACK },
  [ZombieKind.matron]: { sore: IN_ITS_CHEST },
  [ZombieKind.hussar]: { shield: PLATES, sore: ON_ITS_BACK },
  [ZombieKind.oldIron]: { shield: PLATES, sore: ON_ITS_BACK },
  [ZombieKind.organist]: { sore: ON_ITS_BACK },
  [ZombieKind.millpond]: { sore: IN_ITS_BELLY },
  [ZombieKind.bertha]: { shield: PLATES, sore: ON_ITS_BACK },
  [ZombieKind.baron]: { sore: ON_ITS_BACK },
  [ZombieKind.boilerman]: { shield: PLATES, sore: ON_ITS_BACK },
  [ZombieKind.elmo]: { sore: IN_ITS_CHEST },
  [ZombieKind.colossus]: { sore: IN_ITS_CHEST },
  [ZombieKind.winter]: { shield: PLATES, sore: ON_ITS_BACK },
  [ZombieKind.miller]: { shield: PLATES, sore: ON_ITS_BACK },
};

/** `isArmoured` is whether it still has its door or plates. */
export function extrasOf(kind: ZombieKind, isArmoured: boolean): readonly PartBox[] {
  const extras = EXTRAS[kind];
  return [isArmoured ? extras?.shield : undefined, extras?.sore].filter((box) => box !== undefined);
}
