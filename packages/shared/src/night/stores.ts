import { type HandWeapon, Weapon } from "../combat/arsenal.ts";
import { gearOf } from "../combat/kits.ts";
import { lacksSpares, lacksThrown, type Soldier } from "../combat/soldier.ts";
import type { Position } from "../movement/collision.ts";
import { countOf, hasRation, MOST_RATIONS, Ration } from "./rations.ts";

/** Where points can be spent. */
export const StoreKind = {
  ammunition: 0,
  guns: 1,
  /** What makes someone stronger until they die. */
  rations: 2,
  /** Makes all weapons of someone stronger for the rest of the night. */
  armourer: 3,
} as const;
export type StoreKind = (typeof StoreKind)[keyof typeof StoreKind];

export const OfferKind = { spares: 0, thrown: 1, weapon: 2, ration: 3, tuning: 4 } as const;
export type OfferKind = (typeof OfferKind)[keyof typeof OfferKind];

export type Offer =
  /** All the ammunition that somebody can carry. */
  | { kind: typeof OfferKind.spares }
  /** As many grenades as belong to their kit. */
  | { kind: typeof OfferKind.thrown }
  /** Takes the place of the weapon in their hands, if both are full. */
  | { kind: typeof OfferKind.weapon; weapon: HandWeapon; price: number }
  | { kind: typeof OfferKind.ration; ration: Ration }
  | { kind: typeof OfferKind.tuning };

/** Who wants to buy something. */
export type Customer = {
  soldier: Soldier;
  /** How often the armourer has worked for them. */
  tuning: number;
  /** How often they have bought smelling salts, which get dearer. */
  saltsBought: number;
};

const PRICES = { spares: 300, thrown: 200, saltsRise: 500 } as const;

const RATION_PRICES: Readonly<Record<Ration, number>> = {
  [Ration.iron]: 2000,
  [Ration.coffee]: 1500,
  [Ration.socks]: 1500,
  [Ration.flask]: 1500,
  [Ration.pockets]: 1500,
  [Ration.salts]: 1500,
  [Ration.charm]: 3000,
};

/** What each visit to the armourer costs, and how much harder all weapons hit after so many. */
const TUNING_PRICES = [1500, 3000, 5000] as const;
const TUNED_FORCE = [1, 1.5, 2.25, 3] as const;
export const MOST_TUNING = TUNING_PRICES.length;

const WEAPONS_ON_OFFER = [
  { weapon: Weapon.garand, price: 500 },
  { weapon: Weapon.trenchGun, price: 600 },
  { weapon: Weapon.mp40, price: 700 },
  { weapon: Weapon.ppsh, price: 900 },
  { weapon: Weapon.bar, price: 1200 },
  { weapon: Weapon.kar98kScoped, price: 1200 },
  { weapon: Weapon.dp27, price: 1300 },
  { weapon: Weapon.mg42, price: 1500 },
  { weapon: Weapon.panzerschreck, price: 1500 },
] as const;

/** What each store has. At most nine things, one for each number key. */
export const OFFERS: Readonly<Record<StoreKind, readonly Offer[]>> = {
  [StoreKind.ammunition]: [{ kind: OfferKind.spares }, { kind: OfferKind.thrown }],
  [StoreKind.guns]: WEAPONS_ON_OFFER.map((one) => ({ kind: OfferKind.weapon, ...one })),
  [StoreKind.rations]: Object.values(Ration).map((ration) => ({ kind: OfferKind.ration, ration })),
  [StoreKind.armourer]: [{ kind: OfferKind.tuning }],
};

export function priceOf(offer: Offer, { tuning, saltsBought }: Pick<Customer, "tuning" | "saltsBought">): number {
  switch (offer.kind) {
    case OfferKind.spares:
      return PRICES.spares;
    case OfferKind.thrown:
      return PRICES.thrown;
    case OfferKind.weapon:
      return offer.price;
    case OfferKind.ration:
      return RATION_PRICES[offer.ration] + (offer.ration === Ration.salts ? saltsBought * PRICES.saltsRise : 0);
    case OfferKind.tuning:
      return TUNING_PRICES[Math.min(tuning, MOST_TUNING - 1)] ?? 0;
  }
}

/** Whether somebody would get anything for their points. */
export function isUseful(offer: Offer, { soldier, tuning }: Customer): boolean {
  const { arms, rations } = soldier;
  switch (offer.kind) {
    case OfferKind.spares:
      return lacksSpares(soldier);
    case OfferKind.thrown:
      return lacksThrown(soldier) && gearOf(arms.outfit).thrown !== null;
    case OfferKind.weapon:
      return arms.weapons.first !== offer.weapon && arms.weapons.second !== offer.weapon;
    case OfferKind.ration:
      return !hasRation(rations, offer.ration) && countOf(rations) < MOST_RATIONS;
    case OfferKind.tuning:
      return tuning < MOST_TUNING;
  }
}

/** How much harder the weapons of someone hit whom the armourer has helped so often. */
export function tunedForce(tuning: number): number {
  return TUNED_FORCE[Math.min(tuning, MOST_TUNING)] ?? 1;
}

/** Whoever is this near to a store can buy there, in metres. */
const REACH_METRES = 2.8;

/** The number of the nearest store that someone can buy at from there, or null. */
export function storeInReach(
  stores: readonly { at: readonly [x: number, z: number] }[],
  [x, , z]: Position,
): number | null {
  const metres = stores.map(({ at }) => Math.hypot(at[0] - x, at[1] - z));
  const least = Math.min(...metres);
  return least < REACH_METRES ? metres.indexOf(least) : null;
}
