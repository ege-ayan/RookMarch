import { HAND_WEAPONS, type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";

import { tipsOf } from "../solid/muzzle-tips.ts";
import { PTRS_MODEL } from "./anti-tank-rifle-model.ts";
import { KNIFE_MODEL, SPADE_MODEL } from "./blade-model.ts";
import { SCOPED_KAR98K_MODEL, SCOPED_MOSIN_MODEL, SCOPED_SPRINGFIELD_MODEL } from "./bolt-action-model.ts";
import * as issued from "./issued-gun-models.ts";
import { BAZOOKA_MODEL, PANZERSCHRECK_MODEL } from "./launcher-model.ts";
import { BAR_MODEL, DP_27_MODEL, MG42_MODEL } from "./light-machine-gun-model.ts";
import * as night from "./night-gun-models.ts";
import { COLT_MODEL, LUGER_MODEL, TOKAREV_MODEL } from "./pistol-model.ts";
import { GARAND_MODEL, GEWEHR_43_MODEL, SVT_40_MODEL } from "./rifle-model.ts";
import { DRILLING_MODEL, TOZ_B_MODEL, TRENCH_GUN_MODEL } from "./shotgun-model.ts";
import { MP40_MODEL, PPSH_MODEL, THOMPSON_MODEL } from "./submachine-gun-model.ts";
import type { WeaponBox } from "./weapon-part.ts";
import * as wonders from "./wonder-models.ts";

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
  [Weapon.sten]: night.STEN_MODEL,
  [Weapon.greaseGun]: night.GREASE_GUN_MODEL,
  [Weapon.m1Carbine]: night.M1_CARBINE_MODEL,
  [Weapon.webley]: night.WEBLEY_MODEL,
  [Weapon.mauserC96]: night.MAUSER_C96_MODEL,
  [Weapon.sawnOff]: night.SAWN_OFF_MODEL,
  [Weapon.stg44]: night.STG_44_MODEL,
  [Weapon.fg42]: night.FG_42_MODEL,
  [Weapon.bren]: night.BREN_MODEL,
  [Weapon.browning]: night.BROWNING_MODEL,
  [Weapon.auto5]: night.AUTO_5_MODEL,
  [Weapon.panzerfaust]: night.PANZERFAUST_MODEL,
  [Weapon.grenadePistol]: night.GRENADE_PISTOL_MODEL,
  [Weapon.axe]: night.AXE_MODEL,
  [Weapon.sabre]: night.SABRE_MODEL,
  [Weapon.sledgehammer]: night.SLEDGEHAMMER_MODEL,
  [Weapon.pitchfork]: night.PITCHFORK_MODEL,
  [Weapon.flamethrower]: wonders.FLAMETHROWER_MODEL,
  [Weapon.arcLamp]: wonders.ARC_LAMP_MODEL,
  [Weapon.icebox]: wonders.ICEBOX_MODEL,
  [Weapon.thunderBell]: wonders.THUNDER_BELL_MODEL,
  [Weapon.nailer]: wonders.NAILER_MODEL,
  [Weapon.turnipGun]: wonders.TURNIP_GUN_MODEL,
  [Weapon.sawmill]: wonders.SAWMILL_MODEL,
  [Weapon.pocket88]: wonders.POCKET_88_MODEL,
  [Weapon.scythe]: wonders.SCYTHE_MODEL,
  [Weapon.moonbeam]: wonders.MOONBEAM_MODEL,
  [Weapon.pocketOrgan]: wonders.POCKET_ORGAN_MODEL,
  [Weapon.beehive]: wonders.BEEHIVE_MODEL,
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
  [Weapon.pocket88, Carriage.shoulder],
  [Weapon.pocketOrgan, Carriage.shoulder],
  [Weapon.webley, Carriage.short],
  [Weapon.mauserC96, Carriage.short],
  [Weapon.grenadePistol, Carriage.short],
  [Weapon.axe, Carriage.blade],
  [Weapon.sabre, Carriage.blade],
  [Weapon.sledgehammer, Carriage.blade],
  [Weapon.pitchfork, Carriage.blade],
  [Weapon.scythe, Carriage.blade],
]);

/** Most weapons are held like a rifle. */
export function carriageOf(weapon: HandWeapon): Carriage {
  return OTHER_CARRIAGES.get(weapon) ?? Carriage.long;
}
