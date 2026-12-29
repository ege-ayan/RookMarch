import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";

import { WEAPON_MODELS, WEAPON_VOXEL_METRES } from "../weapons/weapon-models.ts";
import { gunInsides } from "./gun-insides.ts";
import { LAUNCHER_INSIDES } from "./launcher-insides.ts";
import type { Opened } from "./opened.ts";
import { GUN_PLANS } from "./weapon-plans.ts";

/** Null for a blade, and for what somebody has built in a shed: nobody knows what goes on in there. */
export function openedWeapon(weapon: HandWeapon): (() => Opened) | null {
  const model = WEAPON_MODELS[weapon];
  const plan = GUN_PLANS.get(weapon);
  const insides = plan === undefined ? LAUNCHER_INSIDES.get(weapon) : () => gunInsides(plan, model);
  return insides === undefined
    ? null
    : () => ({ voxelMetres: WEAPON_VOXEL_METRES, shells: [{ solids: model }], insides: insides() });
}
