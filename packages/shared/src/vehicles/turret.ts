import { directionOf } from "../movement/angles.ts";
import type { Position } from "../movement/collision.ts";
import { STANDING } from "../movement/player.ts";
import { plus, turnedOut } from "./attitude.ts";
import type { TankState } from "./tank.ts";
import { tankBuild } from "./tank-builds.ts";

export type Aimed = Pick<TankState, "kind" | "make" | "place" | "yaw" | "pitch" | "roll" | "turretYaw" | "gunPitch">;

/** What the gun tilts about. A shell counts as fired from here, so that a wall at the muzzle stops it. */
export function gunMount(tank: Aimed): Position {
  const { ring, gun } = tankBuild(tank);
  const [x, , z] = directionOf(tank.turretYaw, 0);
  const inHull: Position = [ring[0] + x * gun.ahead, ring[1] + gun.up, ring[2] + z * gun.ahead];
  return plus(tank.place, turnedOut(tank, inHull));
}

/** One metre the way that the gun points. */
export function gunDirection(tank: Aimed): Position {
  return turnedOut(tank, directionOf(tank.turretYaw, tank.gunPitch));
}

export function gunMuzzle(tank: Aimed): Position {
  const { length } = tankBuild(tank).gun;
  const [x, y, z] = gunDirection(tank);
  return plus(gunMount(tank), [x * length, y * length, z * length]);
}

/** Where the feet are of whoever drives in the open. Null for someone who is shut in. */
export function driverFeet(tank: Pick<Aimed, "kind" | "make" | "place" | "yaw" | "pitch" | "roll">): Position | null {
  const { wheel } = tankBuild(tank);
  if (wheel === null) {
    return null;
  }
  const [x, y, z] = plus(tank.place, turnedOut(tank, wheel));
  return [x, y - STANDING.eyes, z];
}

/** Where the gunner's feet are: inside, so that they look out from the chest up. */
export function gunnerFeet(tank: Aimed): Position {
  const { ring, hatch } = tankBuild(tank);
  const [x, y, z] = hatch;
  const [sin, cos] = [Math.sin(tank.turretYaw), Math.cos(tank.turretYaw)];
  const inHull: Position = [ring[0] + x * cos + z * sin, ring[1] + y, ring[2] + z * cos - x * sin];
  const [eyesX, eyesY, eyesZ] = plus(tank.place, turnedOut(tank, inHull));
  return [eyesX, eyesY - STANDING.eyes, eyesZ];
}
