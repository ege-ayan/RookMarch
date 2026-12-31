import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { NO_FAULTS } from "@rookmarch/shared/vehicles/tank-faults";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { describe, expect, it } from "vitest";

import { Traffic } from "#/bots/traffic.ts";

const OPEN_FIELD = { isStraight: () => true };
/** Everything beside the way is a wall. */
const LANE = { isStraight: (_: unknown, [x]: readonly [number, number, number]) => Math.abs(x) < 0.5 };

function tankAt(id: number, x: number, z: number, yaw = 0): TankPose {
  return {
    ...{ id, kind: TankKind.medium, make: Team.allies, team: Team.allies, place: [x, 10, z], yaw },
    ...{ pitch: 0, roll: 0, turretYaw: 0, gunPitch: 0, speed: 0, turn: 0, health: 100, faults: NO_FAULTS },
    ...{ driverId: id, gunnerId: null, isFused: false },
  };
}

const NORTH = { yaw: 0, metres: 20 };

describe("a driver among others", () => {
  it("keeps to the way while nobody is on it", () => {
    const traffic = new Traffic(OPEN_FIELD);
    const others = [tankAt(1, 6, -8), tankAt(2, 0, 9), tankAt(3, 0, -40)];
    expect(traffic.clearYaw(tankAt(0, 0, 0), others, NORTH)).toBe(0);
  });

  it("passes whoever comes towards it on its own right, as the other does", () => {
    const [own, other] = [tankAt(0, 0, 0), tankAt(1, 0, -10, Math.PI)];
    expect(new Traffic(OPEN_FIELD).clearYaw(own, [other], NORTH)).toBeLessThan(0);
    const south = { yaw: Math.PI, metres: 20 };
    expect(new Traffic(OPEN_FIELD).clearYaw(other, [own], south)).toBeLessThan(Math.PI);
  });

  it("knows when there is no way past, and whether it can make room", () => {
    const traffic = new Traffic(LANE);
    const [own, ahead, behind] = [tankAt(0, 0, 0), tankAt(1, 0, -8), tankAt(2, 0, 8)];
    expect(traffic.clearYaw(own, [ahead], NORTH)).toBeNull();
    expect(traffic.isRearBlocked(own, [ahead])).toBe(false);
    expect(traffic.isRearBlocked(own, [ahead, behind])).toBe(true);
  });

  it("goes around the place where it got stuck, for a while", () => {
    const traffic = new Traffic(OPEN_FIELD);
    const own = tankAt(0, 0, 0);
    traffic.snagged(own, 0, 100);
    expect(traffic.clearYaw(own, [], NORTH)).not.toBe(0);
    traffic.forget(100 + TICKS_PER_SECOND * 60);
    expect(traffic.clearYaw(own, [], NORTH)).toBe(0);
  });
});
