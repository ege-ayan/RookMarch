import type { Loadout } from "@rookmarch/shared/combat/loadouts";

import { EQUIPMENT_STORIES, type Story, WEAPON_STORIES } from "../armoury/stories.ts";
import { equipmentTraits, type Trait, weaponTraits } from "../armoury/traits.ts";
import { Part } from "./slots.ts";

/** What there is to know about one part of a loadout. */
export function aboutPart(loadout: Loadout, part: Part): { story: Story; traits: Trait[] } {
  if (part === Part.utility) {
    return { story: EQUIPMENT_STORIES[loadout.utility], traits: equipmentTraits(loadout.utility) };
  }
  return { story: WEAPON_STORIES[loadout[part]], traits: weaponTraits(loadout[part]) };
}
