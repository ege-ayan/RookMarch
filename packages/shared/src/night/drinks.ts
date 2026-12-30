/** What the bar of the hotel mixes. Each makes someone stronger until they die, and is a bit, so that a number holds any of them. */
export const Drink = {
  /** More health. */
  stoneFence: 1,
  /** Loads and draws faster. */
  irishCoffee: 2,
  /** Sprints faster, is not slowed down by blows, and carries more. */
  moscowMule: 4,
  /** Gets up by themselves, once, and helps others up in half the time. */
  corpseReviver: 8,
  /** Takes everything near along when they go down, and hits harder from the floor. */
  lastWord: 16,
  /** Every kill heals. */
  bloodyMary: 32,
  /** Sees in the dark. Hits to the head and to other sore places do more. */
  whiteLady: 64,
  /** With the torch off, every hit does more. */
  blackVelvet: 128,
  /** Whoever loads an empty weapon sets fire to those around them. */
  blueBlazer: 256,
} as const;
export type Drink = (typeof Drink)[keyof typeof Drink];

export const DRINKS: readonly Drink[] = Object.values(Drink);

/** Nobody can stand more of them than this. */
export const MOST_DRINKS = 4;

/** Any of them together. */
export type Drinks = number;
export const NO_DRINKS: Drinks = 0;

export function hasDrink(drinks: Drinks, drink: Drink): boolean {
  return (drinks & drink) !== 0;
}

export function countDrinks(drinks: Drinks): number {
  return DRINKS.filter((drink) => hasDrink(drinks, drink)).length;
}
