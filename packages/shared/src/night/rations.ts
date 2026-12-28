/** What makes someone stronger until they die. Each is a bit, so that a number holds any of them. */
export const Ration = {
  /** More health. */
  iron: 1,
  /** Loads and draws faster. */
  coffee: 2,
  /** Sprints faster, and blows do not slow them down. */
  socks: 4,
  /** Gets others up faster, and heals sooner. */
  flask: 8,
  /** Carries more. */
  pockets: 16,
  /** Gets up by themselves, once. */
  salts: 32,
  /** Survives a deadly blow, once in a wave. */
  charm: 64,
  /** Sees at night. Hits to the head and to other sore places do more. */
  carrots: 128,
  /** Whoever kills with a blade feels better for it. */
  horseshoe: 256,
} as const;
export type Ration = (typeof Ration)[keyof typeof Ration];

export const RATIONS: readonly Ration[] = Object.values(Ration);

/** Nobody has more of them at a time. */
export const MOST_RATIONS = 5;

/** Any of them together. */
export type Rations = number;
export const NO_RATIONS: Rations = 0;

export function hasRation(rations: Rations, ration: Ration): boolean {
  return (rations & ration) !== 0;
}

export function countOf(rations: Rations): number {
  return RATIONS.filter((ration) => hasRation(rations, ration)).length;
}
