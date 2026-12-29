import { ARSENAL, type HandWeapon, type ThrownWeapon } from "@rookmarch/shared/combat/arsenal";
import { STORES, TRADES, tradeOf } from "@rookmarch/shared/combat/loadouts";
import { UTILITIES } from "@rookmarch/shared/combat/utilities";
import type { Team } from "@rookmarch/shared/team";

import { TRADE_NAMES, WEAPON_NAMES } from "../hud/weapon-names.ts";
import { type Choice, type ChoiceGroup, ungrouped } from "../picker/choices.ts";
import { weaponPicture } from "../pictures/pictures.ts";
import { Part } from "./slots.ts";

/** Everything that a country has for a part of a loadout, by name. */
export function weaponChoices(team: Team, part: Part): ChoiceGroup<string>[] {
  const stores = STORES[team];
  switch (part) {
    case Part.primary:
      // There are many of these, so like stands with like.
      return TRADES.map((trade) => ({
        name: TRADE_NAMES[trade],
        choices: stores.primary.filter((primary) => tradeOf({ primary }) === trade).map(firearm),
      }));
    case Part.secondary:
      return ungrouped(stores.secondary.map(firearm));
    case Part.blade:
      return ungrouped(stores.blade.map((weapon) => choiceOf(weapon, `${ARSENAL[weapon].force?.damage ?? 0} damage`)));
    case Part.utility:
      return ungrouped(
        stores.utility.map((weapon) => {
          const { count, isWork } = UTILITIES[weapon];
          return choiceOf(weapon, isWork ? `${count} repairs` : `${count} carried`);
        }),
      );
  }
}

function firearm(weapon: HandWeapon): Choice<string> {
  const { magazine } = ARSENAL[weapon];
  return choiceOf(weapon, magazine === 1 ? "Single shots" : `${magazine} rounds`);
}

function choiceOf(weapon: HandWeapon | ThrownWeapon, note: string): Choice<string> {
  const name = WEAPON_NAMES[weapon];
  return { value: name, name, note, pictures: [weaponPicture(weapon)] };
}
