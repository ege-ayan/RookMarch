import { describe, expect, it } from "vitest";

import { Team } from "#/team.ts";
import { seatInReach } from "#/vehicles/boarding.ts";
import { GUN_TRAITS, GunKind, gunLook, gunnerEyes } from "#/vehicles/fixed-gun.ts";
import { Seat } from "#/vehicles/seats.ts";
import { parkedTank } from "#/vehicles/tank.ts";

describe("a fixed gun", () => {
  it("turns only as far as its kind allows, either side of where it faces", () => {
    const nest = { kind: GunKind.machineGun, yaw: 3 };
    const { arc, reach } = GUN_TRAITS[GunKind.machineGun];
    expect(gunLook(nest, { yaw: 2.4, pitch: 0 })).toEqual({ yaw: 2.4, pitch: 0 });
    // Over the seam between half a turn to the left and to the right.
    const turned = gunLook(nest, { yaw: -1.5, pitch: 1 });
    expect(turned.yaw).toBeCloseTo(3 + (arc ?? 0) - Math.PI * 2, 5);
    expect(turned.pitch).toBe(reach.up);
    expect(gunLook({ kind: GunKind.flak, yaw: 3 }, { yaw: 0, pitch: 1.4 })).toEqual({ yaw: 0, pitch: 1.4 });
  });

  it("has its gunner look over its shield when it points down", () => {
    for (const kind of [GunKind.flak, GunKind.heavy]) {
      const { mount, reach } = GUN_TRAITS[kind];
      const [, height, z] = gunnerEyes(kind, [0, 0, 0], { yaw: 0, pitch: reach.down });
      // Shields stand up to 0.8 m ahead and reach a quarter of a metre above the barrel.
      expect(height + Math.tan(reach.down) * (z + 0.8)).toBeGreaterThan(mount + 0.3);
    }
    const level = gunnerEyes(GunKind.flak, [0, 0, 0], { yaw: 0, pitch: 0 });
    expect(gunnerEyes(GunKind.flak, [0, 0, 0], { yaw: 0, pitch: 1 })).toEqual(level);
  });
});

describe("a seat in reach", () => {
  const crew = { driverId: null, gunnerId: null };
  const tank = { ...parkedTank([20, 5, 20], 0), ...crew, id: 4, make: Team.axis, health: 900, isFused: false };
  const reachOf = (changes: Partial<typeof tank> & { team: Team | null }) => {
    return seatInReach(Team.allies, [22, 5, 20], { tanks: [{ ...tank, ...changes }], planes: [], guns: [] });
  };

  it("is that of an own or an abandoned tank, but not of one that the enemy holds or that is about to blow up", () => {
    const berth = { seat: Seat.driver, tankId: 4 };
    expect(reachOf({ team: Team.allies })).toEqual(berth);
    expect(reachOf({ team: null })).toEqual(berth);
    expect(reachOf({ team: Team.axis })).toBeNull();
    expect(reachOf({ team: null, isFused: true })).toBeNull();
    expect(reachOf({ team: null, health: 0 })).toBeNull();
  });

  it("is that of any gun without a gunner, whoever set it up", () => {
    const gun = { id: 1, kind: GunKind.machineGun, make: Team.axis, place: [21, 5, 20] as const, yaw: 0 };
    const at = (gunnerId: number | null, health = 1) => {
      return seatInReach(Team.allies, [22, 5, 20], { tanks: [], planes: [], guns: [{ ...gun, gunnerId, health }] });
    };
    expect(at(null)).toEqual({ seat: Seat.gun, gunId: 1 });
    expect(at(3)).toBeNull();
    expect(at(null, 0)).toBeNull();
  });
});
