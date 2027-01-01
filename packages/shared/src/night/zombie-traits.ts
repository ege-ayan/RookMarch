import { BodyPart, type PartBox } from "../combat/hit-boxes.ts";
import { Affliction } from "./afflictions.ts";
import { ZombieKind } from "./zombie-kinds.ts";

export type ZombieTraits = {
  /** As a share of the health that is common in the wave. */
  health: number;
  /** What it holds or wears in front of it can take so much more, as such a share. 0 if there is nothing. */
  armour: number;
  /** Metres per second. */
  speed: number;
  /** How much faster it is over the last few metres. */
  lunge: number;
  /** Next to a soldier. */
  size: number;
  /** What a blow of it does, as a share of what is common in the wave. */
  force: number;
  /** What it does not care about. */
  shrugsOff: readonly Affliction[];
};

const COMMON = { health: 1, armour: 0, size: 1, force: 1, lunge: 1, shrugsOff: [] } as const;
/**
 * Nothing holds one of these up for long. Their health is made for a fight of about a minute, with what somebody can
 * have earned until then.
 */
const HEAVY = { armour: 0, lunge: 1, shrugsOff: [Affliction.chill, Affliction.shock] } as const;
const { burn, chill, shock } = Affliction;

export const ZOMBIE_TRAITS: Readonly<Record<ZombieKind, ZombieTraits>> = {
  [ZombieKind.guest]: { ...COMMON, speed: 4.7 },
  [ZombieKind.runner]: { ...COMMON, health: 0.8, speed: 6 },
  [ZombieKind.creeper]: { ...COMMON, health: 0.6, speed: 5.6, force: 0.8 },
  [ZombieKind.trencher]: { ...COMMON, health: 1.3, armour: 1.4, speed: 4.1, size: 1.06, force: 1.3 },
  [ZombieKind.drowned]: { ...COMMON, health: 2.4, speed: 3.6, size: 1.14 },
  [ZombieKind.howler]: { ...COMMON, health: 1.8, speed: 4, size: 1.05 },
  [ZombieKind.leaper]: { ...COMMON, health: 1.4, speed: 5.4 },
  [ZombieKind.doorman]: { ...COMMON, health: 1.8, armour: 3, speed: 3.6, size: 1.12, force: 1.5 },
  [ZombieKind.cinder]: { ...COMMON, health: 1.5, speed: 4.8, size: 1.04, shrugsOff: [burn] },
  [ZombieKind.courier]: { ...COMMON, health: 0.8, speed: 6.3 },
  [ZombieKind.digger]: { ...COMMON, health: 1.7, speed: 4.2, size: 1.08, force: 1.4 },
  [ZombieKind.wireman]: { ...COMMON, health: 1.7, speed: 4, size: 1.05, shrugsOff: [shock] },
  [ZombieKind.shade]: { ...COMMON, health: 0.9, speed: 5.2, force: 1.5 },
  [ZombieKind.widow]: { ...COMMON, health: 4, speed: 7.2, size: 1.08, force: 2.6, shrugsOff: [shock] },
  [ZombieKind.patient]: { ...COMMON, health: 2.6, speed: 8.5, size: 1.1, force: 2, shrugsOff: [burn, chill, shock] },
  [ZombieKind.porter]: { ...COMMON, health: 2.8, speed: 4, size: 1.18, force: 1.4 },
  [ZombieKind.impostor]: { ...COMMON, health: 1.6, speed: 6.6, force: 1.8 },
  [ZombieKind.butcher]: { ...HEAVY, health: 14, speed: 4.4, size: 1.42, force: 2 },
  [ZombieKind.stoker]: { ...HEAVY, health: 22, speed: 3.6, size: 1.5, force: 1.8, shrugsOff: [burn, chill, shock] },
  [ZombieKind.concierge]: { ...HEAVY, health: 36, speed: 4, size: 1.5, force: 2 },
  [ZombieKind.soprano]: { ...HEAVY, health: 54, speed: 3.4, size: 1.6, force: 2.4 },
  [ZombieKind.foreman]: { ...HEAVY, health: 72, armour: 5, speed: 3.8, size: 1.6, force: 2.2 },
  [ZombieKind.marshal]: { ...HEAVY, health: 115, speed: 4, size: 1.75, force: 2.4 },
  [ZombieKind.walker]: { ...COMMON, speed: 2.4, lunge: 1.6 },
  [ZombieKind.ox]: { ...HEAVY, health: 14, speed: 2.6, size: 1.38, force: 2.2 },
};

/** Without legs they crawl, whatever they were. */
export const CRAWL_SPEED = 1.5;

/** All boxes are as a soldier would wear them. */
type Extras = { shield?: PartBox; sore?: PartBox };

const { shield, sore } = BodyPart;
const PLATES: PartBox = { part: shield, from: [-0.36, 0.55, -0.42], to: [0.36, 1.5, -0.22] };
const ON_ITS_BACK: PartBox = { part: sore, from: [-0.24, 0.85, 0.24], to: [0.24, 1.45, 0.55] };
const IN_ITS_BELLY: PartBox = { part: sore, from: [-0.2, 0.75, -0.32], to: [0.2, 1.15, -0.14] };
const AT_ITS_THROAT: PartBox = { part: sore, from: [-0.14, 1.4, -0.26], to: [0.14, 1.56, -0.06] };
const ITS_CLOCK: PartBox = { part: shield, from: [-0.3, 0.9, -0.46], to: [0.3, 1.46, -0.22] };
const IN_ITS_CHEST: PartBox = { part: sore, from: [-0.16, 1.08, -0.32], to: [0.16, 1.4, -0.14] };

/** What there is to hit on some of the dead besides their body: a shield while they have it, and where it hurts. */
const EXTRAS: Readonly<Partial<Record<ZombieKind, Extras>>> = {
  [ZombieKind.trencher]: { shield: { part: shield, from: [-0.27, 0.78, -0.3], to: [0.27, 1.42, -0.17] } },
  [ZombieKind.doorman]: { shield: { part: shield, from: [-0.52, 0.3, -0.62], to: [0.52, 1.95, -0.5] } },
  [ZombieKind.cinder]: { sore: { part: sore, from: [-0.18, 0.85, 0.24], to: [0.18, 1.38, 0.5] } },
  [ZombieKind.courier]: { sore: { part: sore, from: [0.2, 0.6, -0.2], to: [0.46, 1, 0.2] } },
  [ZombieKind.butcher]: { sore: IN_ITS_BELLY },
  [ZombieKind.stoker]: { sore: ON_ITS_BACK },
  [ZombieKind.concierge]: { sore: ON_ITS_BACK },
  [ZombieKind.soprano]: { sore: AT_ITS_THROAT },
  [ZombieKind.foreman]: { shield: ITS_CLOCK, sore: IN_ITS_CHEST },
  [ZombieKind.marshal]: { shield: PLATES, sore: ON_ITS_BACK },
  [ZombieKind.ox]: { sore: ON_ITS_BACK },
};

/** `isArmoured` is whether it still has its door or plates. */
export function extrasOf(kind: ZombieKind, isArmoured: boolean): readonly PartBox[] {
  const extras = EXTRAS[kind];
  return [isArmoured ? extras?.shield : undefined, extras?.sore].filter((box) => box !== undefined);
}
