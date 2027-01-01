import { STAND_PLAYERS, TICKS_PER_SECOND } from "../rules.ts";

/** How many of the dead are up at the same time at most, against somebody alone and against all ten. */
const AT_ONCE = { alone: 15, together: 100 } as const;

const seconds = (count: number): number => count * TICKS_PER_SECOND;

export const STAND_TICKS = {
  preparation: seconds(30),
  push: seconds(95),
  breather: seconds(25),
  /** A position is lost that nobody has been at for so long. */
  overrun: seconds(20),
  help: seconds(4),
  bleeding: seconds(45),
  /** For somebody alone, to get up by a kill. */
  secondWind: seconds(15),
} as const;

export type Push = {
  /** What an ordinary one can take, and what a blow of it takes from somebody. */
  health: number;
  blow: number;
  /** How much there is at once of the most that there can be. */
  crowd: number;
  /** Which share of those that come are runners. All others walk. */
  runners: number;
  /** How many howlers are up at a time. */
  howlers: number;
  /** How many oxen come in all. */
  oxen: number;
  /** From how many sides they come. */
  sides: number;
};

/** One after the other, and then the sun rises. */
const PUSHES: readonly Push[] = [
  { health: 100, blow: 16, crowd: 0.6, runners: 0.08, howlers: 0, oxen: 0, sides: 1 },
  { health: 100, blow: 18, crowd: 0.7, runners: 0.2, howlers: 1, oxen: 0, sides: 1 },
  { health: 110, blow: 18, crowd: 0.8, runners: 0.25, howlers: 1, oxen: 1, sides: 2 },
  { health: 120, blow: 20, crowd: 0.9, runners: 0.3, howlers: 1, oxen: 1, sides: 2 },
  { health: 130, blow: 22, crowd: 1, runners: 0.35, howlers: 2, oxen: 2, sides: 3 },
];
export const LAST_PUSH = PUSHES.length;

/** By its number, which begins with 1. */
export function pushAt(number: number): Push {
  const push = PUSHES[number - 1];
  if (push === undefined) {
    throw new RangeError(`There is no push ${number}.`);
  }
  return push;
}

/** How many of the dead are up at the same time in a push against so many people. */
export function crowdOf({ crowd }: Pick<Push, "crowd">, people: number): number {
  const { alone, together } = AT_ONCE;
  const share = (Math.min(people, STAND_PLAYERS) - 1) / (STAND_PLAYERS - 1);
  return Math.round((alone + (together - alone) * Math.max(0, share)) * crowd);
}

/** From the first tick to dawn. */
export const NIGHT_TICKS =
  STAND_TICKS.preparation + LAST_PUSH * STAND_TICKS.push + (LAST_PUSH - 1) * STAND_TICKS.breather;
