import { BodyPart, type PartBox } from "../combat/hit-boxes.ts";

/** The dead that get up again. All of them share one body, the last ones a larger one. */
export const ZombieKind = {
  /** Walks. */
  shambler: 0,
  jogger: 1,
  sprinter: 2,
  /** Full of water that has gone bad. Bursts beside people. */
  drowned: 3,
  /** Calls more of them with a siren. */
  howler: 4,
  /** Jumps at people and holds them down. */
  leaper: 5,
  /** Walks behind a door. */
  doorman: 6,
  /** Runs through walls. */
  ox: 7,
  /** Wears what is left of a tank, and its gun. */
  oldIron: 8,
} as const;
export type ZombieKind = (typeof ZombieKind)[keyof typeof ZombieKind];

export const ZOMBIE_KINDS: readonly ZombieKind[] = Object.values(ZombieKind);

/** Each of these breaks a habit of people. Only a few are up at the same time. */
export const SPECIALS = [ZombieKind.drowned, ZombieKind.howler, ZombieKind.leaper, ZombieKind.doorman] as const;
/** One of these is a fight of its own. */
export const HEAVIES = [ZombieKind.ox, ZombieKind.oldIron] as const;

export function isSpecial(kind: ZombieKind): boolean {
  return SPECIALS.some((one) => one === kind);
}

export function isHeavy(kind: ZombieKind): boolean {
  return HEAVIES.some((one) => one === kind);
}

/** What one of the dead is busy with, as far as it can be seen. How it walks shows by itself. */
export const ZombieAction = {
  walk: 0,
  /** Lifts its arms, and strikes when that is over. */
  swipe: 1,
  climb: 2,
  /** Was hit hard. */
  stagger: 3,
  /** Comes out of the ground. */
  rise: 4,
  /** Cranks a siren. */
  howl: 5,
  /** Is about to burst. */
  swell: 6,
  /** Crouches, and then flies. */
  leap: 7,
  /** Lies on somebody. */
  pin: 8,
  /** Scrapes the ground before it charges. */
  stamp: 9,
  charge: 10,
  /** Has run into something that did not give way. */
  stunned: 11,
  /** Points its gun at somebody. */
  aim: 12,
} as const;
export type ZombieAction = (typeof ZombieAction)[keyof typeof ZombieAction];

export const ZOMBIE_ACTIONS: readonly ZombieAction[] = Object.values(ZombieAction);

export type ZombieTraits = {
  /** As a share of the health that is common in the wave. */
  health: number;
  /** What it holds or wears in front of it can take so much more, as such a share. 0 if there is nothing. */
  armour: number;
  /** Metres per second. */
  speed: number;
  /** Next to a soldier. */
  size: number;
  /** What a blow of it does, as a share of what is common in the wave. */
  force: number;
};

const COMMON = { health: 1, armour: 0, size: 1, force: 1 } as const;

export const ZOMBIE_TRAITS: Readonly<Record<ZombieKind, ZombieTraits>> = {
  [ZombieKind.shambler]: { ...COMMON, speed: 1.8 },
  [ZombieKind.jogger]: { ...COMMON, speed: 3.8 },
  [ZombieKind.sprinter]: { ...COMMON, health: 0.7, speed: 6 },
  [ZombieKind.drowned]: { ...COMMON, health: 2.6, speed: 2.3, size: 1.14 },
  [ZombieKind.howler]: { ...COMMON, health: 1.8, speed: 2.6, size: 1.05 },
  [ZombieKind.leaper]: { ...COMMON, health: 1.4, speed: 5 },
  [ZombieKind.doorman]: { ...COMMON, health: 1.8, armour: 3, speed: 2.3, size: 1.12, force: 1.5 },
  [ZombieKind.ox]: { health: 9.5, armour: 0, speed: 3, size: 1.45, force: 2 },
  [ZombieKind.oldIron]: { health: 16, armour: 7, speed: 2.4, size: 2.1, force: 2.4 },
};

/** Without legs they crawl, whatever they were. */
export const CRAWL_SPEED = 1.5;

/** What a drowned one leaves on the ground where it bursts, in metres. */
export const POOL_METRES = 2.8;

/** As a soldier would wear them. */
const DOOR: readonly PartBox[] = [{ part: BodyPart.shield, from: [-0.52, 0.3, -0.62], to: [0.52, 1.95, -0.5] }];
const PLATES: readonly PartBox[] = [{ part: BodyPart.shield, from: [-0.36, 0.55, -0.42], to: [0.36, 1.5, -0.22] }];
const LANTERN: readonly PartBox[] = [{ part: BodyPart.sore, from: [-0.17, 0.95, 0.24], to: [0.17, 1.4, 0.5] }];
const ENGINE: readonly PartBox[] = [{ part: BodyPart.sore, from: [-0.24, 0.85, 0.24], to: [0.24, 1.45, 0.55] }];

/** What there is to hit on one of the dead besides its body. `isArmoured` is whether it still has its door or plates. */
export function extrasOf(kind: ZombieKind, isArmoured: boolean): readonly PartBox[] {
  switch (kind) {
    case ZombieKind.doorman:
      return isArmoured ? DOOR : [];
    case ZombieKind.ox:
      return LANTERN;
    case ZombieKind.oldIron:
      return isArmoured ? [...PLATES, ...ENGINE] : ENGINE;
    case ZombieKind.shambler:
    case ZombieKind.jogger:
    case ZombieKind.sprinter:
    case ZombieKind.drowned:
    case ZombieKind.howler:
    case ZombieKind.leaper:
      return [];
  }
}
