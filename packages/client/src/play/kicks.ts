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
  [Weapon.springfield]: HEAVY_RIFLE,
  [Weapon.kar98k]: HEAVY_RIFLE,
  [Weapon.springfieldScoped]: HEAVY_RIFLE,
  [Weapon.kar98kScoped]: HEAVY_RIFLE,
  [Weapon.thompson]: { loose: 0.0085, steady: 0.006, aside: 0.005 },
  [Weapon.mp40]: { loose: 0.0075, steady: 0.005, aside: 0.0035 },
  [Weapon.bar]: { loose: 0.016, steady: 0.009, aside: 0.006 },
  [Weapon.mg42]: { loose: 0.013, steady: 0.0032, aside: 0.0045 },
  [Weapon.svt40]: RIFLE,
  [Weapon.mosin]: HEAVY_RIFLE,
  [Weapon.mosinScoped]: HEAVY_RIFLE,
  [Weapon.ppsh]: { loose: 0.0065, steady: 0.0042, aside: 0.005 },
  [Weapon.dp27]: { loose: 0.015, steady: 0.0062, aside: 0.0045 },
  [Weapon.ptrs]: { loose: 0.06, steady: 0.034, aside: 0.012 },
  [Weapon.tozB]: SHOTGUN,
  [Weapon.tokarev]: PISTOL,
  [Weapon.trenchGun]: SHOTGUN,
  [Weapon.drilling]: SHOTGUN,
  [Weapon.colt]: PISTOL,
  [Weapon.luger]: PISTOL,
  [Weapon.bazooka]: LAUNCHER,
  [Weapon.panzerschreck]: LAUNCHER,
  [Weapon.machineGun]: { loose: 0.006, steady: 0.004, aside: 0.005 },
  [Weapon.flak]: { loose: 0.003, steady: 0.002, aside: 0.002 },
  [Weapon.spade]: NONE,
  [Weapon.knife]: NONE,
  [Weapon.grenade]: NONE,
  [Weapon.smokeGrenade]: NONE,
  [Weapon.ammoBox]: NONE,
  [Weapon.cannon]: NONE,
  [Weapon.wingGuns]: NONE,
  [Weapon.bomb]: NONE,
  [Weapon.heavyCannon]: NONE,
  [Weapon.autocannon]: NONE,
  [Weapon.wingCannon]: NONE,
  [Weapon.heavyBomb]: NONE,
  [Weapon.charge]: NONE,
  [Weapon.ram]: NONE,
  [Weapon.horns]: NONE,
  [Weapon.bile]: NONE,
  [Weapon.ironGun]: NONE,
};
