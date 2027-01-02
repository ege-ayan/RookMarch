import { STAND_PLAYERS, TICKS_PER_SECOND } from "../rules.ts";
import { CONDITION_TRAITS, type Condition } from "./conditions.ts";

/** How many of the dead are up at the same time at most, against somebody alone and against all ten. */
const AT_ONCE = { alone: 15, together: 100 } as const;

const seconds = (count: number): number => count * TICKS_PER_SECOND;

export const STAND_TICKS = {
  /** At each position, before the push. Whoever gets there early has more. */
  preparation: seconds(30),
  /** To choose a find, and to decide where to go. Once everybody has said what they want it is over. */
  crossroads: seconds(25),
  /** A position is lost that nobody has been at for so long. */
  overrun: seconds(20),
  help: seconds(4),
  bleeding: seconds(45),
  /** For somebody alone, to get up by a kill. */
  secondWind: seconds(15),
} as const;

/** On the way to a position that is so far away, at most. */
export function marchTicks(metres: number): number {
  return seconds(Math.round(20 + metres * 0.3));
}

/** Each rush has an idea of its own. */
export const RushKind = {
  walkers: 0,
  pack: 1,
  ox: 2,
  column: 3,
  radio: 4,
  hunt: 5,
  ring: 6,
  stampede: 7,
  twoOxen: 8,
  choir: 9,
  herd: 10,
  everybody: 11,
  /** Those who come after people on their way, and wait for them there. */
  pursuit: 12,
} as const;
export type RushKind = (typeof RushKind)[keyof typeof RushKind];
export const RUSH_KINDS: readonly RushKind[] = Object.values(RushKind);

type RushTraits = {
  /** The first push in which it can come, null for what is never drawn. */
  from: number | null;
  /** How large its crowd is, next to that of others in the same push. */
  size: number;
  /** Which share of the squads are packs of runners. All others walk. */
  runners: number;
  /** How many howlers are up at a time. */
  howlers: number;
  /** How many oxen come with it. */
  oxen: number;
  /** From how many sides it comes. */
  sides: number;
};

const PLAIN = { from: 1, size: 1, runners: 0, howlers: 0, oxen: 0, sides: 1 } as const;

const RUSH_TRAITS: Readonly<Record<RushKind, RushTraits>> = {
  [RushKind.walkers]: PLAIN,
  [RushKind.pack]: { ...PLAIN, runners: 0.5 },
  [RushKind.ox]: { ...PLAIN, runners: 0.15, oxen: 1, sides: 2 },
  [RushKind.column]: { ...PLAIN, size: 1.25 },
  [RushKind.radio]: { ...PLAIN, from: 2, runners: 0.15, howlers: 2, sides: 2 },
  [RushKind.hunt]: { ...PLAIN, from: 2, runners: 0.65, sides: 2 },
  [RushKind.ring]: { ...PLAIN, from: 2, size: 0.9, runners: 0.1, sides: 4 },
  [RushKind.stampede]: { ...PLAIN, from: 3, size: 0.7, runners: 1 },
  [RushKind.twoOxen]: { ...PLAIN, from: 3, runners: 0.2, howlers: 1, oxen: 2, sides: 2 },
  [RushKind.choir]: { ...PLAIN, from: 4, size: 0.8, runners: 0.2, howlers: 3, sides: 2 },
  [RushKind.herd]: { ...PLAIN, from: 5, size: 0.7, oxen: 4, sides: 3 },
  [RushKind.everybody]: { ...PLAIN, from: null, size: 1.2, runners: 0.35, howlers: 2, oxen: 1, sides: 3 },
  [RushKind.pursuit]: { ...PLAIN, from: null, runners: 0.4 },
};

/** Who comes, from the beginning of a rush until the next one. */
export type Rush = Omit<RushTraits, "from" | "size"> & {
  kind: RushKind;
  /** When it comes, in ticks from the beginning of its push. */
  at: number;
  /** How much there is at once of the most that there can be. */
  crowd: number;
};

/** What a position has to hold out against. */
export type Push = {
  ticks: number;
  /** What an ordinary one can take, and what a blow of it takes from somebody. */
  health: number;
  blow: number;
  rushes: readonly Rush[];
};

/** A night has so many pushes. After the last of them people can wait for the sun, or go on. */
export const PUSHES_PER_NIGHT = 3;

/** What grows from one push to the next: always so much to begin with, so much more each time, and never above. */
const GROWTH = {
  health: { first: 100, each: 12, most: 320 },
  blow: { first: 16, each: 2, most: 36 },
  crowd: { first: 0.55, each: 0.06, most: 1 },
} as const;
const RUSH_SECONDS = { first: 2, each: 25 } as const;
/** Each rush is larger than the one before by so much of the most that there can be. */
const MORE_EACH_RUSH = 0.1;

/**
 * What a push has is meant for about four people. Somebody alone meets less of it, as nobody covers them or helps
 * them up, and a crowd meets more, as all of them shoot at the same ones.
 */
const BY_PEOPLE = {
  health: { alone: 0.85, together: 1.3 },
  blow: { alone: 0.75, together: 1.25 },
  greatOnes: { alone: 0.5, together: 2 },
} as const;

/** What a blow takes from somebody in the very first push. */
export const FIRST_BLOW = GROWTH.blow.first;

/** What people are followed by on their way, whatever they have been through. */
export const PURSUIT: Rush = { ...RUSH_TRAITS[RushKind.pursuit], kind: RushKind.pursuit, at: 0, crowd: 0.55 };

/** Nights are counted from 1, as pushes are. */
export function nightOf(push: number): number {
  return Math.ceil(push / PUSHES_PER_NIGHT);
}

export function isLastOfNight(push: number): boolean {
  return push % PUSHES_PER_NIGHT === 0;
}

/** Draws what comes with the push of this number. The last one of each night ends with everybody. */
export function drawPush(number: number, condition: Condition, random: () => number): Push {
  const isLast = isLastOfNight(number);
  const count = isLast ? 4 : 3;
  const kinds = [...drawnKinds(number, isLast ? count - 1 : count, random), ...(isLast ? [RushKind.everybody] : [])];
  const more = CONDITION_TRAITS[condition];
  return {
    ticks: seconds(RUSH_SECONDS.first + RUSH_SECONDS.each * count),
    health: grown(GROWTH.health, number),
    blow: grown(GROWTH.blow, number),
    rushes: kinds.map((kind, index) => {
      const { size, runners, howlers, oxen, sides } = RUSH_TRAITS[kind];
      return {
        ...{ kind, sides, howlers: howlers + more.howlers, oxen: oxen + more.oxen },
        runners: Math.min(1, runners + more.runners),
        at: seconds(RUSH_SECONDS.first + RUSH_SECONDS.each * index),
        crowd: Math.min(GROWTH.crowd.most, (grown(GROWTH.crowd, number) + MORE_EACH_RUSH * index) * size),
      };
    }),
  };
}

/** Different ones, the easier ones first. The very first rush is always the same, so that people can find their feet. */
function drawnKinds(push: number, count: number, random: () => number): RushKind[] {
  const fromOf = (kind: RushKind): number => RUSH_TRAITS[kind].from ?? Number.POSITIVE_INFINITY;
  // Who has just been added is more likely to come than who has been there from the beginning.
  const drawn = RUSH_KINDS.filter((kind) => fromOf(kind) <= push)
    .map((kind) => ({ kind, luck: random() * (1 + Math.min(push, fromOf(kind))) }))
    .toSorted((one, other) => other.luck - one.luck)
    .map(({ kind }) => kind);
  const begun = push === 1 ? [RushKind.walkers, ...drawn.filter((kind) => kind !== RushKind.walkers)] : drawn;
  return begun.slice(0, count).toSorted((one, other) => one - other);
}

function grown({ first, each, most }: Readonly<Record<"first" | "each" | "most", number>>, push: number): number {
  return Math.min(most, first + each * (push - 1));
}

/** How many of the dead are up at the same time in a rush against so many people. */
export function crowdOf({ crowd }: Pick<Rush, "crowd">, people: number): number {
  return Math.round(between(AT_ONCE, people) * crowd);
}

/** What an ordinary one can take, and what a blow of it takes, in a push against so many people. */
export function strengthOf(
  { health, blow }: Pick<Push, "health" | "blow">,
  people: number,
): Pick<Push, "health" | "blow"> {
  return { health: health * between(BY_PEOPLE.health, people), blow: blow * between(BY_PEOPLE.blow, people) };
}

/** How many of the great ones come against so many people where a few would get `count` of them. */
export function greatOnesOf(count: number, people: number): number {
  return count === 0 ? 0 : Math.max(1, Math.round(count * between(BY_PEOPLE.greatOnes, people)));
}

function between({ alone, together }: Readonly<Record<"alone" | "together", number>>, people: number): number {
  const share = (Math.min(people, STAND_PLAYERS) - 1) / (STAND_PLAYERS - 1);
  return alone + (together - alone) * Math.max(0, share);
}
