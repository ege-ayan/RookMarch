import { type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";

import type { ModelBox } from "../solid/box-model.ts";
import { PTRS_MODEL } from "./anti-tank-rifle-model.ts";
import { KNIFE_MODEL, SPADE_MODEL } from "./blade-model.ts";
import {
  KAR98K_MODEL,
  MOSIN_MODEL,
  SCOPED_KAR98K_MODEL,
  SCOPED_MOSIN_MODEL,
  SCOPED_SPRINGFIELD_MODEL,
  SPRINGFIELD_MODEL,
} from "./bolt-action-model.ts";
import { BAZOOKA_MODEL, PANZERSCHRECK_MODEL } from "./launcher-model.ts";
import { BAR_MODEL, DP_27_MODEL, MG42_MODEL } from "./light-machine-gun-model.ts";
import { COLT_MODEL, LUGER_MODEL, TOKAREV_MODEL } from "./pistol-model.ts";
import { GARAND_MODEL, GEWEHR_43_MODEL, SVT_40_MODEL } from "./rifle-model.ts";
import { DRILLING_MODEL, TOZ_B_MODEL, TRENCH_GUN_MODEL } from "./shotgun-model.ts";
import { MP40_MODEL, PPSH_MODEL, THOMPSON_MODEL } from "./submachine-gun-model.ts";

/** Everything that hands can hold. All are measured from where the right hand grips them, in these. */
export const WEAPON_VOXEL_METRES = 0.02;

export const WEAPON_MODELS: Readonly<Record<HandWeapon, readonly ModelBox[]>> = {
  [Weapon.garand]: GARAND_MODEL,
  [Weapon.springfield]: SPRINGFIELD_MODEL,
  [Weapon.thompson]: THOMPSON_MODEL,
  [Weapon.bar]: BAR_MODEL,
  [Weapon.bazooka]: BAZOOKA_MODEL,
  [Weapon.springfieldScoped]: SCOPED_SPRINGFIELD_MODEL,
  [Weapon.colt]: COLT_MODEL,
  [Weapon.gewehr43]: GEWEHR_43_MODEL,
  [Weapon.kar98k]: KAR98K_MODEL,
  [Weapon.mp40]: MP40_MODEL,
  [Weapon.mg42]: MG42_MODEL,
  [Weapon.panzerschreck]: PANZERSCHRECK_MODEL,
  [Weapon.kar98kScoped]: SCOPED_KAR98K_MODEL,
  [Weapon.luger]: LUGER_MODEL,
  [Weapon.trenchGun]: TRENCH_GUN_MODEL,
  [Weapon.drilling]: DRILLING_MODEL,
  [Weapon.spade]: SPADE_MODEL,
  [Weapon.knife]: KNIFE_MODEL,
  [Weapon.ppsh]: PPSH_MODEL,
  [Weapon.svt40]: SVT_40_MODEL,
  [Weapon.mosin]: MOSIN_MODEL,
  [Weapon.dp27]: DP_27_MODEL,
  [Weapon.ptrs]: PTRS_MODEL,
  [Weapon.mosinScoped]: SCOPED_MOSIN_MODEL,
  [Weapon.tozB]: TOZ_B_MODEL,
  [Weapon.tokarev]: TOKAREV_MODEL,
};

/** How something is carried. It decides where the hands are. */
export const Carriage = { long: 0, shoulder: 1, short: 2, blade: 3 } as const;
export type Carriage = (typeof Carriage)[keyof typeof Carriage];

const OTHER_CARRIAGES = new Map<HandWeapon, Carriage>([
  [Weapon.bazooka, Carriage.shoulder],
  [Weapon.panzerschreck, Carriage.shoulder],
  [Weapon.colt, Carriage.short],
  [Weapon.luger, Carriage.short],
  [Weapon.tokarev, Carriage.short],
  [Weapon.spade, Carriage.blade],
  [Weapon.knife, Carriage.blade],
]);

/** Most weapons are held like a rifle. */
export function carriageOf(weapon: HandWeapon): Carriage {
  return OTHER_CARRIAGES.get(weapon) ?? Carriage.long;
}
