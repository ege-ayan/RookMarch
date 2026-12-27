import type { NightPlan } from "../maps/game-map.ts";
import type { Position } from "../movement/collision.ts";
import { storeInReach } from "./stores.ts";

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

/** Far from everybody. */
const OPEN = { at: [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY] } as const;

/**
 * The number of the nearest place where someone can spend points, or null. Doors are counted on after the
 * stores. `missing` is what is still to be paid for each, and nobody pays for one that is open.
 */
export function counterInReach(
  { stores, doors }: Pick<NightPlan, "stores" | "doors">,
  missing: readonly number[],
  feet: Position,
): number | null {
  return storeInReach([...stores, ...doors.map((door, index) => (missing[index] === 0 ? OPEN : door))], feet);
}
