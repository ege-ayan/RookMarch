/** The dead that get up again. All but the last few share one body. */
export const ZombieKind = {
  /** Walks. */
  shambler: 0,
  jogger: 1,
  sprinter: 2,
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
} as const;
export type ZombieAction = (typeof ZombieAction)[keyof typeof ZombieAction];

export const ZOMBIE_ACTIONS: readonly ZombieAction[] = Object.values(ZombieAction);

export type ZombieTraits = {
  /** As a share of the health that is common in the wave. */
  health: number;
  /** Metres per second. */
  speed: number;
};

export const ZOMBIE_TRAITS: Readonly<Record<ZombieKind, ZombieTraits>> = {
  [ZombieKind.shambler]: { health: 1, speed: 1.8 },
  [ZombieKind.jogger]: { health: 1, speed: 3.8 },
  [ZombieKind.sprinter]: { health: 0.7, speed: 6 },
};

/** Without legs they crawl, whatever they were. */
export const CRAWL_SPEED = 1.5;
