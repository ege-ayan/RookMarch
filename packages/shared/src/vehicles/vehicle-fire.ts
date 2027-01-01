import { ARSENAL, type ThrownWeapon, Weapon } from "../combat/arsenal.ts";
import { type Bullet, bulletAlong, firedBullets, strayBullet } from "../combat/bullet.ts";
import { thrownBy } from "../combat/grenade.ts";
import { eyesOf } from "../combat/soldier.ts";
import { directionOf } from "../movement/angles.ts";
import type { PlayerCommand } from "../movement/player.ts";
import type { Actor } from "./actor.ts";
import { plus, turnedOut } from "./attitude.ts";
import { gunLook, gunnerEyes } from "./fixed-gun.ts";
import type { PlaneState } from "./plane.ts";
import { type PlaneBombs, planeTraits } from "./plane-traits.ts";
import { Seat } from "./seats.ts";
import { type TankMachineGun, tankTraits } from "./tank-traits.ts";
import { type Aimed, gunDirection, gunMount, gunnerFeet } from "./turret.ts";

/** How far below its middle an aircraft carries bombs, in metres. */
const BOMB_RACK = 1.1;
/** Metres per second at which the rack pushes a bomb away from the belly. */
export const BOMB_PUSH = 6;

const BOMBS: ReadonlySet<Weapon> = new Set<PlaneBombs>([
  Weapon.mustangBomb,
  Weapon.messerschmittBomb,
  Weapon.yak9Bomb,
  Weapon.dauntlessBomb,
  Weapon.stukaBomb,
  Weapon.il2Bomb,
]);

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
    return isThrown(weapon) ? [thrownBy(soldier, weapon, command)] : firedBullets(weapon, shooterId, soldier, command);
  }
  switch (ride.seat) {
    case Seat.driver:
      return firedShell(ride.tank);
    case Seat.gunner:
      return carrier === null ? [] : [firedByGunner(shooterId, carrier, ride.weapon, command)];
    case Seat.pilot:
      return isBomb(weapon) ? [droppedBomb(ride.plane, weapon)] : [firedFromWings(shooterId, ride.plane, command)];
    case Seat.gun: {
      const { sequence, input } = command;
      const look = gunLook(ride, input);
      const eyes = gunnerEyes(ride.kind, ride.place, look);
      const { aimed, hip } = ARSENAL[weapon].spread;
      return [strayBullet(weapon, eyes, { sequence, input: look }, { shooterId, spread: input.aim ? aimed : hip })];
    }
  }
}

/** Whether something leaves the hand itself, and not a muzzle. */
export function isThrown(weapon: Weapon): weapon is ThrownWeapon {
  return ARSENAL[weapon].bounces;
}

export function isBomb(weapon: Weapon): weapon is PlaneBombs {
  return BOMBS.has(weapon);
}

/** What a tank fires from its main gun. */
export function firedShell(tank: Aimed): Bullet[] {
  const { gun } = tankTraits(tank);
  return gun === null ? [] : [bulletAlong(gun, gunMount(tank), gunDirection(tank))];
}

/** What an aircraft drops. It goes on as fast as the aircraft did, away from its belly wherever that points. */
export function droppedBomb(plane: PlaneState, weapon: PlaneBombs): Bullet {
  const position = plus(plane.place, turnedOut(plane, [0, -BOMB_RACK, 0]));
  return { weapon, position, velocity: turnedOut(plane, [0, -BOMB_PUSH, -plane.speed]) };
}

function firedByGunner(shooterId: number, tank: Aimed, weapon: TankMachineGun, command: PlayerCommand): Bullet {
  const eyes = eyesOf({ feet: gunnerFeet(tank), isCrouched: false });
  const { aimed, hip } = ARSENAL[weapon].spread;
  return strayBullet(weapon, eyes, command, { shooterId, spread: command.input.aim ? aimed : hip });
}

/** The guns in both wings fire as one, from the nose. */
function firedFromWings(shooterId: number, plane: PlaneState, { sequence }: PlayerCommand): Bullet {
  const { place, yaw, pitch } = plane;
  const { guns } = planeTraits(plane);
  const [x, y, z] = directionOf(yaw, pitch);
  const nose = plus(place, [x * 3, y * 3, z * 3]);
  const shot = { sequence, input: { yaw, pitch } };
  return strayBullet(guns, nose, shot, { shooterId, spread: ARSENAL[guns].spread.aimed });
}
