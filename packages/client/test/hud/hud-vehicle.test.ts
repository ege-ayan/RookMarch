import { Team } from "@rookmarch/shared/team";
import { launchedPlane } from "@rookmarch/shared/vehicles/plane";
import { ALL_SOUND, PlanePart } from "@rookmarch/shared/vehicles/plane-faults";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { describe, expect, it } from "vitest";

import { Alarm, hudFlight, hudVehicle } from "#/hud/hud-state.ts";
import { planeFaultText } from "#/hud/plane-fault-text.ts";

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

describe("what a pilot is told", () => {
  it("is what is broken, and how long an engine without oil still runs", () => {
    const broken = { ...ALL_SOUND, [PlanePart.leftWing]: true, [PlanePart.engine]: true };
    const level = { isSinking: false, isInCockpit: false };
    const { faults } = hudFlight({ ...plane, faults: broken, oil: 90 }, level);
    expect(faults.map(({ fault, seconds }) => planeFaultText(fault, seconds))).toEqual([
      "Left wing gone",
      "Losing oil 2",
    ]);
    expect(planeFaultText(PlanePart.engine, 0)).toBe("Engine dead");
  });

  const plane = launchedPlane([128, 14, 128], 0);
  const sinking = { isSinking: true, isInCockpit: false };

  it("is that they are shot down, rather than to pull up, which they cannot do any more", () => {
    expect(hudFlight(plane, sinking)).toMatchObject({ alarm: Alarm.pullUp, isLost: false });
    expect(hudFlight({ ...plane, isLost: true }, sinking)).toMatchObject({
      ...{ alarm: Alarm.goingDown, isLost: true, canBailOut: true },
    });
  });
});
