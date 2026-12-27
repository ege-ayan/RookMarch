import type { Gear } from "@rookmarch/shared/combat/kits";
import { Ration } from "@rookmarch/shared/night/rations";
import { type Offer, OfferKind, StoreKind } from "@rookmarch/shared/night/stores";

import { WEAPON_NAMES } from "./weapon-names.ts";

export const STORE_NAMES: Readonly<Record<StoreKind, string>> = {
  [StoreKind.ammunition]: "Ammunition",
  [StoreKind.guns]: "Gun rack",
  [StoreKind.rations]: "Rations",
  [StoreKind.armourer]: "Armourer",
};

export const RATION_NAMES: Readonly<Record<Ration, string>> = {
  [Ration.iron]: "Iron rations",
  [Ration.coffee]: "Strong coffee",
  [Ration.socks]: "Dry socks",
  [Ration.flask]: "Medic's flask",
  [Ration.pockets]: "Deep pockets",
  [Ration.salts]: "Smelling salts",
  [Ration.charm]: "Lucky charm",
};

const RATION_EFFECTS: Readonly<Record<Ration, string>> = {
  [Ration.iron]: "150 health",
  [Ration.coffee]: "Reload and draw faster",
  [Ration.socks]: "Sprint faster, blows do not slow you",
  [Ration.flask]: "Help up in 2 seconds, heal sooner",
  [Ration.pockets]: "Half as much ammunition again",
  [Ration.salts]: "Get up by yourself, once",
  [Ration.charm]: "Survive a deadly blow once a wave",
};

/** What an armourer has done, by how often. */
export const TUNING_NAMES = ["", "Tuned I", "Tuned II", "Tuned III"] as const;
const TUNING_EFFECTS = ["1.5 times the damage", "2.25 times the damage", "3 times the damage"] as const;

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

/** What someone reads about an offer. `tuning` is how often the armourer has worked for them. */
export function describedOffer(
  offer: Offer,
  thrown: Gear["thrown"],
  tuning: number,
): { name: string; effect: string | null } {
  switch (offer.kind) {
    case OfferKind.spares:
      return { name: "Fill up", effect: "Magazines for all your weapons" };
    case OfferKind.thrown:
      return { name: thrown === null ? "Grenades" : WEAPON_NAMES[thrown.weapon], effect: "As many as you can carry" };
    case OfferKind.weapon:
      return { name: WEAPON_NAMES[offer.weapon], effect: null };
    case OfferKind.ration:
      return { name: RATION_NAMES[offer.ration], effect: RATION_EFFECTS[offer.ration] };
    case OfferKind.tuning: {
      const next = Math.min(tuning, TUNING_EFFECTS.length - 1);
      return { name: TUNING_NAMES[next + 1] ?? "", effect: TUNING_EFFECTS[next] ?? "" };
    }
  }
}
