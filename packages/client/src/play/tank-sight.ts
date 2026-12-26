import { CANNON } from "@rookmarch/shared/combat/arsenal";
import { flown } from "@rookmarch/shared/combat/bullet";
import { eyesOf } from "@rookmarch/shared/combat/soldier";
import { directionOf, lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { firedShell } from "@rookmarch/shared/vehicles/tank-fire";
import { gunMount, gunnerFeet } from "@rookmarch/shared/vehicles/turret";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Viewpoint } from "../scene/world-view.ts";
import { firstMet, type Scenery } from "./first-met.ts";

type Look = { yaw: number; pitch: number };

/** The driver looks over the turret from behind. Metres. */
const FOLLOWING = { above: 3.4, behind: 9, clearance: 0.3, room: 0.8 } as const;
/** The middle and the corners of what must be free around the eyes: to the right, and up. */
const CORNERS = [
  [0, 0],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;
/** The gun sight lies over the gun and is magnified. */
const SIGHT = { above: 0.3, degrees: 20 } as const;
/** Degrees that a gunner sees while aiming. */
const GUNNER_DEGREES = 34;

const SIGHT_METRES = 260;
const GRAVITY = 9.81;

/** Where a driver sees from: behind their tank, or through the sight of its gun. */
export function driverViewpoint(world: VoxelWorld, tank: TankPose, look: Look, isAiming: boolean): Viewpoint {
  if (isAiming) {
    const [x, y, z] = gunMount(tank);
    return { eyes: [x, y + SIGHT.above, z], ...look, degrees: SIGHT.degrees };
  }
  const [x, y, z] = tank.place;
  const back = directionOf(look.yaw, look.pitch);
  const above: Position = [x, y + FOLLOWING.above, z];
  return { eyes: along(above, back, -freeWay(world, above, back, look.yaw)), ...look };
}

/** How far the eyes can move back from `above` until something would be in their way or fill their view. */
function freeWay(world: VoxelWorld, above: Position, back: Position, yaw: number): number {
  const { behind, clearance, room } = FOLLOWING;
  const length = behind + clearance;
  const shares = CORNERS.map(([side, up]) => {
    const start: Position = [
      above[0] + Math.cos(yaw) * side * room,
      above[1] + up * room,
      above[2] - Math.sin(yaw) * side * room,
    ];
    return firstBlock(world, start, along(start, back, -length))?.share ?? 1;
  });
  return Math.max(0, Math.min(...shares) * length - clearance);
}

export function gunnerViewpoint(tank: TankPose, look: Look, isAiming: boolean): Viewpoint {
  const eyes = eyesOf({ feet: gunnerFeet(tank), isCrouched: false });
  return isAiming ? { eyes, ...look, degrees: GUNNER_DEGREES } : { eyes, ...look };
}

/**
 * The way that the gun must point to hit what the driver looks at. They look from elsewhere, and a
 * shell drops on its way.
 */
export function aimFrom(
  world: VoxelWorld,
  scenery: Scenery,
  driverId: number,
  { tank, viewpoint: { eyes, yaw, pitch } }: { tank: TankPose; viewpoint: Viewpoint },
): Look {
  const mount = gunMount(tank);
  const direction = directionOf(yaw, pitch);
  // What lies between the eyes and the gun is never the target.
  const start = along(eyes, direction, Math.hypot(eyes[0] - mount[0], eyes[1] - mount[1], eyes[2] - mount[2]) + 1);
  const end = along(eyes, direction, SIGHT_METRES);
  const [x, y, z] = firstMet(world, scenery, driverId, [start, end])?.place ?? end;
  const way: Position = [x - mount[0], y - mount[1], z - mount[2]];
  const aim = lookAlong(way);
  return { yaw: aim.yaw, pitch: aim.pitch + (Math.hypot(...way) * GRAVITY) / (2 * CANNON.muzzleSpeed ** 2) };
}

/** Where a shell would strike if the gun fired now. */
export function gunMark(world: VoxelWorld, scenery: Scenery, driverId: number, tank: TankPose): Position {
  let shell = firedShell(tank);
  for (let tick = 0; tick < CANNON.lifetimeTicks; tick += 1) {
    const next = flown(shell);
    const met = firstMet(world, scenery, driverId, [shell.position, next.position]);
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

function along([x, y, z]: Position, direction: Position, metres: number): Position {
  return [x + direction[0] * metres, y + direction[1] * metres, z + direction[2] * metres];
}
