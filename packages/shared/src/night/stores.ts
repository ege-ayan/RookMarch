import { HAND_WEAPONS, type HandWeapon, type ThrownWeapon, Weapon } from "../combat/arsenal.ts";
import { lacksSpares, lacksThrown, type Soldier } from "../combat/soldier.ts";
import { countDrinks, Drink, hasDrink, MOST_DRINKS } from "./drinks.ts";
import { MOST_POLISH, polishPrice } from "./polish.ts";

/** Where points can be spent. */
export const StoreKind = {
  ammunition: 0,
  guns: 1,
  /** Where a cocktail makes someone stronger until they die. */
  bar: 2,
  /** Makes the weapon in somebody's hands stronger, and gives it a new name. */
  polisher: 3,
  /** Guns for whoever has saved up. */
  quartermaster: 4,
  /** What cuts, stabs and breaks bones. */
  blades: 5,
  /** Has built things that nobody asked for. */
  inventor: 6,
  /** Nobody knows what is in there. */
  crate: 7,
  /** Somebody at the other end has shells left. */
  telephone: 8,
  /** Puts walls up again. */
  mason: 9,
} as const;
export type StoreKind = (typeof StoreKind)[keyof typeof StoreKind];
export const STORE_KINDS: readonly StoreKind[] = Object.values(StoreKind);

export const OfferKind = {
  spares: 0,
  thrown: 1,
  weapon: 2,
  drink: 3,
  polish: 4,
  throwable: 5,
  lot: 6,
  call: 7,
  repair: 8,
} as const;
export type OfferKind = (typeof OfferKind)[keyof typeof OfferKind];

/** What somebody can ask for by telephone. */
export const Call = {
  /** Shells of a mortar, one after the other, where most of the dead are. */
  barrage: 0,
  /** One large bomb. */
  blockbuster: 1,
  /** Ammunition for everybody. */
  supplies: 2,
} as const;
export type Call = (typeof Call)[keyof typeof Call];

export type Offer =
  /** All the ammunition that somebody can carry. */
  | { kind: typeof OfferKind.spares }
  /** As many as they can carry of what they throw. */
  | { kind: typeof OfferKind.thrown }
  /** Takes the place of the weapon in their hands, if both are full. */
  | { kind: typeof OfferKind.weapon; weapon: HandWeapon; price: number }
  /** Takes the place of what they throw. */
  | { kind: typeof OfferKind.throwable; weapon: ThrownWeapon; price: number }
  | { kind: typeof OfferKind.drink; drink: Drink }
  | { kind: typeof OfferKind.polish }
  /** Any weapon at all. */
  | { kind: typeof OfferKind.lot }
  | { kind: typeof OfferKind.call; call: Call }
  /** Every wall stands again as it was built. */
  | { kind: typeof OfferKind.repair };

/** Who wants to buy something. */
export type Customer = {
  soldier: Soldier;
  /** How often the weapon in their hands has been polished. */
  polish: number;
};

const PRICES = { spares: 300, thrown: 200, lot: 950, repair: 600 } as const;

const DRINK_PRICES: Readonly<Record<Drink, number>> = {
  [Drink.stoneFence]: 2000,
  [Drink.irishCoffee]: 1500,
  [Drink.moscowMule]: 1500,
  [Drink.corpseReviver]: 1500,
  [Drink.lastWord]: 2000,
  [Drink.bloodyMary]: 2500,
  [Drink.whiteLady]: 2500,
  [Drink.blackVelvet]: 2000,
  [Drink.blueBlazer]: 2000,
};

const CALL_PRICES: Readonly<Record<Call, number>> = {
  [Call.barrage]: 1500,
  [Call.blockbuster]: 3500,
  [Call.supplies]: 2500,
};

type Priced = readonly (readonly [weapon: HandWeapon, price: number])[];

const COMMON_GUNS: Priced = [
  [Weapon.webley, 400],
  [Weapon.m1Carbine, 500],
  [Weapon.garand, 600],
  [Weapon.sten, 600],
  [Weapon.sawnOff, 750],
  [Weapon.trenchGun, 900],
  [Weapon.mp40, 900],
  [Weapon.ppsh, 1200],
];

const FINE_GUNS: Priced = [
  [Weapon.mauserC96, 1000],
  [Weapon.kar98kScoped, 1400],
  [Weapon.stg44, 1700],
  [Weapon.auto5, 1900],
  [Weapon.fg42, 2000],
  [Weapon.mg42, 2200],
  [Weapon.grenadePistol, 2200],
  [Weapon.browning, 3000],
];

const BLADES: Priced = [
  [Weapon.pitchfork, 600],
  [Weapon.axe, 800],
  [Weapon.sabre, 1100],
  [Weapon.sledgehammer, 1500],
  [Weapon.scythe, 5000],
];

const INVENTIONS: Priced = [
  [Weapon.champagne, 3500],
  [Weapon.icebox, 4000],
  [Weapon.flamethrower, 4500],
  [Weapon.typewriter, 5500],
  [Weapon.sawmill, 6000],
  [Weapon.arcLamp, 6500],
  [Weapon.thunderBell, 7500],
  [Weapon.pocket88, 8500],
];

/** What nobody would open a crate for. */
const NOT_IN_CRATES: readonly HandWeapon[] = [
  Weapon.colt,
  Weapon.luger,
  Weapon.tokarev,
  Weapon.p38,
  Weapon.nagant,
  Weapon.welrod,
  Weapon.webley,
  Weapon.knife,
  Weapon.spade,
];

/** What may be in a crate, some of it nowhere else. */
export const IN_CRATES: readonly HandWeapon[] = HAND_WEAPONS.filter((weapon) => !NOT_IN_CRATES.includes(weapon));

function forSale(weapons: Priced): Offer[] {
  return weapons.map(([weapon, price]) => ({ kind: OfferKind.weapon, weapon, price }));
}

/** What each store has. At most nine things, one for each number key. */
export const OFFERS: Readonly<Record<StoreKind, readonly Offer[]>> = {
  [StoreKind.ammunition]: [
    { kind: OfferKind.spares },
    { kind: OfferKind.thrown },
    { kind: OfferKind.throwable, weapon: Weapon.grenade, price: 300 },
    { kind: OfferKind.throwable, weapon: Weapon.molotov, price: 500 },
    { kind: OfferKind.throwable, weapon: Weapon.alarmClock, price: 1200 },
    { kind: OfferKind.throwable, weapon: Weapon.snowGlobe, price: 2500 },
  ],
  [StoreKind.guns]: forSale(COMMON_GUNS),
  [StoreKind.bar]: Object.values(Drink).map((drink) => ({ kind: OfferKind.drink, drink })),
  [StoreKind.polisher]: [{ kind: OfferKind.polish }],
  [StoreKind.quartermaster]: forSale(FINE_GUNS),
  [StoreKind.blades]: forSale(BLADES),
  [StoreKind.inventor]: forSale(INVENTIONS),
  [StoreKind.crate]: [{ kind: OfferKind.lot }],
  [StoreKind.telephone]: Object.values(Call).map((call) => ({ kind: OfferKind.call, call })),
  [StoreKind.mason]: [{ kind: OfferKind.repair }, { kind: OfferKind.throwable, weapon: Weapon.sandbags, price: 250 }],
};

export function priceOf(offer: Offer, { polish }: Pick<Customer, "polish">): number {
  switch (offer.kind) {
    case OfferKind.spares:
      return PRICES.spares;
    case OfferKind.thrown:
      return PRICES.thrown;
    case OfferKind.weapon:
    case OfferKind.throwable:
      return offer.price;
    case OfferKind.drink:
      return DRINK_PRICES[offer.drink];
    case OfferKind.polish:
      return polishPrice(polish);
    case OfferKind.lot:
      return PRICES.lot;
    case OfferKind.call:
      return CALL_PRICES[offer.call];
    case OfferKind.repair:
      return PRICES.repair;
  }
}

/** Whether somebody would get anything for their points. */
export function isUseful(offer: Offer, { soldier, polish }: Customer): boolean {
  const { arms, drinks } = soldier;
  switch (offer.kind) {
    case OfferKind.spares:
      return lacksSpares(soldier);
    case OfferKind.thrown:
      return lacksThrown(soldier);
    case OfferKind.throwable:
      return arms.thrown !== offer.weapon;
    case OfferKind.weapon:
      return !Object.values(arms.weapons).includes(offer.weapon);
    case OfferKind.drink:
      return !hasDrink(drinks, offer.drink) && countDrinks(drinks) < MOST_DRINKS;
    case OfferKind.polish:
      return polish < MOST_POLISH;
    case OfferKind.lot:
    case OfferKind.call:
    case OfferKind.repair:
      return true;
  }
}
