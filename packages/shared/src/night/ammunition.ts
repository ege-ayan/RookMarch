import type { Firearm } from "../combat/firearm.ts";
import { hasRation, Ration, type Rations } from "./rations.ts";

/** What everything someone carries for one weapon does if every bullet hits. */
const DAMAGE_CARRIED = 6000;
/** What a single shot does beyond this is wasted on most of the dead. */
const MOST_OF_A_SHOT = 150;
const MAGAZINES = { least: 4, most: 18 } as const;
/** How much more fits into deep pockets. */
const POCKETS_FACTOR = 1.5;

/** How often a weapon can be loaded again at night, when nobody has ammunition without end. */
export function nightSpares({ isBlade, spares, force, magazine, pellets }: Firearm, rations: Rations): number | null {
  const factor = hasRation(rations, Ration.pockets) ? POCKETS_FACTOR : 1;
  if (isBlade || spares !== null || force === null) {
    return spares === null ? null : Math.ceil(spares * factor);
  }
  const magazines = Math.ceil(DAMAGE_CARRIED / (Math.min(MOST_OF_A_SHOT, force.damage * pellets) * magazine));
  return Math.ceil(Math.min(MAGAZINES.most, Math.max(MAGAZINES.least, magazines)) * factor);
}
