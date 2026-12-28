import { HAND_WEAPONS, type HandWeapon, type ThrownWeapon, Weapon } from "../combat/arsenal.ts";
import { lacksSpares, lacksThrown, type Soldier } from "../combat/soldier.ts";
import { countOf, hasRation, MOST_RATIONS, Ration } from "./rations.ts";

/** Where points can be spent. */
export const StoreKind = {
  ammunition: 0,
  guns: 1,
  /** What makes someone stronger until they die. */
  rations: 2,
  /** Makes all weapons of someone stronger for the rest of the night. */
  armourer: 3,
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
  ration: 3,
  tuning: 4,
  throwable: 5,
  lot: 6,
  call: 7,
  repair: 8,
  sandbags: 9,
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
  | { kind: typeof OfferKind.ration; ration: Ration }
  | { kind: typeof OfferKind.tuning }
  /** Any weapon at all. */
  | { kind: typeof OfferKind.lot }
  | { kind: typeof OfferKind.call; call: Call }
  /** Every wall stands again as it was built. */
  | { kind: typeof OfferKind.repair }
  /** Two more walls of sandbags. */
  | { kind: typeof OfferKind.sandbags };

/** Who wants to buy something. */
export type Customer = {
  soldier: Soldier;
  /** How often the armourer has worked for them. */
  tuning: number;
  /** How often they have bought smelling salts, which get dearer. */
  saltsBought: number;
};

const PRICES = { spares: 300, thrown: 200, saltsRise: 500, lot: 950, repair: 600, sandbags: 250 } as const;

const RATION_PRICES: Readonly<Record<Ration, number>> = {
  [Ration.iron]: 2000,
  [Ration.coffee]: 1500,
  [Ration.socks]: 1500,
  [Ration.flask]: 1500,
  [Ration.pockets]: 1500,
  [Ration.salts]: 1500,
  [Ration.charm]: 3000,
  [Ration.carrots]: 2500,
  [Ration.horseshoe]: 2000,
};

const CALL_PRICES: Readonly<Record<Call, number>> = {
  [Call.barrage]: 1500,
  [Call.blockbuster]: 3500,
  [Call.supplies]: 2500,
};

/** What each visit to the armourer costs, and how much harder all weapons hit after so many: about one for each hour. */
const TUNING_PRICES = [1500, 3000, 5000, 7000, 9000, 11_000, 13_000, 15_000, 18_000] as const;
const TUNED_FORCE = [1, 1.5, 2.25, 3, 3.8, 4.8, 6, 7.4, 9, 11] as const;
export const MOST_TUNING = TUNING_PRICES.length;

type Priced = readonly (readonly [weapon: HandWeapon, price: number])[];

const COMMON_GUNS: Priced = [
  [Weapon.webley, 400],
  [Weapon.m1Carbine, 450],
  [Weapon.garand, 500],
  [Weapon.sten, 500],
  [Weapon.trenchGun, 600],
  [Weapon.sawnOff, 650],
  [Weapon.mp40, 700],
  [Weapon.mauserC96, 700],
  [Weapon.ppsh, 900],
];

const FINE_GUNS: Priced = [
  [Weapon.kar98kScoped, 1200],
  [Weapon.stg44, 1500],
  [Weapon.mg42, 1500],
  [Weapon.bren, 1600],
  [Weapon.auto5, 1700],
  [Weapon.fg42, 1800],
  [Weapon.grenadePistol, 1800],
  [Weapon.panzerfaust, 2000],
  [Weapon.browning, 2800],
];

const BLADES: Priced = [
  [Weapon.pitchfork, 700],
  [Weapon.axe, 900],
  [Weapon.sabre, 1200],
  [Weapon.sledgehammer, 1600],
  [Weapon.scythe, 6500],
];

const INVENTIONS: Priced = [
  [Weapon.nailer, 4500],
  [Weapon.icebox, 5500],
  [Weapon.flamethrower, 6000],
  [Weapon.turnipGun, 7000],
  [Weapon.sawmill, 7500],
  [Weapon.arcLamp, 8000],
  [Weapon.moonbeam, 9000],
  [Weapon.thunderBell, 10_000],
  [Weapon.pocket88, 11_000],
];

/** What nobody would open a crate for. */
const NOT_IN_CRATES: readonly HandWeapon[] = [
  Weapon.colt,
  Weapon.luger,
  Weapon.tokarev,
  Weapon.knife,
  Weapon.spade,
  Weapon.webley,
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
  ],
  [StoreKind.guns]: forSale(COMMON_GUNS),
  [StoreKind.rations]: Object.values(Ration).map((ration) => ({ kind: OfferKind.ration, ration })),
  [StoreKind.armourer]: [{ kind: OfferKind.tuning }],
  [StoreKind.quartermaster]: forSale(FINE_GUNS),
  [StoreKind.blades]: forSale(BLADES),
  [StoreKind.inventor]: forSale(INVENTIONS),
  [StoreKind.crate]: [{ kind: OfferKind.lot }],
  [StoreKind.telephone]: Object.values(Call).map((call) => ({ kind: OfferKind.call, call })),
  [StoreKind.mason]: [{ kind: OfferKind.repair }, { kind: OfferKind.sandbags }],
};

export function priceOf(offer: Offer, { tuning, saltsBought }: Pick<Customer, "tuning" | "saltsBought">): number {
  switch (offer.kind) {
    case OfferKind.spares:
      return PRICES.spares;
    case OfferKind.thrown:
      return PRICES.thrown;
    case OfferKind.weapon:
    case OfferKind.throwable:
      return offer.price;
    case OfferKind.ration:
      return RATION_PRICES[offer.ration] + (offer.ration === Ration.salts ? saltsBought * PRICES.saltsRise : 0);
    case OfferKind.tuning:
      return TUNING_PRICES[Math.min(tuning, MOST_TUNING - 1)] ?? 0;
    case OfferKind.lot:
      return PRICES.lot;
    case OfferKind.call:
      return CALL_PRICES[offer.call];
    case OfferKind.repair:
      return PRICES.repair;
    case OfferKind.sandbags:
      return PRICES.sandbags;
  }
}

/** Whether somebody would get anything for their points. */
export function isUseful(offer: Offer, { soldier, tuning }: Customer): boolean {
  const { arms, rations } = soldier;
  switch (offer.kind) {
    case OfferKind.spares:
      return lacksSpares(soldier);
    case OfferKind.thrown:
      return lacksThrown(soldier);
    case OfferKind.throwable:
      return arms.thrown !== offer.weapon;
    case OfferKind.weapon:
      return arms.weapons.first !== offer.weapon && arms.weapons.second !== offer.weapon;
    case OfferKind.ration:
      return !hasRation(rations, offer.ration) && countOf(rations) < MOST_RATIONS;
    case OfferKind.tuning:
      return tuning < MOST_TUNING;
    case OfferKind.lot:
    case OfferKind.call:
    case OfferKind.repair:
    case OfferKind.sandbags:
      return true;
  }
}

/** How much harder the weapons of someone hit whom the armourer has helped so often. */
export function tunedForce(tuning: number): number {
  return TUNED_FORCE[Math.min(tuning, MOST_TUNING)] ?? 1;
}
