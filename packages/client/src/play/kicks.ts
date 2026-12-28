import { Weapon } from "@rookmarch/shared/combat/arsenal";

/** Radians that a shot throws the view up, from an unsteady weapon and from a steady one, and at most aside. */
export type Kick = { loose: number; steady: number; aside: number };

const NONE: Kick = { loose: 0, steady: 0, aside: 0 };
const RIFLE: Kick = { loose: 0.026, steady: 0.019, aside: 0.006 };
const HEAVY_RIFLE: Kick = { loose: 0.036, steady: 0.028, aside: 0.007 };
const SHOTGUN: Kick = { loose: 0.044, steady: 0.036, aside: 0.01 };
const PISTOL: Kick = { loose: 0.016, steady: 0.012, aside: 0.005 };
const LAUNCHER: Kick = { loose: 0.02, steady: 0.015, aside: 0.008 };

export const KICKS: Readonly<Record<Weapon, Kick>> = {
  [Weapon.garand]: RIFLE,
  [Weapon.gewehr43]: RIFLE,
  [Weapon.springfieldScoped]: HEAVY_RIFLE,
  [Weapon.kar98kScoped]: HEAVY_RIFLE,
  [Weapon.thompson]: { loose: 0.0085, steady: 0.006, aside: 0.005 },
  [Weapon.mp40]: { loose: 0.0075, steady: 0.005, aside: 0.0035 },
  [Weapon.bar]: { loose: 0.0105, steady: 0.0055, aside: 0.004 },
  [Weapon.mg42]: { loose: 0.0065, steady: 0.002, aside: 0.003 },
  [Weapon.svt40]: RIFLE,
  [Weapon.mosinScoped]: HEAVY_RIFLE,
  [Weapon.ppsh]: { loose: 0.0065, steady: 0.0042, aside: 0.005 },
  [Weapon.dp27]: { loose: 0.0095, steady: 0.0042, aside: 0.003 },
  [Weapon.ptrs]: { loose: 0.06, steady: 0.034, aside: 0.012 },
  [Weapon.tozB]: SHOTGUN,
  [Weapon.tokarev]: PISTOL,
  [Weapon.trenchGun]: SHOTGUN,
  [Weapon.drilling]: SHOTGUN,
  [Weapon.colt]: PISTOL,
  [Weapon.luger]: PISTOL,
  [Weapon.bazooka]: LAUNCHER,
  [Weapon.panzerschreck]: LAUNCHER,
  [Weapon.machineGun]: { loose: 0.004, steady: 0.003, aside: 0.003 },
  [Weapon.flak]: { loose: 0.003, steady: 0.002, aside: 0.002 },
  [Weapon.spade]: NONE,
  [Weapon.knife]: NONE,
  [Weapon.grenade]: NONE,
  [Weapon.smokeGrenade]: NONE,
  [Weapon.ammoBox]: NONE,
  [Weapon.heavyCannon]: NONE,
  [Weapon.shermanGun]: NONE,
  [Weapon.panzer4Gun]: NONE,
  [Weapon.t34Gun]: NONE,
  [Weapon.pershingGun]: NONE,
  [Weapon.tigerGun]: NONE,
  [Weapon.is2Gun]: NONE,
  [Weapon.skinkGuns]: NONE,
  [Weapon.wirbelwindGuns]: NONE,
  [Weapon.zsu37Gun]: NONE,
  [Weapon.mustangGuns]: NONE,
  [Weapon.messerschmittGuns]: NONE,
  [Weapon.yak9Guns]: NONE,
  [Weapon.lightningGuns]: NONE,
  [Weapon.fockeWulfGuns]: NONE,
  [Weapon.la5Guns]: NONE,
  [Weapon.dauntlessGuns]: NONE,
  [Weapon.stukaGuns]: NONE,
  [Weapon.il2Guns]: NONE,
  [Weapon.mustangBomb]: NONE,
  [Weapon.messerschmittBomb]: NONE,
  [Weapon.yak9Bomb]: NONE,
  [Weapon.dauntlessBomb]: NONE,
  [Weapon.stukaBomb]: NONE,
  [Weapon.il2Bomb]: NONE,
  [Weapon.charge]: NONE,
  [Weapon.ram]: NONE,
  [Weapon.horns]: NONE,
  [Weapon.bile]: NONE,
  [Weapon.ironGun]: NONE,
  [Weapon.butt]: NONE,
};
