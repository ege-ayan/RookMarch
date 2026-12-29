import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { lacksSpares, laidDownFor, type Soldier } from "@rookmarch/shared/combat/soldier";

import { WEAPON_NAMES } from "./weapon-names.ts";

/** What pressing the key does for someone at whose feet a weapon lies. Null when they have no use for it. */
export function swapHint(soldier: Soldier, weapon: HandWeapon | null): string | null {
  if (weapon === null) {
    return null;
  }
  const own = laidDownFor(soldier.arms, weapon);
  if (own === weapon) {
    return lacksSpares(soldier) ? `Take the ammunition for your ${WEAPON_NAMES[own]}` : null;
  }
  return own === null
    ? `Take the ${WEAPON_NAMES[weapon]}`
    : `Swap your ${WEAPON_NAMES[own]} for the ${WEAPON_NAMES[weapon]}`;
}
