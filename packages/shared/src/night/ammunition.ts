import type { Firearm } from "../combat/firearm.ts";

/** What everything someone carries for one weapon does if every bullet hits. */
const DAMAGE_CARRIED = 6000;
const MAGAZINES = { least: 4, most: 18 } as const;

/** How often a weapon can be loaded again at night, when nobody has ammunition without end. */
export function nightSpares({ isBlade, spares, force, magazine, pellets }: Firearm): number | null {
  if (isBlade || spares !== null || force === null) {
    return spares;
  }
  const magazines = Math.ceil(DAMAGE_CARRIED / (force.damage * pellets * magazine));
  return Math.min(MAGAZINES.most, Math.max(MAGAZINES.least, magazines));
}
