import type { HandWeapon, ThrownWeapon } from "@rookmarch/shared/combat/arsenal";
import { Drink } from "@rookmarch/shared/night/drinks";
import { EngineKind, EngineStatus } from "@rookmarch/shared/night/engines";
import { MOST_POLISH, polishedForce, TEMPERED_FROM, Temper, temperOf } from "@rookmarch/shared/night/polish";
import { Call, type Offer, OfferKind, StoreKind } from "@rookmarch/shared/night/stores";

import { polishedName } from "./polished-names.ts";
import { WEAPON_NAMES } from "./weapon-names.ts";

export const STORE_NAMES: Readonly<Record<StoreKind, string>> = {
  [StoreKind.ammunition]: "Ammunition",
  [StoreKind.guns]: "Cloakroom",
  [StoreKind.bar]: "Bar",
  [StoreKind.polisher]: "Shoe polisher",
  [StoreKind.quartermaster]: "Left luggage",
  [StoreKind.blades]: "Kitchen knives",
  [StoreKind.inventor]: "The Inventor",
  [StoreKind.crate]: "Lost property",
  [StoreKind.telephone]: "Telephone",
  [StoreKind.mason]: "Caretaker",
};

/** What an engine does for whoever starts it. */
export const ENGINE_EFFECTS: Readonly<Record<EngineKind, { deed: string; effect: string }>> = {
  [EngineKind.generator]: { deed: "Start it", effect: "Power for the whole night" },
  [EngineKind.fence]: { deed: "Switch it on", effect: "Holds the dead in lightning for 25 seconds" },
  [EngineKind.burner]: { deed: "Open the valve", effect: "Fire out of the pipes for 20 seconds" },
  [EngineKind.bell]: { deed: "Ring it", effect: "Calls all of the dead here for 14 seconds" },
  [EngineKind.well]: { deed: "Drink", effect: "Heals you at once" },
  [EngineKind.gunner]: { deed: "Wind him up", effect: "Shoots the dead for 45 seconds" },
  [EngineKind.organ]: { deed: "Turn the crank", effect: "Makes all of the dead dance for 9 seconds" },
  [EngineKind.chandelier]: { deed: "Let it down", effect: "All of it, on whoever stands below" },
  [EngineKind.lift]: { deed: "Get in", effect: "Takes you to another floor" },
};

export const DRINK_NAMES: Readonly<Record<Drink, string>> = {
  [Drink.stoneFence]: "Stone Fence",
  [Drink.irishCoffee]: "Irish Coffee",
  [Drink.moscowMule]: "Moscow Mule",
  [Drink.corpseReviver]: "Corpse Reviver",
  [Drink.lastWord]: "Last Word",
  [Drink.bloodyMary]: "Bloody Mary",
  [Drink.whiteLady]: "White Lady",
  [Drink.blackVelvet]: "Black Velvet",
  [Drink.blueBlazer]: "Blue Blazer",
};

export const DRINK_EFFECTS: Readonly<Record<Drink, string>> = {
  [Drink.stoneFence]: "175 health",
  [Drink.irishCoffee]: "Reload and draw faster",
  [Drink.moscowMule]: "Sprint faster, carry half as much again",
  [Drink.corpseReviver]: "Get up alone, once. Help others up in half the time",
  [Drink.lastWord]: "Go down with a bang, and shoot harder from the floor",
  [Drink.bloodyMary]: "Every kill heals you",
  [Drink.whiteLady]: "See in the dark, hit heads harder",
  [Drink.blackVelvet]: "Hit harder while your torch is off",
  [Drink.blueBlazer]: "Reload an empty weapon to set fire around you",
};

/** What the second visit to the polisher puts into a weapon. */
const TEMPER_EFFECTS: Readonly<Record<Temper, string>> = {
  [Temper.fire]: "sets fire to them",
  [Temper.frost]: "slows them down",
  [Temper.lightning]: "leaps from one to the next",
};

const CALL_NAMES: Readonly<Record<Call, { name: string; effect: string }>> = {
  [Call.barrage]: { name: "Barrage", effect: "Mortar shells where most of the dead are" },
  [Call.blockbuster]: { name: "Blockbuster", effect: "One very large bomb" },
  [Call.supplies]: { name: "Supplies", effect: "Ammunition for everybody" },
};

/** What stands over an engine, and on the panel of whoever turns to it. `seconds` is how long it takes until that changes. */
export function engineSign(name: string, status: EngineStatus, seconds: number): string {
  switch (status) {
    case EngineStatus.dead:
      return `${name}: no power`;
    case EngineStatus.ready:
      return name;
    case EngineStatus.works:
      return seconds > 0 ? `${name}: ${seconds}` : `${name} is running`;
    case EngineStatus.rests:
      return `${name}: ready in ${seconds}`;
  }
}

/** What stands over a closed door, and on the panel of whoever turns to it. */
export function doorSign(name: string, missing: number): string {
  return `${name}: ${missing}`;
}

/** What someone reads who can pay so much of what is missing for a door. */
export function describedShare(price: number, missing: number): { name: string; effect: string } {
  return price === missing
    ? { name: "Open it", effect: "Pay all that is missing" }
    : { name: "Put something in", effect: "It opens once everybody has paid enough" };
}

/** What somebody has in their hands and on their belt. */
export type Belongings = { held: HandWeapon; polish: number; thrown: ThrownWeapon | null };

/** What someone reads about an offer. */
export function describedOffer(
  offer: Offer,
  { held, polish, thrown }: Belongings,
): { name: string; effect: string | null } {
  switch (offer.kind) {
    case OfferKind.spares:
      return { name: "Fill up", effect: "Magazines for all your weapons" };
    case OfferKind.thrown:
      return { name: thrown === null ? "Grenades" : WEAPON_NAMES[thrown], effect: "As many as you can carry" };
    case OfferKind.weapon:
      return { name: WEAPON_NAMES[offer.weapon], effect: null };
    case OfferKind.drink:
      return { name: DRINK_NAMES[offer.drink], effect: DRINK_EFFECTS[offer.drink] };
    case OfferKind.polish: {
      const next = Math.min(polish + 1, MOST_POLISH);
      const temper = next < TEMPERED_FROM ? "" : `, ${TEMPER_EFFECTS[temperOf(held)]}`;
      return { name: polishedName(held, next), effect: `${polishedForce(next)} times the damage${temper}` };
    }
    case OfferKind.throwable:
      return { name: WEAPON_NAMES[offer.weapon], effect: "To throw instead of what you have" };
    case OfferKind.lot:
      return { name: "Open it", effect: "Any weapon at all, even one that nobody sells" };
    case OfferKind.call:
      return CALL_NAMES[offer.call];
    case OfferKind.repair:
      return { name: "Repair", effect: "Every wall stands again" };
  }
}
