import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { type Gear, Kit } from "@rookmarch/shared/combat/kits";

export const WEAPON_NAMES: Readonly<Record<Weapon, string>> = {
  [Weapon.garand]: "M1 Garand",
  [Weapon.springfield]: "Springfield",
  [Weapon.thompson]: "Thompson",
  [Weapon.bar]: "BAR",
  [Weapon.bazooka]: "Bazooka",
  [Weapon.springfieldScoped]: "Scoped Springfield",
  [Weapon.colt]: "Colt M1911",
  [Weapon.gewehr43]: "Gewehr 43",
  [Weapon.kar98k]: "Kar98k",
  [Weapon.mp40]: "MP 40",
  [Weapon.mg42]: "MG 42",
  [Weapon.panzerschreck]: "Panzerschreck",
  [Weapon.kar98kScoped]: "Scoped Kar98k",
  [Weapon.luger]: "Luger",
  [Weapon.trenchGun]: "Trench gun",
  [Weapon.drilling]: "Drilling",
  [Weapon.spade]: "Spade",
  [Weapon.knife]: "Combat knife",
  [Weapon.grenade]: "Grenades",
  [Weapon.smokeGrenade]: "Smoke grenades",
  [Weapon.ammoBox]: "Ammo boxes",
  [Weapon.machineGun]: "Machine gun",
  [Weapon.cannon]: "Main gun",
  [Weapon.wingGuns]: "Machine guns",
  [Weapon.bomb]: "Bombs",
  [Weapon.flak]: "Flak",
  [Weapon.heavyCannon]: "Heavy gun",
  [Weapon.autocannon]: "Autocannons",
  [Weapon.wingCannon]: "Cannons",
  [Weapon.heavyBomb]: "Heavy bomb",
  [Weapon.charge]: "Demolition charge",
  [Weapon.ram]: "Impact",
  [Weapon.horns]: "Horns",
  [Weapon.bile]: "Bile",
  [Weapon.ironGun]: "Old Iron's gun",
  [Weapon.ppsh]: "PPSh-41",
  [Weapon.svt40]: "SVT-40",
  [Weapon.mosin]: "Mosin-Nagant",
  [Weapon.dp27]: "DP-27",
  [Weapon.ptrs]: "PTRS-41",
  [Weapon.mosinScoped]: "Scoped Mosin-Nagant",
  [Weapon.tozB]: "TOZ-B",
  [Weapon.tokarev]: "TT-33",
};

export const KIT_NAMES: Readonly<Record<Kit, string>> = {
  [Kit.rifleman]: "Rifleman",
  [Kit.boltRifleman]: "Bolt-action rifleman",
  [Kit.shockTrooper]: "Shock trooper",
  [Kit.shotgunner]: "Shotgunner",
  [Kit.support]: "Support",
  [Kit.antiTank]: "Anti-tank",
  [Kit.sniper]: "Sniper",
};

/** Everything in a kit, for someone who has to choose one. */
export function contentsOf({ first, second, thrown, sandbags }: Gear): string {
  const things = [
    WEAPON_NAMES[first],
    second === null ? null : WEAPON_NAMES[second],
    thrown === null ? null : WEAPON_NAMES[thrown.weapon],
    sandbags === 0 ? null : "Sandbags",
  ];
  return things.filter((thing) => thing !== null).join(", ");
}
