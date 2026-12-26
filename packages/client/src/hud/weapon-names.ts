import { Weapon } from "@rookmarch/shared/combat/arsenal";

export const WEAPON_NAMES: Readonly<Record<Weapon, string>> = {
  [Weapon.rifle]: "Rifle",
  [Weapon.submachineGun]: "Submachine gun",
  [Weapon.lightMachineGun]: "Light machine gun",
  [Weapon.launcher]: "Rocket launcher",
  [Weapon.machineGun]: "Machine gun",
  [Weapon.cannon]: "Main gun",
  [Weapon.wingGuns]: "Machine guns",
  [Weapon.bomb]: "Bombs",
  [Weapon.flak]: "Flak",
  [Weapon.grenade]: "Grenades",
};
