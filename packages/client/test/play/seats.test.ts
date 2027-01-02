import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import { loaded } from "@rookmarch/shared/combat/firearm";
import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { freshSoldier } from "@rookmarch/shared/combat/soldier";
import { Team } from "@rookmarch/shared/team";
import type { Ride } from "@rookmarch/shared/vehicles/actor";
import { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { launchedPlane } from "@rookmarch/shared/vehicles/plane";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { LastVehicle } from "#/play/last-vehicle.ts";
import { noseMark } from "#/play/plane-sight.ts";
import { NOTHING_SHOWN } from "#/play/scenery.ts";
import { seatViewpoint } from "#/play/seat-view.ts";
import { aimFrom, driverViewpoint, gunMark } from "#/play/tank-sight.ts";

import { shownPlane, shownTank } from "../fixtures/shown.ts";

const GROUND = 5;
const world = new VoxelWorld();
world.fill({ from: [0, 0, 0], to: [600, 10, 600] }, Material.soil);
// A wall 60 m ahead of where the vehicles stand.
world.fill({ from: [180, 10, 278], to: [220, 40, 280] }, Material.brick);

const AHEAD = { yaw: 0, pitch: 0 };
const ID = 9;
const tank = shownTank(1, [100, GROUND, 200], { driverId: ID });
const jeep = shownTank(2, [100, GROUND, 200], { kind: TankKind.car });
const plane = shownPlane(3, [100, 60, 250], { pilotId: ID });
const scenery = { ...NOTHING_SHOWN, tanks: [tank], planes: [plane] };

const view = (ride: Ride, isAiming: boolean) => seatViewpoint(world, ride, scenery, { look: AHEAD, isAiming });
const driving: Ride = { seat: Seat.driver, tankId: 1, tank: parkedTank(tank.place, 0) };
const gunning: Ride = {
  ...{ seat: Seat.gunner, tankId: 1, weapon: Weapon.machineGun },
  machineGun: loaded(ARSENAL[Weapon.machineGun]),
};
const flying: Ride = { seat: Seat.pilot, planeId: 3, plane: launchedPlane(plane.place, 0) };
const manning: Ride = {
  ...{ seat: Seat.gun, gunId: 4, kind: GunKind.machineGun, place: [100, GROUND, 200], yaw: 0 },
  gun: loaded(ARSENAL[Weapon.machineGun]),
};

describe("the view from a seat", () => {
  it("is magnified for whoever aims, in every seat", () => {
    for (const ride of [driving, gunning, flying, manning]) {
      expect(view(ride, false)?.degrees).toBeUndefined();
      expect(view(ride, true)?.degrees).toBeLessThan(40);
    }
  });

  it("is from behind a tank, and through its sight while aiming", () => {
    expect(view(driving, false)?.eyes[2]).toBeGreaterThan(205);
    expect(view(driving, true)?.eyes[2]).toBeLessThan(201);
  });

  it("is over the wheel of a car for whoever aims", () => {
    expect(driverViewpoint(world, jeep, AHEAD, false).eyes[2]).toBeGreaterThan(203);
    const aiming = driverViewpoint(world, jeep, AHEAD, true);
    expect(Math.hypot(aiming.eyes[0] - 100, aiming.eyes[2] - 200)).toBeLessThan(2);
    expect(aiming.degrees).toBeUndefined();
  });

  it("is not there before the vehicle is", () => {
    for (const ride of [driving, gunning, flying]) {
      expect(seatViewpoint(world, ride, NOTHING_SHOWN, { look: AHEAD, isAiming: false })).toBeNull();
    }
    expect(seatViewpoint(world, manning, NOTHING_SHOWN, { look: AHEAD, isAiming: false })).not.toBeNull();
  });
});

describe("the gun of a tank", () => {
  const viewpoint = driverViewpoint(world, tank, AHEAD, false);

  it("is raised a little against the fall of the shell, and hits what the driver looks at", () => {
    const aim = aimFrom(world, scenery, ID, { tank, viewpoint });
    expect(Math.abs(aim.yaw)).toBeLessThan(0.05);
    const mark = gunMark(world, scenery, ID, { ...tank, turretYaw: aim.yaw, gunPitch: aim.pitch });
    expect(mark?.[2]).toBeCloseTo(140, 0);
    expect(Math.abs((mark?.[1] ?? 0) - viewpoint.eyes[1])).toBeLessThan(0.5);
  });

  it("is marked far away when it points into the sky", () => {
    const mark = gunMark(world, scenery, ID, { ...tank, gunPitch: 0.3 });
    expect(Math.hypot((mark?.[0] ?? 0) - 100, (mark?.[2] ?? 0) - 200)).toBeGreaterThan(200);
  });

  it("is missing in a car, whose driver just looks there", () => {
    expect(aimFrom(world, scenery, ID, { tank: jeep, viewpoint })).toEqual(AHEAD);
    expect(gunMark(world, scenery, ID, jeep)).toBeNull();
  });
});

describe("the guns of an aircraft", () => {
  it("are marked where they hit something, or else far ahead", () => {
    expect(noseMark(world, scenery, ID, plane)[2]).toBeCloseTo(250 - 320);
    const low = { ...plane, place: [100, 8, 200] as const };
    expect(noseMark(world, NOTHING_SHOWN, ID, low)[2]).toBeCloseTo(140, 0);
  });
});

describe("the vehicle that somebody has died in", () => {
  const alive = freshSoldier([100, GROUND, 200], PRESETS[Trade.rifleman][Team.allies]);
  const dead = { ...alive, isAlive: false };

  function afterDeath(ride: Ride, then: typeof scenery): ReturnType<LastVehicle["viewpoint"]> {
    const last = new LastVehicle();
    last.watch({ soldier: alive, ride }, scenery);
    last.watch({ soldier: dead, ride: null }, then);
    return last.viewpoint(world, AHEAD);
  }

  it("is watched when it is a wreck", () => {
    expect(afterDeath(driving, scenery)).toBeNull();
    expect(afterDeath(driving, { ...scenery, tanks: [{ ...tank, health: 0 }] })).not.toBeNull();
    expect(afterDeath(gunning, { ...scenery, tanks: [{ ...tank, health: 0 }] })).not.toBeNull();
  });

  it("is watched where it was when nothing is left of an aircraft", () => {
    expect(afterDeath(flying, { ...scenery, planes: [] })).not.toBeNull();
  });

  it("is none for whoever was on foot", () => {
    const last = new LastVehicle();
    last.watch({ soldier: alive, ride: null }, scenery);
    last.watch({ soldier: dead, ride: null }, scenery);
    expect(last.viewpoint(world, AHEAD)).toBeNull();
  });
});
