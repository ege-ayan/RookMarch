import type { ThrownWeapon } from "@rookmarch/shared/combat/arsenal";
import { EngineKind, EngineStatus } from "@rookmarch/shared/night/engines";
import { Ration } from "@rookmarch/shared/night/rations";
import { Call, MOST_TUNING, type Offer, OfferKind, StoreKind, tunedForce } from "@rookmarch/shared/night/stores";

import { WEAPON_NAMES } from "./weapon-names.ts";

export const STORE_NAMES: Readonly<Record<StoreKind, string>> = {
  [StoreKind.ammunition]: "Ammunition",
  [StoreKind.guns]: "Gun rack",
  [StoreKind.rations]: "Rations",
  [StoreKind.armourer]: "Armourer",
  [StoreKind.quartermaster]: "Quartermaster",
  [StoreKind.blades]: "Smithy",
  [StoreKind.inventor]: "The Inventor",
  [StoreKind.crate]: "Lucky crate",
  [StoreKind.telephone]: "Field telephone",
  [StoreKind.mason]: "Mason",
};

/** What an engine does for whoever starts it. */
export const ENGINE_EFFECTS: Readonly<Record<EngineKind, { deed: string; effect: string }>> = {
  [EngineKind.generator]: { deed: "Start it", effect: "Power for the whole night" },
  [EngineKind.fence]: { deed: "Switch it on", effect: "Holds the dead in lightning for 25 seconds" },
  [EngineKind.saw]: { deed: "Switch it on", effect: "Blades out of the floor for 25 seconds" },
  [EngineKind.burner]: { deed: "Open the valve", effect: "Fire out of the pipes for 20 seconds" },
  [EngineKind.bell]: { deed: "Ring it", effect: "Calls all of the dead here for 14 seconds" },
  [EngineKind.well]: { deed: "Drink", effect: "Heals you at once" },
  [EngineKind.gunner]: { deed: "Wind him up", effect: "Shoots the dead for 45 seconds" },
  [EngineKind.organ]: { deed: "Turn the crank", effect: "Makes all of the dead dance for 9 seconds" },
  [EngineKind.cannon]: { deed: "Fire", effect: "A load of nails down the street" },
  [EngineKind.cart]: { deed: "Ride", effect: "Takes you to the other end" },
};

export const RATION_NAMES: Readonly<Record<Ration, string>> = {
  [Ration.iron]: "Iron rations",
  [Ration.coffee]: "Strong coffee",
  [Ration.socks]: "Dry socks",
  [Ration.flask]: "Medic's flask",
  [Ration.pockets]: "Deep pockets",
  [Ration.salts]: "Smelling salts",
  [Ration.charm]: "Lucky charm",
  [Ration.carrots]: "Carrots",
  [Ration.horseshoe]: "Horseshoe",
};

const RATION_EFFECTS: Readonly<Record<Ration, string>> = {
  [Ration.iron]: "150 health",
  [Ration.coffee]: "Reload and draw faster",
  [Ration.socks]: "Sprint faster, blows do not slow you",
  [Ration.flask]: "Help up in 2 seconds, heal sooner",
  [Ration.pockets]: "Half as much ammunition again",
  [Ration.salts]: "Get up by yourself, once",
  [Ration.charm]: "Survive a deadly blow once a wave",
  [Ration.carrots]: "See at night, hit sore places harder",
  [Ration.horseshoe]: "Kills with a blade heal you",
};

/** What an armourer has done, by how often. */
export const TUNING_NAMES: readonly string[] = [
  "",
  ...["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"].map((number) => `Tuned ${number}`),
];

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

/** What someone reads about an offer. `tuning` is how often the armourer has worked for them. */
export function describedOffer(
  offer: Offer,
  thrown: ThrownWeapon | null,
  tuning: number,
): { name: string; effect: string | null } {
  switch (offer.kind) {
    case OfferKind.spares:
      return { name: "Fill up", effect: "Magazines for all your weapons" };
    case OfferKind.thrown:
      return { name: thrown === null ? "Grenades" : WEAPON_NAMES[thrown], effect: "As many as you can carry" };
    case OfferKind.weapon:
      return { name: WEAPON_NAMES[offer.weapon], effect: null };
    case OfferKind.ration:
      return { name: RATION_NAMES[offer.ration], effect: RATION_EFFECTS[offer.ration] };
    case OfferKind.tuning: {
      const next = Math.min(tuning + 1, MOST_TUNING);
      return { name: TUNING_NAMES[next] ?? "", effect: `${tunedForce(next)} times the damage` };
    }
    case OfferKind.throwable:
      return { name: WEAPON_NAMES[offer.weapon], effect: "To throw instead of what you have" };
    case OfferKind.lot:
      return { name: "Open it", effect: "Any weapon at all, even one that nobody sells" };
    case OfferKind.call:
      return CALL_NAMES[offer.call];
    case OfferKind.repair:
      return { name: "Repair", effect: "Every wall stands again" };
    case OfferKind.sandbags:
      return { name: "Sandbags", effect: "Two more walls to put up" };
  }
}
