import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";

import { Recorded } from "./recorded.ts";

/** What is loaded one cartridge after the other. */
const BY_SHELLS: ReadonlySet<Weapon> = new Set([
  Weapon.trenchGun,
  Weapon.auto5,
  Weapon.drilling,
  Weapon.tozB,
  Weapon.sawnOff,
  Weapon.webley,
  Weapon.nagant,
]);

/** From this power on a shell is so heavy that a breech closes behind it. */
const HEAVY_POWER = 6;

/** What is heard at each click of loading a weapon: something goes out, the next goes in, and at last it is cocked. */
export function reloadSounds(weapon: Weapon, clicks: number): Recorded[] {
  const isHeavy = (ARSENAL[weapon].blast?.power ?? 0) >= HEAVY_POWER;
  return Array.from({ length: clicks }, (_, index) => {
    if (isHeavy) {
      return index === clicks - 1 ? Recorded.breech : Recorded.clipOut;
    }
    if (index === clicks - 1 && clicks > 2) {
      return Recorded.slide;
    }
    if (BY_SHELLS.has(weapon)) {
      return Recorded.shell;
    }
    return index % 2 === 0 ? Recorded.clipOut : Recorded.clipIn;
  });
}
