import { eyesOf } from "@rookmarch/shared/combat/soldier";
import type { Ride } from "@rookmarch/shared/vehicles/actor";
import { flakGunnerFeet } from "@rookmarch/shared/vehicles/flak";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Viewpoint } from "../scene/world-view.ts";
import type { Look } from "./follow-view.ts";
import { pilotViewpoint } from "./plane-sight.ts";
import type { Scenery } from "./scenery.ts";
import { driverViewpoint, gunnerViewpoint } from "./tank-sight.ts";

/** Degrees that the gunner of a flak gun sees while aiming. */
const FLAK_DEGREES = 28;

/** Where a player sees from in their seat, or null when their vehicle is not shown yet. */
export function seatViewpoint(
  world: VoxelWorld,
  ride: Ride,
  scenery: Scenery,
  { look, isAiming }: { look: Look; isAiming: boolean },
): Viewpoint | null {
  switch (ride.seat) {
    case Seat.driver:
    case Seat.gunner: {
      const tank = scenery.tanks.find(({ id }) => id === ride.tankId);
      if (tank === undefined) {
        return null;
      }
      return ride.seat === Seat.driver
        ? driverViewpoint(world, tank, look, isAiming)
        : gunnerViewpoint(tank, look, isAiming);
    }
    case Seat.pilot: {
      const plane = scenery.planes.find(({ id }) => id === ride.planeId);
      return plane === undefined ? null : pilotViewpoint(world, plane, look, isAiming);
    }
    case Seat.flak: {
      const eyes = eyesOf({ feet: flakGunnerFeet(ride.place, look.yaw), isCrouched: false });
      return isAiming ? { eyes, ...look, degrees: FLAK_DEGREES } : { eyes, ...look };
    }
  }
}
