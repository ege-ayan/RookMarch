import type { Position } from "@rookmarch/shared/movement/collision";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { Team } from "@rookmarch/shared/team";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { Vector3 } from "three";

import { type Grips, handsOn, type Mount, type Seat } from "../soldiers/mount.ts";
import type { Sway } from "./suspension.ts";
import { type GunnerLook, TankRig } from "./tank-rig.ts";

type CarHolds = {
  /** The steering wheel or the handlebar, in voxels of the hull. */
  wheel: Grips;
  driver: Omit<Seat, "yaw">;
  /** In voxels of the gun. */
  gun: Grips;
  /** Null for whoever stands behind the gun. */
  gunner: Omit<Seat, "yaw"> | null;
};

const CARS: Readonly<Record<Team, CarHolds>> = {
  [Team.allies]: {
    wheel: [
      [-5.7, 10.4, -2.6],
      [-2.3, 10.4, -2.6],
    ],
    driver: { lean: 0.12, legs: { thigh: 1.5, knee: 0.75, spread: 0.1 } },
    gun: [
      [-0.6, 0, 4.6],
      [0.6, 0, 4.6],
    ],
    gunner: null,
  },
  [Team.axis]: {
    wheel: [
      [-6.7, 10.7, -4.2],
      [-1.3, 10.7, -4.2],
    ],
    driver: { lean: 0.3, legs: { thigh: 1.15, knee: 1.5, spread: 0.3 } },
    // The left hand steadies the butt from below.
    gun: [
      [-0.5, -1.1, 3.8],
      [0.2, -1.6, 2.1],
    ],
    gunner: { lean: 0.1, legs: { thigh: 1.6, knee: 0.06, spread: 0.02 } },
  },
  [Team.comintern]: {
    wheel: [
      [-5.7, 13, -8.2],
      [-2.3, 13, -8.2],
    ],
    driver: { lean: 0.16, legs: { thigh: 1.45, knee: 1, spread: 0.12 } },
    gun: [
      [-2.6, 0.3, 4.9],
      [2.6, 0.3, 4.9],
    ],
    gunner: null,
  },
};
/** Those of the machine gun over the hatch of a tank, in its voxels. */
const HATCH: Grips = [
  [-0.4, -2.7, -4.2],
  [0.2, -2.8, -1.6],
];

const AT_REST: Sway = { lift: 0, pitch: 0, roll: 0 };
/** From the feet of somebody to where they rest on the vehicle, in metres. */
const SEAT_HEIGHT = 0.8;
/** Posed for each of them in turn. */
const rig = new TankRig();

/** How whoever drives a car sits at its wheel. */
export function driverMount(tank: TankPose, sway: Sway): Mount {
  const { wheel, driver } = CARS[tank.make];
  const { hull } = rig.pose({ tank, gunner: null }, 0, sway);
  return { hands: handsOn(hull, wheel), seat: swayed(driver, tank, sway) };
}

/** How whoever looks that way has hold of the machine gun of a tank or a car. */
export function gunnerMount(tank: TankPose, gunner: GunnerLook, sway: Sway): Mount {
  const { gun, machineGun } = rig.pose({ tank, gunner }, 0, sway);
  if (tank.kind !== TankKind.car) {
    return { hands: handsOn(machineGun, HATCH), seat: null };
  }
  const car = CARS[tank.make];
  return { hands: handsOn(gun, car.gun), seat: car.gunner === null ? null : swayed(car.gunner, tank, sway) };
}

/** Where the springs carry somebody in a vehicle whose feet would be there if it stood still. */
export function carried([x, y, z]: Position, tank: TankPose, sway: Sway): Position {
  const place = new Vector3(x, y + SEAT_HEIGHT, z);
  rig.pose({ tank, gunner: null }, 0, AT_REST).hull.worldToLocal(place);
  rig.pose({ tank, gunner: null }, 0, sway).hull.localToWorld(place);
  return [place.x, place.y - SEAT_HEIGHT, place.z];
}

/** Whoever sits leans back with the seat when the nose goes up. */
function swayed(seat: Omit<Seat, "yaw">, { yaw }: TankPose, { pitch }: Sway): Seat {
  return { ...seat, yaw, lean: seat.lean - pitch };
}
