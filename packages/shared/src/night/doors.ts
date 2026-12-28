/** Prices are for so many people, and fewer pay their part of it. */
const PRICED_FOR = 4;
/** What someone puts in who does not want to pay for all of it, and what prices are rounded up to. */
const SHARE = 100;
const PRICE_STEP = 10;

/** What a door costs that would cost four people so much. */
export function doorPrice(price: number, people: number): number {
  return Math.ceil((price * Math.max(1, people)) / PRICED_FOR / PRICE_STEP) * PRICE_STEP;
}

/** What somebody can put in at a door for which so much is missing: all of it, or a share. */
export function doorOffers(missing: number): readonly number[] {
  return missing > SHARE ? [missing, SHARE] : [missing];
}
