import { HAND_WEAPONS, type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";

import { tipsOf } from "../solid/muzzle-tips.ts";
import { PTRS_MODEL } from "./anti-tank-rifle-model.ts";
import { KNIFE_MODEL, SPADE_MODEL } from "./blade-model.ts";
import { SCOPED_KAR98K_MODEL, SCOPED_MOSIN_MODEL, SCOPED_SPRINGFIELD_MODEL } from "./bolt-action-model.ts";
import * as issued from "./issued-gun-models.ts";
import { BAZOOKA_MODEL, PANZERSCHRECK_MODEL } from "./launcher-model.ts";
import { BAR_MODEL, DP_27_MODEL, MG42_MODEL } from "./light-machine-gun-model.ts";
import * as others from "./other-gun-models.ts";
import { COLT_MODEL, LUGER_MODEL, TOKAREV_MODEL } from "./pistol-model.ts";
import { GARAND_MODEL, GEWEHR_43_MODEL, SVT_40_MODEL } from "./rifle-model.ts";
import { DRILLING_MODEL, TOZ_B_MODEL, TRENCH_GUN_MODEL } from "./shotgun-model.ts";
import { MP40_MODEL, PPSH_MODEL, THOMPSON_MODEL } from "./submachine-gun-model.ts";
import type { WeaponBox } from "./weapon-part.ts";

/** Everything that hands can hold. All are measured from where the right hand grips them, in these. */
export const WEAPON_VOXEL_METRES = 0.02;

export const WEAPON_MODELS: Readonly<Record<HandWeapon, readonly WeaponBox[]>> = {
  [Weapon.garand]: GARAND_MODEL,
  [Weapon.thompson]: THOMPSON_MODEL,
  [Weapon.bar]: BAR_MODEL,
  [Weapon.bazooka]: BAZOOKA_MODEL,
  [Weapon.springfieldScoped]: SCOPED_SPRINGFIELD_MODEL,
  [Weapon.colt]: COLT_MODEL,
  [Weapon.gewehr43]: GEWEHR_43_MODEL,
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
  [Weapon.dp27]: DP_27_MODEL,
  [Weapon.ptrs]: PTRS_MODEL,
  [Weapon.mosinScoped]: SCOPED_MOSIN_MODEL,
  [Weapon.tozB]: TOZ_B_MODEL,
  [Weapon.tokarev]: TOKAREV_MODEL,
  [Weapon.owen]: issued.OWEN_MODEL,
  [Weapon.piat]: issued.PIAT_MODEL,
  [Weapon.welrod]: issued.WELROD_MODEL,
  [Weapon.mg34]: issued.MG34_MODEL,
  [Weapon.beretta38]: issued.BERETTA_38_MODEL,
  [Weapon.p38]: issued.P38_MODEL,
  [Weapon.volkssturmgewehr]: issued.VOLKSSTURMGEWEHR_MODEL,
  [Weapon.avs36]: issued.AVS_36_MODEL,
  [Weapon.fedorov]: issued.FEDOROV_MODEL,
  [Weapon.pps43]: issued.PPS_43_MODEL,
  [Weapon.maximTokarev]: issued.MAXIM_TOKAREV_MODEL,
  [Weapon.nagant]: issued.NAGANT_MODEL,
  [Weapon.obrez]: issued.OBREZ_MODEL,
  [Weapon.sten]: others.STEN_MODEL,
  [Weapon.greaseGun]: others.GREASE_GUN_MODEL,
  [Weapon.m1Carbine]: others.M1_CARBINE_MODEL,
  [Weapon.webley]: others.WEBLEY_MODEL,
  [Weapon.mauserC96]: others.MAUSER_C96_MODEL,
  [Weapon.sawnOff]: others.SAWN_OFF_MODEL,
  [Weapon.stg44]: others.STG_44_MODEL,
  [Weapon.fg42]: others.FG_42_MODEL,
  [Weapon.bren]: others.BREN_MODEL,
  [Weapon.browning]: others.BROWNING_MODEL,
  [Weapon.auto5]: others.AUTO_5_MODEL,
  [Weapon.panzerfaust]: others.PANZERFAUST_MODEL,
  [Weapon.grenadePistol]: others.GRENADE_PISTOL_MODEL,
  [Weapon.axe]: others.AXE_MODEL,
  [Weapon.sabre]: others.SABRE_MODEL,
  [Weapon.sledgehammer]: others.SLEDGEHAMMER_MODEL,
  [Weapon.flamethrower]: others.FLAMETHROWER_MODEL,
};

const TIPS: ReadonlyMap<HandWeapon, Position> = new Map(
  HAND_WEAPONS.map((weapon) => [weapon, tipsOf(WEAPON_MODELS[weapon])[0] ?? [0, 0, 0]] as const),
);

/** Where a weapon ends, in its voxels. */
export function tipOf(weapon: HandWeapon): Position {
  return TIPS.get(weapon) ?? [0, 0, 0];
}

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
  [Weapon.piat, Carriage.shoulder],
  [Weapon.welrod, Carriage.short],
  [Weapon.p38, Carriage.short],
  [Weapon.nagant, Carriage.short],
  [Weapon.obrez, Carriage.short],
  [Weapon.panzerfaust, Carriage.shoulder],
  [Weapon.webley, Carriage.short],
  [Weapon.mauserC96, Carriage.short],
  [Weapon.grenadePistol, Carriage.short],
  [Weapon.axe, Carriage.blade],
  [Weapon.sabre, Carriage.blade],
  [Weapon.sledgehammer, Carriage.blade],
]);

/** Most weapons are held like a rifle. */
export function carriageOf(weapon: HandWeapon): Carriage {
  return OTHER_CARRIAGES.get(weapon) ?? Carriage.long;
}
