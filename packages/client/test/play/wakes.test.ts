import type { PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import { Team } from "@rookmarch/shared/team";
import { ALL_SOUND } from "@rookmarch/shared/vehicles/plane-faults";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { DUST } from "#/play/burst-looks.ts";
import { tipVapour, trackDust } from "#/play/wakes.ts";

const FRAME = 1 / 60;
const TANK: TankPose = {
  ...{ id: 1, kind: TankKind.medium, make: Team.allies, team: Team.allies, place: [10.25, 1, 10.25], yaw: 0, pitch: 0 },
  ...{
    roll: 0,
    turretYaw: 0,
    gunPitch: 0,
    health: 100,
    driverId: 1,
    gunnerId: null,
    speed: 8,
    turn: 0,
    isFused: false,
  },
};
const PLANE: PlanePose = {
  ...{ id: 1, kind: PlaneKind.fighter, make: Team.allies, team: Team.allies, place: [50, 40, 50], yaw: 0, pitch: 0 },
  ...{ roll: 1, health: 100, pilotId: 1, faults: ALL_SOUND },
};

describe("the dust behind a tank", () => {
  const world = new VoxelWorld();
  world.fill({ from: [15, 1, 15], to: [25, 2, 25] }, Material.sand);

  it("has the colour of the ground, and comes from behind both tracks", () => {
    const bursts = trackDust(world, TANK);
    expect(bursts.map(({ color }) => color)).toEqual([DUST[Material.sand], DUST[Material.sand]]);
    for (const { place } of bursts) {
      expect(place[2]).toBeGreaterThan(TANK.place[2] + 2);
    }
  });

  it("is not there when it stands, or is off the ground", () => {
    expect(trackDust(world, { ...TANK, speed: 0 })).toEqual([]);
    expect(trackDust(world, { ...TANK, place: [10.25, 6, 10.25] })).toEqual([]);
  });
});

describe("the mist at wing tips", () => {
  it("is drawn in a hard turn only", () => {
    const next: PlanePose = { ...PLANE, place: [50, 40, 49] };
    expect(tipVapour(next, PLANE, FRAME)).toEqual([]);
    expect(tipVapour({ ...next, yaw: 0.8 * FRAME }, PLANE, FRAME).length).toBeGreaterThan(1);
  });

  it("is not drawn across a gap that nobody has flown", () => {
    expect(tipVapour({ ...PLANE, place: [90, 40, 50], yaw: 1 }, PLANE, FRAME)).toEqual([]);
  });
});
