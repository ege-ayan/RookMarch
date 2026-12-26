import { directionOf } from "../movement/angles.ts";
import type { Position } from "../movement/collision.ts";
import { STANDING } from "../movement/player.ts";
import { plus, turnedOut } from "./attitude.ts";
import type { TankState } from "./tank.ts";

export type Aimed = Pick<TankState, "place" | "yaw" | "pitch" | "roll" | "turretYaw" | "gunPitch">;

/** Metres from the middle of the underside, with everything facing ahead. */
export const TURRET_RING: Position = [0, 1.75, -0.1];
/** Metres from the turret ring: what the gun tilts about, and its length from there. */
export const GUN = { up: 0.42, ahead: 0.9, length: 2.9 } as const;
/** Metres from the turret ring: where the gunner looks out of the hatch. */
export const HATCH: Position = [0.35, 1.45, 0.35];

/** What the gun tilts about. A shell counts as fired from here, so that a wall at the muzzle stops it. */
export function gunMount(tank: Aimed): Position {
  const [x, , z] = directionOf(tank.turretYaw, 0);
  const inHull: Position = [TURRET_RING[0] + x * GUN.ahead, TURRET_RING[1] + GUN.up, TURRET_RING[2] + z * GUN.ahead];
  return plus(tank.place, turnedOut(tank, inHull));
}

/** One metre the way that the gun points. */
export function gunDirection(tank: Aimed): Position {
  return turnedOut(tank, directionOf(tank.turretYaw, tank.gunPitch));
}

export function gunMuzzle(tank: Aimed): Position {
  const [x, y, z] = gunDirection(tank);
  return plus(gunMount(tank), [x * GUN.length, y * GUN.length, z * GUN.length]);
}

/** Where the gunner's feet are: inside, so that they look out from the chest up. */
export function gunnerFeet(tank: Aimed): Position {
  const [x, y, z] = HATCH;
  const [sin, cos] = [Math.sin(tank.turretYaw), Math.cos(tank.turretYaw)];
  const inHull: Position = [TURRET_RING[0] + x * cos + z * sin, TURRET_RING[1] + y, TURRET_RING[2] + z * cos - x * sin];
  const [eyesX, eyesY, eyesZ] = plus(tank.place, turnedOut(tank, inHull));
  return [eyesX, eyesY - STANDING.eyes, eyesZ];
}
