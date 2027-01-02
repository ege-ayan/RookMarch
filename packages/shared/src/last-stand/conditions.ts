/** What is different at a position for as long as it is held. */
export const Condition = {
  none: 0,
  /** Nobody sees far. */
  fog: 1,
  /** No star shell goes up. */
  blackout: 2,
  /** Nobody is told from where they come. */
  silence: 3,
  /** More of them run. */
  pack: 4,
  /** Each rush brings an ox more. */
  herd: 5,
  /** There is always a howler more. */
  choir: 6,
} as const;
export type Condition = (typeof Condition)[keyof typeof Condition];
export const CONDITIONS: readonly Condition[] = Object.values(Condition);

export type ConditionTraits = {
  /** How many more boxes of parts wait there for people who dare to go. */
  boxes: number;
  /** What comes on top of each rush. */
  runners: number;
  howlers: number;
  oxen: number;
};

const PLAIN = { runners: 0, howlers: 0, oxen: 0 } as const;

export const CONDITION_TRAITS: Readonly<Record<Condition, ConditionTraits>> = {
  [Condition.none]: { ...PLAIN, boxes: 0 },
  [Condition.fog]: { ...PLAIN, boxes: 3 },
  [Condition.blackout]: { ...PLAIN, boxes: 2 },
  [Condition.silence]: { ...PLAIN, boxes: 3 },
  [Condition.pack]: { ...PLAIN, boxes: 4, runners: 0.35 },
  [Condition.herd]: { ...PLAIN, boxes: 5, oxen: 1 },
  [Condition.choir]: { ...PLAIN, boxes: 4, howlers: 1 },
};
