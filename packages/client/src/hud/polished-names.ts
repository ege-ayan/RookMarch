import { HAND_WEAPONS, type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { MOST_POLISH, TEMPERED_FROM, Temper, temperOf } from "@rookmarch/shared/night/polish";

import { WEAPON_NAMES } from "./weapon-names.ts";

const TEMPERED: Readonly<Record<Temper, string>> = {
  [Temper.fire]: "Blazing",
  [Temper.frost]: "Frozen",
  [Temper.lightning]: "Charged",
};

/** Whoever has polished a weapon as often as it can be has made something else of it. */
const MASTERPIECES: Readonly<Partial<Record<Weapon, string>>> = {
  [Weapon.colt]: "Tip Jar",
  [Weapon.luger]: "Letter of Complaint",
  [Weapon.tokarev]: "Comrade's Regards",
  [Weapon.p38]: "Second Opinion",
  [Weapon.nagant]: "Seven Regrets",
  [Weapon.welrod]: "Do Not Disturb",
  [Weapon.webley]: "Six O'Clock",
  [Weapon.garand]: "Pingmaster General",
  [Weapon.thompson]: "Room 666",
  [Weapon.bar]: "Open Bar",
  [Weapon.mp40]: "Express Checkout",
  [Weapon.mg42]: "The Alpine Yodel",
  [Weapon.kar98kScoped]: "Long-Distance Call",
  [Weapon.springfieldScoped]: "Room with a View",
  [Weapon.mosinScoped]: "Siberian Postcard",
  [Weapon.trenchGun]: "Housekeeping",
  [Weapon.drilling]: "Three Wishes",
  [Weapon.auto5]: "Five-Star Service",
  [Weapon.sawnOff]: "Half Board",
  [Weapon.ppsh]: "Seventy-One Sorrows",
  [Weapon.sten]: "Plumber's Revenge",
  [Weapon.m1Carbine]: "Carry-On Luggage",
  [Weapon.mauserC96]: "Broomstick",
  [Weapon.stg44]: "Storm Warning",
  [Weapon.fg42]: "Fallen Angel",
  [Weapon.bren]: "Tea at Four",
  [Weapon.browning]: "The Grand Finale",
  [Weapon.grenadePistol]: "Cork Popper",
  [Weapon.axe]: "In Case of Fire",
  [Weapon.sabre]: "Champagne Opener",
  [Weapon.sledgehammer]: "Renovation",
  [Weapon.pitchfork]: "Dinner for Four",
  [Weapon.scythe]: "The Early Retirement",
  [Weapon.knife]: "Butter Knife",
  [Weapon.spade]: "Groundskeeper",
  [Weapon.flamethrower]: "Crème Brûlée",
  [Weapon.arcLamp]: "Saint Elmo",
  [Weapon.icebox]: "Minus Forty",
  [Weapon.thunderBell]: "Evensong",
  [Weapon.nailer]: "The Decorator",
  [Weapon.turnipGun]: "Harvest Festival",
  [Weapon.sawmill]: "Splinter Group",
  [Weapon.pocket88]: "Pocket 128",
  [Weapon.moonbeam]: "Full Moon",
  [Weapon.champagne]: "Grand Cru 1928",
  [Weapon.typewriter]: "The Last Edition",
};

function isHandWeapon(weapon: Weapon): weapon is HandWeapon {
  return HAND_WEAPONS.some((one) => one === weapon);
}

/** What a weapon is called that has been polished so often. */
export function polishedName(weapon: Weapon, polish: number): string {
  const name = WEAPON_NAMES[weapon];
  if (polish === 0 || !isHandWeapon(weapon)) {
    return name;
  }
  if (polish >= MOST_POLISH) {
    return MASTERPIECES[weapon] ?? `The Grand ${name}`;
  }
  return `${polish >= TEMPERED_FROM ? TEMPERED[temperOf(weapon)] : "Polished"} ${name}`;
}
