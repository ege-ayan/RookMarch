import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlanePose, PlayerPose, TankPose } from "@rookmarch/shared/protocol/poses";
import { TEAMS } from "@rookmarch/shared/team";
import { ALL_SOUND, PlanePart, STUB_METRES } from "@rookmarch/shared/vehicles/plane-faults";
import { PLANE_KINDS } from "@rookmarch/shared/vehicles/plane-kinds";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { TANK_KINDS } from "@rookmarch/shared/vehicles/tank-kinds";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { beamsOf, planeMarkers } from "#/night/beams.ts";
import { NOTHING_SHOWN } from "#/play/scenery.ts";
import { headlampsOf, landingLightOf } from "#/scene/headlamps.ts";
import { TankSprings } from "#/scene/tanks/tank-springs.ts";

const HERE: Position = [100, 5, 100];
const ALONE = { self: { id: 1, isLit: true, torch: null }, springs: new TankSprings(), torchOf: () => null } as const;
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
      return beamsOf(world, HERE, { ...scenery, ...ALONE, self: { ...ALONE.self, isLit } });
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

describe("the lights of aircraft", () => {
  const planes = TEAMS.flatMap((make) => PLANE_KINDS.map((kind) => ({ kind, make })));

  it.each(planes)("are where aircraft $kind of team $make has them, with one landing light on the left", (type) => {
    const plane = planeOf(type);
    const { lamps, towards } = landingLightOf(plane) ?? { lamps: [], towards: HERE };
    expect(lamps).toHaveLength(1);
    expect(lamps[0]?.[0]).toBeLessThan(HERE[0] - 0.8);
    expect(towards[2]).toBeLessThan(-0.9);
    const [port, starboard, stern] = planeMarkers({ ...NOTHING_SHOWN, planes: [plane], self: ALONE.self });
    expect(port?.place[0]).toBeLessThan(HERE[0] - 4);
    expect(port?.color.r).toBeGreaterThan(port?.color.g ?? 1);
    expect(starboard?.place[0]).toBeGreaterThan(HERE[0] + 4);
    expect(starboard?.color.g).toBeGreaterThan(starboard?.color.r ?? 1);
    expect(stern?.place[2]).toBeGreaterThan(HERE[2] + 4);
    expect(stern?.towards[2]).toBeGreaterThan(0.9);
  });

  it.each(planes)("goes out on aircraft $kind of team $make once the wing that carries it is gone", (type) => {
    const plane = planeOf(type);
    const [lamp = HERE] = landingLightOf(plane)?.lamps ?? [];
    const isOnStub = HERE[0] - lamp[0] <= STUB_METRES;
    const lightsWithout = (wing: typeof PlanePart.leftWing | typeof PlanePart.rightWing) => {
      const torn = { ...plane, faults: { ...ALL_SOUND, [wing]: true } };
      return beamsOf(new VoxelWorld(), HERE, { ...NOTHING_SHOWN, ...ALONE, planes: [torn] });
    };
    expect(lightsWithout(PlanePart.leftWing)).toHaveLength(isOnStub ? 1 : 0);
    expect(lightsWithout(PlanePart.rightWing)).toHaveLength(1);
  });

  it("are out together with its landing light", () => {
    const [type = { kind: 0, make: 0 }] = planes;
    const self = { ...ALONE.self, isLit: false };
    expect(planeMarkers({ ...NOTHING_SHOWN, planes: [planeOf(type)], self })).toEqual([]);
  });
});

describe("a torch", () => {
  it("shines from where its bearer is seen to hold it", () => {
    const scenery = { ...NOTHING_SHOWN, poses: [litPose(2)] };
    const [beam] = beamsOf(new VoxelWorld(), HERE, { ...scenery, ...ALONE, torchOf: () => [0.1, 1.3, -0.9] });
    expect(beam?.lamps[0]?.map((at, axis) => at - (HERE[axis] ?? 0))).toEqual([
      expect.closeTo(0.1),
      expect.closeTo(1.3),
      expect.closeTo(-0.9),
    ]);
  });

  it("does not light up what is behind the wall that a weapon sticks into", () => {
    const world = new VoxelWorld();
    world.fill({ from: [150, 0, 198], to: [250, 40, 199] }, Material.brick);
    const eyes: Position = [HERE[0], HERE[1] + 1.6, HERE[2]];
    const torch = { lamp: [eyes[0], eyes[1], eyes[2] - 1.4] as const, eyes, yaw: 0, pitch: 0 };
    const [beam] = beamsOf(world, eyes, { ...NOTHING_SHOWN, ...ALONE, self: { ...ALONE.self, torch } });
    expect(beam?.isOwn).toBe(true);
    expect(beam?.lamps[0]?.[2]).toBeGreaterThan(99.5);
    expect(beam?.freeMetres).toBeLessThan(1);
  });
});

function planeOf({ kind, make }: Pick<PlanePose, "kind" | "make">): PlanePose {
  const still = { yaw: 0, pitch: 0, roll: 0 };
  return { id: 0, kind, make, team: make, pilotId: 1, health: 100, faults: ALL_SOUND, place: HERE, ...still };
}

function litPose(id: number): PlayerPose {
  return {
    ...{ id, feet: HERE, yaw: 0, pitch: 0, lean: 0, weapon: Weapon.garand },
    ...{ isCrouched: false, isProne: false, isAiming: false, isAlive: true, isReloading: false, isParachuting: false },
    ...{ isMarked: false, isDown: false, isClimbing: false, isLit: true, isSwimming: false },
  };
}
