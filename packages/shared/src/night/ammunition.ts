import type { Firearm } from "../combat/firearm.ts";
import { Drink, type Drinks, hasDrink } from "./drinks.ts";

/** What everything someone carries for one weapon does if every bullet hits. */
const DAMAGE_CARRIED = 6000;
/** What a single shot does beyond this is wasted on most of the dead. */
const MOST_OF_A_SHOT = 150;
const MAGAZINES = { least: 4, most: 18 } as const;
/** How much more a mule carries. */
const MULE_FACTOR = 1.5;

/** How many magazines somebody carries at night, when boxes of ammunition are rare and the dead are many. */
export function nightMagazines(firearm: Firearm, drinks: Drinks): number | null {
  const { isBlade, spares, nightSpares = spares, force, magazine, pellets } = firearm;
  if (isBlade || nightSpares === null) {
    return null;
  }
  const factor = hasDrink(drinks, Drink.moscowMule) ? MULE_FACTOR : 1;
  if (force === null || force.armour !== undefined) {
    return Math.ceil(nightSpares * factor);
  }
  const magazines = Math.ceil(DAMAGE_CARRIED / (Math.min(MOST_OF_A_SHOT, force.damage * pellets) * magazine));
  return Math.ceil(Math.min(MAGAZINES.most, Math.max(MAGAZINES.least, magazines)) * factor);
}
