import { STAND_PLAYERS, TICKS_PER_SECOND } from "../rules.ts";

/** How many of the dead are up at the same time at most, against somebody alone and against all ten. */
const AT_ONCE = { alone: 15, together: 100 } as const;

const seconds = (count: number): number => count * TICKS_PER_SECOND;

export const STAND_TICKS = {
  /** At each position, before the push. Whoever gets there early has more. */
  preparation: seconds(30),
  /** On the way from one position to the next, at most. */
  march: seconds(60),
  /** A position is lost that nobody has been at for so long. */
  overrun: seconds(20),
  help: seconds(4),
  bleeding: seconds(45),
  /** For somebody alone, to get up by a kill. */
  secondWind: seconds(15),
} as const;

/** Who comes, from the beginning of a rush until the next one. */
export type Rush = {
  name: string;
  /** When it comes, in ticks from the beginning of its push. */
  at: number;
  /** How much there is at once of the most that there can be. */
  crowd: number;
  /** Which share of the squads are packs of runners. All others walk. */
  runners: number;
  /** How many howlers are up at a time. */
  howlers: number;
  /** How many oxen come with it. */
  oxen: number;
  /** From how many sides it comes. */
  sides: number;
};

/** What a position has to hold out against. */
export type Push = {
  ticks: number;
  /** What an ordinary one can take, and what a blow of it takes from somebody. */
  health: number;
  blow: number;
  rushes: readonly Rush[];
};

const PLAIN = { runners: 0, howlers: 0, oxen: 0, sides: 1 } as const;

/** One at each position, and then the sun rises. Each rush has an idea of its own. */
const PUSHES: readonly Push[] = [
  {
    ...{ ticks: seconds(75), health: 100, blow: 16 },
    rushes: [
      { ...PLAIN, name: "They get up", at: seconds(2), crowd: 0.55 },
      { ...PLAIN, name: "The pack", at: seconds(26), crowd: 0.65, runners: 0.5 },
      { ...PLAIN, name: "The ox", at: seconds(50), crowd: 0.75, runners: 0.15, oxen: 1, sides: 2 },
    ],
  },
  {
    ...{ ticks: seconds(110), health: 120, blow: 20 },
    rushes: [
      { ...PLAIN, name: "Voices on the radio", at: seconds(2), crowd: 0.7, runners: 0.15, howlers: 2, sides: 2 },
      { ...PLAIN, name: "The hunt", at: seconds(28), crowd: 0.8, runners: 0.65, sides: 2 },
      { ...PLAIN, name: "Two oxen", at: seconds(54), crowd: 0.9, runners: 0.2, howlers: 1, oxen: 2, sides: 2 },
      { name: "Everybody", at: seconds(80), crowd: 1, runners: 0.35, howlers: 2, oxen: 1, sides: 3 },
    ],
  },
];

/** Those who come after people on their way, and wait for them there. */
export const PURSUIT: Rush = { ...PLAIN, name: "Move out", at: 0, crowd: 0.55, runners: 0.4 };

export const LAST_PUSH = PUSHES.length;

/** By its number, which begins with 1. */
export function pushAt(number: number): Push {
  const push = PUSHES[number - 1];
  if (push === undefined) {
    throw new RangeError(`There is no push ${number}.`);
  }
  return push;
}

/** How many of the dead are up at the same time in a rush against so many people. */
export function crowdOf({ crowd }: Pick<Rush, "crowd">, people: number): number {
  const { alone, together } = AT_ONCE;
  const share = (Math.min(people, STAND_PLAYERS) - 1) / (STAND_PLAYERS - 1);
  return Math.round((alone + (together - alone) * Math.max(0, share)) * crowd);
}

/** From the first tick to dawn. */
export const NIGHT_TICKS =
  PUSHES.reduce((sum, { ticks }) => sum + STAND_TICKS.preparation + ticks, 0) + (LAST_PUSH - 1) * STAND_TICKS.march;
