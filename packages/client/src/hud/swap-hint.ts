import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { lacksSpares, laidDownFor, type Soldier } from "@rookmarch/shared/combat/soldier";

import type { HudPrompt } from "./hud-prompt.ts";
import { WEAPON_NAMES } from "./weapon-names.ts";

/** What pressing the key does for someone at whose feet a weapon lies. Null when they have no use for it. */
export function swapHint(soldier: Soldier, weapon: HandWeapon | null): HudPrompt | null {
  if (weapon === null) {
    return null;
  }
  const own = laidDownFor(soldier.arms, weapon);
  if (own === weapon) {
    return lacksSpares(soldier) ? { before: "Take the ammunition for your", name: WEAPON_NAMES[own], after: "" } : null;
  }
  const before = own === null ? "Take the" : `Swap your ${WEAPON_NAMES[own]} for the`;
  return { before, name: WEAPON_NAMES[weapon], after: "" };
}
