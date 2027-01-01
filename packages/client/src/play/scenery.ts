import type { ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import {
  type CratePose,
  NO_VEHICLES,
  type PlanePose,
  type PlayerPose,
  type TankPose,
  type VehiclePoses,
} from "@rookmarch/shared/protocol/poses";
import { planeModel, tankModel, type VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";

import type { ShownBall } from "./ball-in-play.ts";

/** Everyone and everything at one moment, as it is shown. `ball` is null in a match that is no football. */
export type Scenery = LivingScenery & { zombies: readonly ZombiePose[]; ball: ShownBall | null };

/** The same without the dead of a night, and without the bomb of a match of football. */
export type LivingScenery = VehiclePoses & { poses: readonly PlayerPose[]; crates: readonly CratePose[] };

export const NOTHING_SHOWN: Scenery = { ...NO_VEHICLES, poses: [], crates: [], zombies: [], ball: null };

/** The tank that a player sits in, or null. */
export function tankOf(playerId: number, tanks: readonly TankPose[]): TankPose | null {
  return tanks.find(({ driverId, gunnerId }) => driverId === playerId || gunnerId === playerId) ?? null;
}

/** The aircraft that a player flies, or null. */
export function planeOf(playerId: number, planes: readonly PlanePose[]): PlanePose | null {
  return planes.find(({ pilotId }) => pilotId === playerId) ?? null;
}

/** What a player drives or flies, or null. */
export function riddenBy(playerId: number, { tanks, planes }: Scenery): VehicleModel | null {
  const [tank, plane] = [tankOf(playerId, tanks), planeOf(playerId, planes)];
  if (tank !== null) {
    return tankModel(tank);
  }
  return plane === null ? null : planeModel(plane);
}
