import { describe, expect, it } from "vitest";

import type { GunPose, TankPose } from "#/protocol/poses.ts";
import { Team } from "#/team.ts";
import { type Arrival, arrivalIn, isArrivalIn } from "#/vehicles/arrival.ts";
import { PatientType, patientInReach, seatInReach } from "#/vehicles/boarding.ts";
import { GUN_TRAITS, GunKind } from "#/vehicles/fixed-gun.ts";
import { PlaneKind } from "#/vehicles/plane-kinds.ts";
import { type Berth, isSameBerth, Seat, VehicleKind } from "#/vehicles/seats.ts";
import { parkedTank } from "#/vehicles/tank.ts";
import { TankKind } from "#/vehicles/tank-kinds.ts";
import { tankTraits } from "#/vehicles/tank-traits.ts";
import { isSameModel, planeModel, tankModel } from "#/vehicles/vehicle-model.ts";

const SHERMAN = { kind: TankKind.medium, make: Team.allies } as const;
const WHOLE = tankTraits(SHERMAN).health;
const tank: TankPose = {
  ...parkedTank([0, 0, 0], 0, SHERMAN),
  ...{ id: 7, team: Team.allies, health: WHOLE, driverId: null, gunnerId: null, isFused: false },
};
const gun: GunPose = {
  ...{ id: 4, kind: GunKind.machineGun, make: Team.axis, place: [10, 0, 0], yaw: 0, gunnerId: null },
  health: GUN_TRAITS[GunKind.machineGun].health,
};
const BESIDE_TANK = [2.5, 0, 0] as const;
const BESIDE_GUN = [10, 0, 1.5] as const;

const seatIn = (change: Partial<TankPose>, team: Team = Team.allies): Berth | null =>
  seatInReach(team, BESIDE_TANK, { tanks: [{ ...tank, ...change }], planes: [], guns: [] });
const seatAt = (change: Partial<GunPose>): Berth | null =>
  seatInReach(Team.allies, BESIDE_GUN, { tanks: [], planes: [], guns: [{ ...gun, ...change }] });

describe("a free seat", () => {
  it("is first that of the driver, and then that of the gunner", () => {
    expect(seatIn({})).toEqual({ seat: Seat.driver, tankId: 7 });
    expect(seatIn({ driverId: 1 })).toEqual({ seat: Seat.gunner, tankId: 7 });
    expect(seatIn({ driverId: 1, gunnerId: 2 })).toBeNull();
  });

  it("is not in a wreck, in one that is about to blow up, or in one of the enemy", () => {
    expect(seatIn({ health: 0 })).toBeNull();
    expect(seatIn({ isFused: true })).toBeNull();
    expect(seatIn({}, Team.axis)).toBeNull();
    expect(seatIn({ team: null }, Team.axis)).not.toBeNull();
  });

  it("is at a gun that works and that nobody mans, whoever has built it", () => {
    expect(seatAt({})).toEqual({ seat: Seat.gun, gunId: 4 });
    expect(seatAt({ gunnerId: 3 })).toBeNull();
    expect(seatAt({ health: 0 })).toBeNull();
  });

  it("is the nearest of all, and never far away", () => {
    const all = { tanks: [tank], planes: [], guns: [{ ...gun, place: [4.5, 0, 0] as const }] };
    expect(seatInReach(Team.allies, [3.9, 0, 0], all)).toEqual({ seat: Seat.gun, gunId: 4 });
    expect(seatInReach(Team.allies, [30, 0, 0], all)).toBeNull();
  });
});

describe("what a repair kit mends", () => {
  const near = (feet: readonly [number, number, number], tanks: TankPose[], guns: GunPose[]) =>
    patientInReach(Team.allies, feet, { tanks, planes: [], guns });

  it("is a damaged tank, but neither a whole one nor a wreck", () => {
    expect(near(BESIDE_TANK, [{ ...tank, health: WHOLE - 1 }], [])).toEqual({ type: PatientType.tank, id: 7 });
    expect(near(BESIDE_TANK, [tank], [])).toBeNull();
    expect(near(BESIDE_TANK, [{ ...tank, health: 0 }], [])).toBeNull();
  });

  it("is a broken gun, too", () => {
    expect(near(BESIDE_GUN, [], [{ ...gun, health: 0 }])).toEqual({ type: PatientType.gun, id: 4 });
    expect(near(BESIDE_GUN, [], [gun])).toBeNull();
  });
});

describe("seats and models", () => {
  it("are the same only in the same vehicle", () => {
    const berths: (Berth | null)[] = [
      null,
      { seat: Seat.driver, tankId: 1 },
      { seat: Seat.gunner, tankId: 1 },
      { seat: Seat.driver, tankId: 2 },
      { seat: Seat.pilot, planeId: 1 },
      { seat: Seat.gun, gunId: 1 },
    ];
    for (const [index, one] of berths.entries()) {
      expect(berths.map((other) => isSameBerth(one, other))).toEqual(berths.map((_, other) => other === index));
    }
  });

  it("tell whether somebody comes in one of them", () => {
    const [sherman, mustang] = [tankModel(SHERMAN), planeModel({ kind: PlaneKind.fighter, make: Team.allies })];
    expect(arrivalIn(sherman)).toEqual({ type: VehicleKind.tank, kind: TankKind.medium });
    expect(arrivalIn(mustang)).toEqual({ type: VehicleKind.plane, kind: PlaneKind.fighter });
    const onFoot: Arrival = null;
    expect(isArrivalIn(sherman, arrivalIn(sherman))).toBe(true);
    expect(isArrivalIn(sherman, arrivalIn(mustang))).toBe(false);
    expect(isArrivalIn(sherman, onFoot)).toBe(false);
    expect(isSameModel(sherman, tankModel(SHERMAN))).toBe(true);
    expect(isSameModel(sherman, mustang)).toBe(false);
  });
});
