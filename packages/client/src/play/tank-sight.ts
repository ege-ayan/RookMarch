import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { flown } from "@rookmarch/shared/combat/bullet";
import { eyesOf } from "@rookmarch/shared/combat/soldier";
import { directionOf, lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { driverFeet, gunMount, gunnerFeet } from "@rookmarch/shared/vehicles/turret";
import { firedShell } from "@rookmarch/shared/vehicles/vehicle-fire";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Viewpoint } from "../scene/world-view.ts";
import { firstMet } from "./first-met.ts";
import { along, type Following, followingViewpoint, type Look } from "./follow-view.ts";
import type { Scenery } from "./scenery.ts";

/** The driver looks over the turret from behind. */
const FOLLOWING: Following = { above: 3.4, behind: 9, room: 0.8, sinks: 0.3 };
const FOLLOWING_CAR: Following = { above: 2.5, behind: 6, room: 0.5, sinks: 0.3 };
/** The gun sight lies over the gun and is magnified. */
const SIGHT = { above: 0.3, degrees: 20 } as const;
/** Degrees that a gunner sees while aiming. */
const GUNNER_DEGREES = 34;

const SIGHT_METRES = 260;
const GRAVITY = 9.81;

/** Where a driver sees from: behind their tank, or through the sight of its gun. In a car they look over the wheel. */
export function driverViewpoint(world: VoxelWorld, tank: TankPose, look: Look, isAiming: boolean): Viewpoint {
  const seat = driverFeet(tank);
  if (seat !== null) {
    return isAiming
      ? { eyes: eyesOf({ feet: seat, isCrouched: false }), ...look }
      : followingViewpoint(world, tank.place, look, FOLLOWING_CAR);
  }
  if (isAiming) {
    const [x, y, z] = gunMount(tank);
    return { eyes: [x, y + SIGHT.above, z], ...look, degrees: SIGHT.degrees };
  }
  return followingViewpoint(world, tank.place, look, FOLLOWING);
}

export function gunnerViewpoint(tank: TankPose, look: Look, isAiming: boolean): Viewpoint {
  const eyes = eyesOf({ feet: gunnerFeet(tank), isCrouched: false });
  return isAiming ? { eyes, ...look, degrees: GUNNER_DEGREES } : { eyes, ...look };
}

/**
 * The way that the gun must point to hit what the driver looks at. They look from elsewhere, and a
 * shell drops on its way. Whoever has no gun just looks there.
 */
export function aimFrom(
  world: VoxelWorld,
  scenery: Scenery,
  driverId: number,
  { tank, viewpoint: { eyes, yaw, pitch } }: { tank: TankPose; viewpoint: Viewpoint },
): Look {
  const { gun } = tankTraits(tank);
  if (gun === null) {
    return { yaw, pitch };
  }
  const mount = gunMount(tank);
  const direction = directionOf(yaw, pitch);
  // What lies between the eyes and the gun is never the target.
  const start = along(eyes, direction, Math.hypot(eyes[0] - mount[0], eyes[1] - mount[1], eyes[2] - mount[2]) + 1);
  const end = along(eyes, direction, SIGHT_METRES);
  const [x, y, z] = firstMet(world, scenery, driverId, { from: start, to: end })?.place ?? end;
  const way: Position = [x - mount[0], y - mount[1], z - mount[2]];
  const aim = lookAlong(way);
  const { muzzleSpeed } = ARSENAL[gun];
  return { yaw: aim.yaw, pitch: aim.pitch + (Math.hypot(...way) * GRAVITY) / (2 * muzzleSpeed ** 2) };
}

/** Where a shell would strike if the gun fired now. Null for whoever has none. */
export function gunMark(world: VoxelWorld, scenery: Scenery, driverId: number, tank: TankPose): Position | null {
  let [shell] = firedShell(tank);
  if (shell === undefined) {
    return null;
  }
  for (let tick = 0; tick < ARSENAL[shell.weapon].lifetimeTicks; tick += 1) {
    const next = flown(shell);
    const met = firstMet(world, scenery, driverId, { from: shell.position, to: next.position });
    if (met !== null) {
      return met.place;
    }
    shell = next;
    if (Math.hypot(shell.position[0] - tank.place[0], shell.position[2] - tank.place[2]) > SIGHT_METRES) {
      break;
    }
  }
  return shell.position;
}
