import type { Position } from "@rookmarch/shared/movement/collision";
import type { GunPose, PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import { TEAMS, type Team } from "@rookmarch/shared/team";
import { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { ALL_SOUND } from "@rookmarch/shared/vehicles/plane-faults";
import { PLANE_KINDS } from "@rookmarch/shared/vehicles/plane-kinds";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { TANK_KINDS, TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { describe, expect, it } from "vitest";

import { fixedMuzzles, gunnersMuzzles, mainGunMuzzles, planeMuzzles } from "#/scene/muzzles.ts";
import { PLANE_MODELS } from "#/scene/planes/plane-models.ts";
import { PLANE_VOXEL_METRES } from "#/scene/planes/plane-parts.ts";
import { cornersOf } from "#/scene/solid/box-model.ts";

const HERE: Position = [100, 5, 100];
const AT_REST = { lift: 0, pitch: 0, roll: 0 };

describe.each(TEAMS)("the guns of team %i", (make) => {
  it.each(TANK_KINDS)("end in front of a vehicle of kind %i, on both sides alike", (kind) => {
    const tank = tankOf(kind, make);
    const muzzles =
      kind === TankKind.car ? gunnersMuzzles(tank, { yaw: 0, pitch: 0 }, AT_REST) : mainGunMuzzles(tank, AT_REST);
    expect(muzzles.length).toBeGreaterThan(0);
    for (const [, y, z] of muzzles) {
      // The gun of the lorry stands over its back wheels.
      expect(z).toBeLessThan(HERE[2] + (kind === TankKind.car ? 0.5 : -2));
      expect(y).toBeGreaterThan(HERE[1] + 0.5);
    }
    const middle = muzzles.reduce((sum, [x]) => sum + x, 0) / muzzles.length;
    expect(Math.abs(middle - HERE[0])).toBeLessThan(kind === TankKind.car ? 1 : 0.4);
  });

  it.each(Object.values(GunKind))("end where a gun of kind %i on the ground points", (kind) => {
    const gun: GunPose = { id: 0, kind, make, place: HERE, yaw: 0, health: 100, gunnerId: 1 };
    const [ahead] = fixedMuzzles(gun, { yaw: 0, pitch: 0 });
    const [raised] = fixedMuzzles(gun, { yaw: 0, pitch: 0.5 });
    expect(ahead?.[2]).toBeLessThan(HERE[2] - 0.5);
    expect(raised?.[1]).toBeGreaterThan((ahead?.[1] ?? 0) + 0.2);
  });

  it.each(PLANE_KINDS)("lie on the skin of an aircraft of kind %i", (kind) => {
    const plane: PlanePose = {
      id: 0,
      kind,
      make,
      team: make,
      pilotId: 1,
      health: 100,
      faults: ALL_SOUND,
      place: [0, 0, 0],
      yaw: 0,
      pitch: 0,
      roll: 0,
    };
    for (const muzzle of planeMuzzles(plane)) {
      const isTouched = PLANE_MODELS[kind][make].airframe.some((solid) => {
        const corners = cornersOf(solid).map((corner) => corner.map((at) => at * PLANE_VOXEL_METRES));
        return [0, 1, 2].every((axis) => {
          const places = corners.map((corner) => corner[axis] ?? 0);
          const at = muzzle[axis] ?? 0;
          return at > Math.min(...places) - 0.12 && at < Math.max(...places) + 0.12;
        });
      });
      expect(isTouched, muzzle.join(" ")).toBe(true);
    }
  });
});

function tankOf(kind: TankKind, make: Team): TankPose {
  const crew = { team: make, driverId: 1, gunnerId: 2, isFused: false };
  return { ...parkedTank(HERE, 0, { kind, make }), ...crew, id: 0, health: 100 };
}
