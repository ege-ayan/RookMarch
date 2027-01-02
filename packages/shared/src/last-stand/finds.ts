/** What somebody picks up where a position has held, and keeps until the stand is over. */
export const Find = {
  /** More health. */
  vest: 0,
  /** Sprints faster, is not slowed down by blows, and has one more thing to throw. */
  boots: 1,
  /** Loads and draws faster. */
  coffee: 2,
  /** Hits the dead harder. */
  steelCores: 3,
  /** Every kill heals. */
  flask: 4,
  /** Gets all of their ammunition back wherever others get some. */
  bandolier: 5,
  /** Their wire lasts longer. */
  pliers: 6,
  /** Gets back all parts of what they take down. */
  toolbox: 7,
  /** Finds more in each box of parts. */
  crowbar: 8,
  /** Helps others up faster. */
  bandages: 9,
} as const;
export type Find = (typeof Find)[keyof typeof Find];
export const FINDS: readonly Find[] = Object.values(Find);

/** Any of them together, with a bit for each. */
export type Finds = number;
export const NO_FINDS: Finds = 0;

/** So many lie there each time. */
const OFFERED = 3;

export function hasFind(finds: Finds, find: Find): boolean {
  return (finds & (1 << find)) !== 0;
}

export function withFind(finds: Finds, find: Find): Finds {
  return finds | (1 << find);
}

export function listFinds(finds: Finds): Find[] {
  return FINDS.filter((find) => hasFind(finds, find));
}

/** What somebody can choose from who has these already, among so many people. Nothing if there is nothing new. */
export function drawFinds(held: Finds, people: number, random: () => number): Finds {
  return FINDS.filter((find) => !hasFind(held, find) && (find !== Find.bandages || people > 1))
    .map((find) => ({ find, luck: random() }))
    .toSorted((one, other) => one.luck - other.luck)
    .slice(0, OFFERED)
    .reduce<Finds>((offer, { find }) => withFind(offer, find), NO_FINDS);
}
