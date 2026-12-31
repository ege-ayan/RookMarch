import { Team } from "@rookmarch/shared/team";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { describe, expect, it } from "vitest";

import { hudVehicle } from "#/hud/hud-state.ts";

function driven(kind: TankKind, change: { speed?: number; turretYaw?: number } = {}): ReturnType<typeof hudVehicle> {
  const tank = { ...parkedTank([0, 0, 0], 0, { kind, make: Team.allies }), ...change };
  const pose = { ...tank, id: 3, health: 100, driverId: 1, gunnerId: null, isFused: false, team: Team.allies };
  return hudVehicle({ seat: Seat.driver, tankId: 3, tank }, { tanks: [pose], planes: [], guns: [] });
}

describe("the instruments of a driver", () => {
  it("tell how fast a tank goes, backwards too", () => {
    expect(driven(TankKind.medium, { speed: 5 }).drive?.speed).toBe(18);
    expect(driven(TankKind.medium, { speed: -2.5 }).drive?.speed).toBe(9);
  });

  it("tell which way the turret points, clockwise from the front of the hull", () => {
    expect(driven(TankKind.medium, { turretYaw: Math.PI / 2 }).drive?.turret).toBe(-90);
    expect(driven(TankKind.medium, { turretYaw: Math.PI * 1.5 }).drive?.turret).toBe(90);
  });

  it("have no turret in a car", () => {
    expect(driven(TankKind.car).drive).toEqual({ speed: 0, turret: null });
  });
});
