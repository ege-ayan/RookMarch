import { MACHINE_GUN, Weapon } from "../combat/arsenal.ts";
import { type Bullet, bulletAlong, strayBullet } from "../combat/bullet.ts";
import { eyesOf } from "../combat/soldier.ts";
import type { PlayerCommand } from "../movement/player.ts";
import { type Aimed, gunDirection, gunMount, gunnerFeet } from "./turret.ts";

/** What a tank fires from its main gun. */
export function firedShell(tank: Aimed): Bullet {
  return bulletAlong(Weapon.cannon, gunMount(tank), gunDirection(tank));
}

/** What the gunner of a tank fires with this command. Client and server get the same one from the same tank. */
export function firedByGunner(shooterId: number, tank: Aimed, command: PlayerCommand): Bullet {
  const eyes = eyesOf({ feet: gunnerFeet(tank), isCrouched: false });
  const { aimed, hip } = MACHINE_GUN.spread;
  return strayBullet(Weapon.machineGun, eyes, command, { shooterId, spread: command.input.aim ? aimed : hip });
}
