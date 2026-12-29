import { eyesOf } from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { Team } from "@rookmarch/shared/team";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { driverFeet, gunnerFeet } from "@rookmarch/shared/vehicles/turret";
import { describe, expect, it } from "vitest";

import type { Mount } from "#/scene/soldiers/mount.ts";
import { driverMount, gunnerMount } from "#/scene/tanks/crew-holds.ts";

/** From the eyes to a fist at the end of a stretched arm, in metres. */
const REACH = 1.05;
const TEAMS = [Team.allies, Team.axis, Team.comintern] as const;

describe.each(TEAMS)("the crew of the car of team %i", (make) => {
  it.each([0, 2.1])("has its hands in reach when it faces %f", (yaw) => {
    const car = carOf(make, yaw);
    expect(farthest(driverMount(car), driverFeet(car))).toBeLessThan(REACH);
    expect(farthest(gunnerMount(car, { yaw, pitch: 0 }), gunnerFeet(car))).toBeLessThan(REACH);
  });

  it("holds the wheel with both hands side by side", () => {
    const [left, right] = driverMount(carOf(make, 0)).hands;
    expect(left[0]).toBeLessThan(right[0]);
    expect(left[1]).toBeCloseTo(right[1]);
    expect(left[2]).toBeCloseTo(right[2]);
  });
});

function carOf(make: Team, yaw: number): TankPose {
  return {
    id: 0,
    kind: TankKind.car,
    make,
    team: make,
    place: [100, 5, 100],
    yaw,
    pitch: 0,
    roll: 0,
    turretYaw: 0,
    gunPitch: 0,
    speed: 0,
    turn: 0,
    health: 100,
    driverId: 1,
    gunnerId: 2,
    isFused: false,
  };
}

function farthest({ hands }: Mount, feet: Position | null): number {
  const [x, y, z] = eyesOf({ feet: feet ?? [0, 0, 0], isCrouched: false });
  return Math.max(...hands.map((hand) => Math.hypot(hand[0] - x, hand[1] - y, hand[2] - z)));
}
