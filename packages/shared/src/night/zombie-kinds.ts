/** The dead that get up again. All of them share one body, the large ones a larger one. */
export const ZombieKind = {
  /** One of the fallen of a battle, who walks slowly and never alone. */
  walker: 0,
  /** Only somebody who sprints gets away from it. */
  runner: 1,
  /** Calls more of them. */
  howler: 2,
  /** A giant that charges through walls. */
  ox: 3,
} as const;
export type ZombieKind = (typeof ZombieKind)[keyof typeof ZombieKind];

export const ZOMBIE_KINDS: readonly ZombieKind[] = Object.values(ZombieKind);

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
  /** Calls out. */
  howl: 5,
  /** Scrapes the ground before it charges. */
  stamp: 6,
  charge: 7,
  /** Has run into something that did not give way. */
  stunned: 8,
} as const;
export type ZombieAction = (typeof ZombieAction)[keyof typeof ZombieAction];

export const ZOMBIE_ACTIONS: readonly ZombieAction[] = Object.values(ZombieAction);
