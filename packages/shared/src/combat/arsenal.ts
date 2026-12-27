import type { Firearm } from "./firearm.ts";
import {
  BAR,
  BAZOOKA,
  COLT,
  DRILLING,
  GARAND,
  GEWEHR_43,
  KAR98K,
  KAR98K_SCOPED,
  KNIFE,
  LUGER,
  MG42,
  MP40,
  PANZERSCHRECK,
  SPADE,
  SPRINGFIELD,
  SPRINGFIELD_SCOPED,
  THOMPSON,
  TRENCH_GUN,
} from "./hand-arms.ts";
import {
  AUTOCANNON,
  BOMB,
  CANNON,
  CHARGE,
  FLAK,
  HEAVY_BOMB,
  HEAVY_CANNON,
  MACHINE_GUN,
  RAM,
  WING_CANNON,
  WING_GUNS,
} from "./mounted-arms.ts";
import { AMMO_BOX, GRENADE, SMOKE_GRENADE } from "./thrown-arms.ts";

export const Weapon = {
  garand: 0,
  springfield: 1,
  thompson: 2,
  bar: 3,
  bazooka: 4,
  springfieldScoped: 5,
  colt: 6,
  gewehr43: 7,
  kar98k: 8,
  mp40: 9,
  mg42: 10,
  panzerschreck: 11,
  kar98kScoped: 12,
  luger: 13,
  trenchGun: 14,
  drilling: 15,
  spade: 16,
  knife: 17,
  grenade: 18,
  smokeGrenade: 19,
  /** Not a weapon, but it leaves the hand like one. */
  ammoBox: 20,
  /** On top of a tank, for its second seat. */
  machineGun: 21,
  cannon: 22,
  wingGuns: 23,
  bomb: 24,
  flak: 25,
  heavyCannon: 26,
  /** Of an anti-aircraft tank. */
  autocannon: 27,
  /** In the wings of an interceptor. */
  wingCannon: 28,
  heavyBomb: 29,
  /** With which a crew blows up its own tank. */
  charge: 30,
  /** An aircraft that is flown into something. */
  ram: 31,
} as const;
export type Weapon = (typeof Weapon)[keyof typeof Weapon];

/** What a soldier can have in their hands. */
export const HAND_WEAPONS = [
  Weapon.garand,
  Weapon.springfield,
  Weapon.thompson,
  Weapon.bar,
  Weapon.bazooka,
  Weapon.springfieldScoped,
  Weapon.colt,
  Weapon.gewehr43,
  Weapon.kar98k,
  Weapon.mp40,
  Weapon.mg42,
  Weapon.panzerschreck,
  Weapon.kar98kScoped,
  Weapon.luger,
  Weapon.trenchGun,
  Weapon.drilling,
  Weapon.spade,
  Weapon.knife,
] as const;
export type HandWeapon = (typeof HAND_WEAPONS)[number];

/** What a soldier throws without putting their weapon away. */
export type ThrownWeapon = typeof Weapon.grenade | typeof Weapon.smokeGrenade | typeof Weapon.ammoBox;

export const ARSENAL: Readonly<Record<Weapon, Firearm>> = {
  [Weapon.garand]: GARAND,
  [Weapon.springfield]: SPRINGFIELD,
  [Weapon.thompson]: THOMPSON,
  [Weapon.bar]: BAR,
  [Weapon.bazooka]: BAZOOKA,
  [Weapon.springfieldScoped]: SPRINGFIELD_SCOPED,
  [Weapon.colt]: COLT,
  [Weapon.gewehr43]: GEWEHR_43,
  [Weapon.kar98k]: KAR98K,
  [Weapon.mp40]: MP40,
  [Weapon.mg42]: MG42,
  [Weapon.panzerschreck]: PANZERSCHRECK,
  [Weapon.kar98kScoped]: KAR98K_SCOPED,
  [Weapon.luger]: LUGER,
  [Weapon.trenchGun]: TRENCH_GUN,
  [Weapon.drilling]: DRILLING,
  [Weapon.spade]: SPADE,
  [Weapon.knife]: KNIFE,
  [Weapon.grenade]: GRENADE,
  [Weapon.smokeGrenade]: SMOKE_GRENADE,
  [Weapon.ammoBox]: AMMO_BOX,
  [Weapon.machineGun]: MACHINE_GUN,
  [Weapon.cannon]: CANNON,
  [Weapon.wingGuns]: WING_GUNS,
  [Weapon.bomb]: BOMB,
  [Weapon.flak]: FLAK,
  [Weapon.heavyCannon]: HEAVY_CANNON,
  [Weapon.autocannon]: AUTOCANNON,
  [Weapon.wingCannon]: WING_CANNON,
  [Weapon.heavyBomb]: HEAVY_BOMB,
  [Weapon.charge]: CHARGE,
  [Weapon.ram]: RAM,
};
