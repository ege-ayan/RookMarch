import type { PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import type { Actor } from "@rookmarch/shared/vehicles/actor";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Viewpoint } from "../scene/world-view.ts";
import type { Look } from "./follow-view.ts";
import { pilotViewpoint } from "./plane-sight.ts";
import type { Scenery } from "./scenery.ts";
import { driverViewpoint } from "./tank-sight.ts";

/** What the player sat in when they died, so that they can watch the end of it. */
export class LastVehicle {
  #tank: TankPose | null = null;
  #plane: PlanePose | null = null;

  /** Call in every frame. */
  watch({ soldier, ride }: Actor, { tanks, planes }: Scenery): void {
    const [tankId, planeId] = soldier.isAlive
      ? [
          ride?.seat === Seat.driver || ride?.seat === Seat.gunner ? ride.tankId : null,
          ride?.seat === Seat.pilot ? ride.planeId : null,
        ]
      : [this.#tank?.id ?? null, this.#plane?.id ?? null];
    this.#tank = tanks.find(({ id }) => id === tankId) ?? null;
    const plane = planes.find(({ id }) => id === planeId) ?? null;
    // Nothing is left of an aircraft on the ground, but the place where it went down can still be seen.
    const isStillThere = plane !== null && !(plane.isParked && !soldier.isAlive);
    if (isStillThere || planeId === null) {
      this.#plane = plane;
    }
  }

  /** Null when there is nothing to watch. */
  viewpoint(world: VoxelWorld, look: Look): Viewpoint | null {
    if (this.#plane !== null) {
      return pilotViewpoint(world, this.#plane, look, false);
    }
    return this.#tank?.health === 0 ? driverViewpoint(world, this.#tank, look, false) : null;
  }
}
