import { TICKS_PER_SECOND } from "../rules.ts";

/** What the night does to everybody at once, for all to see. */
export const Omen = {
  none: 0,
  /** Every lamp is out. */
  darkness: 1,
  /** The sun rises, hours too early. */
  falseDawn: 2,
  /** A note that lamps burst from. */
  highNote: 3,
  /** The suits of a hand of cards, each of which the field marshal plays differently. */
  spades: 4,
  clubs: 5,
  hearts: 6,
  diamonds: 7,
} as const;
export type Omen = (typeof Omen)[keyof typeof Omen];
export const OMENS: readonly Omen[] = Object.values(Omen);

/** In the order in which they are played. */
export const SUITS = [Omen.spades, Omen.clubs, Omen.hearts, Omen.diamonds] as const;
export type Suit = (typeof SUITS)[number];

/** Whether one cannot see further than by the light of a torch. */
export function isDark(omen: Omen): boolean {
  return omen === Omen.darkness || omen === Omen.highNote;
}

/** How long people may believe that they have won. */
export const FALSE_DAWN_TICKS = TICKS_PER_SECOND * 13;
