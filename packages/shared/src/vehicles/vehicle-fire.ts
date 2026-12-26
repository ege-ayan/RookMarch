import { ARSENAL, type ThrownWeapon, Weapon } from "../combat/arsenal.ts";
import { type Bullet, bulletAlong, firedBullets, strayBullet } from "../combat/bullet.ts";
import { thrownBy } from "../combat/grenade.ts";
import { FLAK, MACHINE_GUN, WING_GUNS } from "../combat/mounted-arms.ts";
import { eyesOf } from "../combat/soldier.ts";
import { directionOf } from "../movement/angles.ts";
import type { PlayerCommand } from "../movement/player.ts";
import type { Actor } from "./actor.ts";
import { plus } from "./attitude.ts";
import { flakGunnerFeet } from "./flak.ts";
import type { PlaneState } from "./plane.ts";
import { Seat } from "./seats.ts";
import { type Aimed, gunDirection, gunMount, gunnerFeet } from "./turret.ts";

/** How far below its middle an aircraft carries bombs, in metres. */
const BOMB_RACK = 1.1;

/**
 * What a player fires with this command, one of `weapon`, after it was played. Client and server get
 * the very same. `carrier` is the tank under a gunner as they see it, which is a little in the past.
 */
export function firedWith(
  weapon: Weapon,
  shooterId: number,
  { soldier, ride }: Actor,
  command: PlayerCommand,
  carrier: Aimed | null,
): Bullet[] {
  if (ride === null) {
    return isThrown(weapon) ? [thrownBy(soldier, weapon, command)] : firedBullets(shooterId, soldier, command);
  }
  switch (ride.seat) {
    case Seat.driver:
      return [firedShell(ride.tank)];
    case Seat.gunner:
      return carrier === null ? [] : [firedByGunner(shooterId, carrier, command)];
    case Seat.pilot:
      return [weapon === Weapon.bomb ? droppedBomb(ride.plane) : firedFromWings(shooterId, ride.plane, command)];
    case Seat.flak: {
      const eyes = eyesOf({ feet: flakGunnerFeet(ride.place, command.input.yaw), isCrouched: false });
      const spread = command.input.aim ? FLAK.spread.aimed : FLAK.spread.hip;
      return [strayBullet(Weapon.flak, eyes, command, { shooterId, spread })];
    }
  }
}

/** Whether something leaves the hand itself, and not a muzzle. */
export function isThrown(weapon: Weapon): weapon is ThrownWeapon {
  return ARSENAL[weapon].bounces;
}

/** What a tank fires from its main gun. */
export function firedShell(tank: Aimed): Bullet {
  return bulletAlong(Weapon.cannon, gunMount(tank), gunDirection(tank));
}

/** What an aircraft drops. It goes on as fast as the aircraft did, and falls. */
export function droppedBomb({ place: [x, y, z], yaw, pitch, speed }: PlaneState): Bullet {
  return bulletAlong(Weapon.bomb, [x, y - BOMB_RACK, z], directionOf(yaw, pitch), speed);
}

function firedByGunner(shooterId: number, tank: Aimed, command: PlayerCommand): Bullet {
  const eyes = eyesOf({ feet: gunnerFeet(tank), isCrouched: false });
  const { aimed, hip } = MACHINE_GUN.spread;
  return strayBullet(Weapon.machineGun, eyes, command, { shooterId, spread: command.input.aim ? aimed : hip });
}

/** The guns in both wings fire as one, from the nose. */
function firedFromWings(shooterId: number, { place, yaw, pitch }: PlaneState, { sequence }: PlayerCommand): Bullet {
  const [x, y, z] = directionOf(yaw, pitch);
  const nose = plus(place, [x * 3, y * 3, z * 3]);
  const shot = { sequence, input: { yaw, pitch } };
  return strayBullet(Weapon.wingGuns, nose, shot, { shooterId, spread: WING_GUNS.spread.aimed });
}
