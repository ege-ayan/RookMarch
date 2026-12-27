import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { flown } from "@rookmarch/shared/combat/bullet";
import { firstObstacle } from "@rookmarch/shared/maps/landscape";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Airborne } from "@rookmarch/shared/vehicles/airframe";
import type { PlaneState } from "@rookmarch/shared/vehicles/plane";
import { PLANE_TRAITS } from "@rookmarch/shared/vehicles/plane-kinds";
import { droppedBomb } from "@rookmarch/shared/vehicles/vehicle-fire";
import { placeBetween } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Viewpoint } from "../scene/world-view.ts";
import { firstMet } from "./first-met.ts";
import { along, type Following, followingViewpoint, type Look } from "./follow-view.ts";
import type { Scenery } from "./scenery.ts";

/** The pilot looks over their aircraft from behind, wherever it points. */
const FOLLOWING: Following = { above: 3.2, behind: 15, room: 0.8 };
/** Degrees that a pilot sees while aiming. */
const AIMING_DEGREES = 26;

/** As far ahead the guns are marked when they point at nothing. */
const MARK_METRES = 320;

export function pilotViewpoint(world: VoxelWorld, plane: Airborne, look: Look, isAiming: boolean): Viewpoint {
  const viewpoint = followingViewpoint(world, plane.place, look, FOLLOWING);
  return isAiming ? { ...viewpoint, degrees: AIMING_DEGREES } : viewpoint;
}

/** What the guns point at, which the nose only slowly brings to where the pilot looks. */
export function noseMark(world: VoxelWorld, scenery: Scenery, pilotId: number, plane: Airborne): Position {
  const end = along(plane.place, directionOf(plane.yaw, plane.pitch), MARK_METRES);
  return firstMet(world, scenery, pilotId, { from: plane.place, to: end })?.place ?? end;
}

/** Where a bomb would strike if it was dropped now, or null when it would burst in the air or there is none. */
export function bombMark(world: VoxelWorld, plane: PlaneState): Position | null {
  const { bombs } = PLANE_TRAITS[plane.kind];
  if (bombs === null) {
    return null;
  }
  let bomb = droppedBomb(plane, bombs);
  for (let tick = 0; tick < ARSENAL[bombs].lifetimeTicks; tick += 1) {
    const next = flown(bomb);
    const ground = firstObstacle(world, bomb.position, next.position);
    if (ground !== null) {
      return placeBetween(bomb.position, next.position, ground.share);
    }
    bomb = next;
  }
  return null;
}
