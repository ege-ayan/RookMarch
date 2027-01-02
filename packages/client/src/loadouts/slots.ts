import type { HandWeapon, ThrownWeapon } from "@rookmarch/shared/combat/arsenal";
import type { LoadoutSlot } from "@rookmarch/shared/combat/loadout-slots";
import { type Loadout, type LoadoutSet, PRESETS, STORES, Trade } from "@rookmarch/shared/combat/loadouts";
import type { Team } from "@rookmarch/shared/team";

import { TRADE_NAMES, WEAPON_NAMES } from "../hud/weapon-names.ts";

/** The parts of a loadout. */
export const Part = { primary: "primary", secondary: "secondary", blade: "blade", utility: "utility" } as const;
export type Part = (typeof Part)[keyof typeof Part];

export const PARTS: readonly Part[] = Object.values(Part);

export const PART_NAMES: Readonly<Record<Part, string>> = {
  [Part.primary]: "Primary",
  [Part.secondary]: "Secondary",
  [Part.blade]: "Melee",
  [Part.utility]: "Utility",
};

/** The weapon that is this part of a loadout. */
export function partName(loadout: Loadout, part: Part): string {
  return WEAPON_NAMES[loadout[part]];
}

/** What the player keeps, and which of it they take with them. */
export type Slots = { slots: readonly LoadoutSlot[]; chosenSlot: number };

/** What everybody finds in their slots at first. */
export const FIRST_SLOTS: readonly LoadoutSlot[] = [
  Trade.rifleman,
  Trade.assault,
  Trade.gunner,
  Trade.tankHunter,
  Trade.marksman,
].map((trade) => ({ name: TRADE_NAMES[trade], loadouts: PRESETS[trade] }));

export function chosenLoadouts({ slots, chosenSlot }: Slots): LoadoutSet {
  return slots[chosenSlot]?.loadouts ?? PRESETS[Trade.rifleman];
}

/** How a slot is called, which nobody has to do. */
export function slotName({ name }: LoadoutSlot, index: number): string {
  return name.trim().length === 0 ? `Loadout ${index + 1}` : name;
}

/** What the player calls the loadout that they take with them. */
export function chosenName({ slots, chosenSlot }: Slots): string {
  const slot = slots[chosenSlot];
  return slot === undefined ? TRADE_NAMES[Trade.rifleman] : slotName(slot, chosenSlot);
}

/** The slots after a change to the one that is chosen. */
export function withChosen<Kept extends Slots>(kept: Kept, change: Partial<LoadoutSlot>): Kept {
  const slots = kept.slots.map((slot, index) => (index === kept.chosenSlot ? { ...slot, ...change } : slot));
  return { ...kept, slots };
}

/** A loadout with something else in it, by its name. Stays as it is for what the country does not have. */
export function exchanged(team: Team, loadout: Loadout, part: Part, wanted: string): Loadout {
  const stores = STORES[team];
  switch (part) {
    case Part.primary:
      return { ...loadout, primary: named(stores.primary, wanted) ?? loadout.primary };
    case Part.secondary:
      return { ...loadout, secondary: named(stores.secondary, wanted) ?? loadout.secondary };
    case Part.blade:
      return { ...loadout, blade: named(stores.blade, wanted) ?? loadout.blade };
    case Part.utility:
      return { ...loadout, utility: named(stores.utility, wanted) ?? loadout.utility };
  }
}

function named<Kind extends HandWeapon | ThrownWeapon>(all: readonly Kind[], name: string): Kind | undefined {
  return all.find((weapon) => WEAPON_NAMES[weapon] === name);
}
