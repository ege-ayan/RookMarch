import type { Position } from "@rookmarch/shared/movement/collision";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { TEAMS } from "@rookmarch/shared/team";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { TANK_KINDS } from "@rookmarch/shared/vehicles/tank-kinds";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { beamsOf } from "#/night/beams.ts";
import { NOTHING_SHOWN } from "#/play/scenery.ts";
import { headlampsOf } from "#/scene/headlamps.ts";
import { TankSprings } from "#/scene/tanks/tank-springs.ts";

const HERE: Position = [100, 5, 100];
const TYPES = TEAMS.flatMap((make) => TANK_KINDS.map((kind) => ({ kind, make })));

function tankOf(type: (typeof TYPES)[number], driverId: number | null = 1): TankPose {
  return {
    ...parkedTank(HERE, 0, type),
    team: type.make,
    driverId,
    gunnerId: null,
    isFused: false,
    id: 0,
    health: 100,
  };
}

describe("the lamps of vehicles", () => {
  it.each(TYPES)("sit at the front of vehicle $kind of team $make, and shine onto the road", (type) => {
    const { lamps, towards } = headlampsOf(tankOf(type), { lift: 0, pitch: 0, roll: 0 });
    expect(lamps.length).toBeGreaterThan(0);
    for (const [x, y, z] of lamps) {
      expect(z).toBeLessThan(HERE[2] - 0.5);
      expect(Math.abs(x - HERE[0])).toBeLessThan(2);
      expect(y).toBeGreaterThan(HERE[1] + 0.4);
      expect(y).toBeLessThan(HERE[1] + 2.8);
    }
    expect(towards[2]).toBeLessThan(-0.9);
    expect(towards[1]).toBeLessThan(0);
  });

  it("shine while their driver wants them to, and not through walls", () => {
    const [type = { kind: 0, make: 0 }] = TYPES;
    const lit = (isLit: boolean, world: VoxelWorld, driverId: number | null = 1): ReturnType<typeof beamsOf> => {
      const scenery = { ...NOTHING_SHOWN, tanks: [tankOf(type, driverId)] };
      return beamsOf(world, HERE, { ...scenery, self: { id: 1, isLit }, springs: new TankSprings() });
    };
    const open = new VoxelWorld();
    expect(lit(false, open)).toEqual([]);
    expect(lit(true, open, null)).toEqual([]);
    expect(lit(true, open)).toMatchObject([{ isOwn: true }]);
    const walled = new VoxelWorld();
    walled.fill({ from: [150, 0, 170], to: [250, 40, 172] }, Material.brick);
    expect(lit(true, walled)[0]?.freeMetres).toBeLessThan(15);
  });
});
