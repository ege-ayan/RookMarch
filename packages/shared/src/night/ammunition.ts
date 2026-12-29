import type { Firearm } from "../combat/firearm.ts";
import { hasRation, Ration, type Rations } from "./rations.ts";

/** What everything someone carries for one weapon does if every bullet hits. */
const DAMAGE_CARRIED = 6000;
/** What a single shot does beyond this is wasted on most of the dead. */
const MOST_OF_A_SHOT = 150;
const MAGAZINES = { least: 4, most: 18 } as const;
/** How much more fits into deep pockets. */
const POCKETS_FACTOR = 1.5;

/** How many magazines somebody carries at night, when boxes of ammunition are rare and the dead are many. */
export function nightMagazines(firearm: Firearm, rations: Rations): number | null {
  const { isBlade, spares, nightSpares = spares, force, magazine, pellets } = firearm;
  if (isBlade || nightSpares === null) {
    return null;
  }
  const factor = hasRation(rations, Ration.pockets) ? POCKETS_FACTOR : 1;
  if (force === null || force.armour !== undefined) {
    return Math.ceil(nightSpares * factor);
  }
  const magazines = Math.ceil(DAMAGE_CARRIED / (Math.min(MOST_OF_A_SHOT, force.damage * pellets) * magazine));
  return Math.ceil(Math.min(MAGAZINES.most, Math.max(MAGAZINES.least, magazines)) * factor);
}
