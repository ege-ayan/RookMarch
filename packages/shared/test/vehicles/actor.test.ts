import { describe, expect, it } from "vitest";

import { ARSENAL, Weapon } from "#/combat/arsenal.ts";
import { loaded } from "#/combat/firearm.ts";
import { PRESETS, Trade } from "#/combat/loadouts.ts";
import { freshSoldier, idle } from "#/combat/soldier.ts";
import type { PlayerInput } from "#/movement/player.ts";
import { Team } from "#/team.ts";
import { type Actor, type Ride, stepActor } from "#/vehicles/actor.ts";
import { firstIron, GunKind } from "#/vehicles/fixed-gun.ts";
import { launchedPlane } from "#/vehicles/plane.ts";
import { isStillOn, PlanePart } from "#/vehicles/plane-faults.ts";
import { PlaneKind } from "#/vehicles/plane-kinds.ts";
import { Seat } from "#/vehicles/seats.ts";
import { parkedTank } from "#/vehicles/tank.ts";
import { TankKind } from "#/vehicles/tank-kinds.ts";
import { driverFeet, gunMount, gunnerFeet } from "#/vehicles/turret.ts";
import { BOMB_PUSH, firedWith, isBomb, isThrown } from "#/vehicles/vehicle-fire.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const world = new VoxelWorld();
world.fill({ from: [0, 0, 0], to: [400, 10, 400] }, Material.soil);
const soldier = freshSoldier([100, 5, 100], PRESETS[Trade.rifleman][Team.allies]);
const still = idle({ yaw: 0, pitch: 0 }, { isCrouched: false });

const sherman = parkedTank([100, 5, 100], 0, { kind: TankKind.medium, make: Team.allies });
const jeep = parkedTank([100, 5, 100], 0, { kind: TankKind.car, make: Team.allies });
const mustang = launchedPlane([100, 40, 100], 0, { kind: PlaneKind.fighter, make: Team.allies });
const atGun = {
  ...{ seat: Seat.gun, gunId: 1, kind: GunKind.machineGun, place: [100, 5, 100], yaw: 0 },
  gun: loaded(ARSENAL[Weapon.machineGun]),
} as const satisfies Ride;
const machineGun = { weapon: Weapon.machineGun, machineGun: loaded(ARSENAL[Weapon.machineGun]) } as const;

/** What goes off while somebody does this for a second. */
function fired(ride: Ride | null, input: Partial<PlayerInput>): ReadonlySet<Weapon> {
  const all = new Set<Weapon>();
  let actor: Actor = { soldier, ride };
  for (let tick = 0; tick < 60; tick += 1) {
    const deed = stepActor(world, actor, { ...still, ...input }, []);
    actor = deed.actor;
    for (const weapon of deed.fired) {
      all.add(weapon);
    }
  }
  return all;
}

describe("the trigger", () => {
  it("fires whatever belongs to the seat", () => {
    const fire = { fire: true };
    expect(fired(null, fire)).toEqual(new Set([Weapon.garand]));
    expect(fired({ seat: Seat.driver, tankId: 1, tank: sherman }, fire)).toEqual(new Set([Weapon.shermanGun]));
    expect(fired({ seat: Seat.gunner, tankId: 1, ...machineGun }, fire)).toEqual(new Set([Weapon.machineGun]));
    expect(fired({ seat: Seat.pilot, planeId: 1, plane: mustang }, fire)).toEqual(new Set([Weapon.mustangGuns]));
    expect(fired(atGun, fire)).toEqual(new Set([Weapon.machineGun]));
  });

  it("does nothing for the driver of a car, and nothing goes off unless it is pulled", () => {
    expect(fired({ seat: Seat.driver, tankId: 1, tank: jeep }, { fire: true }).size).toBe(0);
    for (const ride of [null, atGun]) {
      expect(fired(ride, {}).size).toBe(0);
    }
  });

  it("is not what drops a bomb", () => {
    expect(fired({ seat: Seat.pilot, planeId: 1, plane: mustang }, { jump: true })).toEqual(
      new Set([Weapon.mustangBomb]),
    );
  });
});

describe("what leaves a weapon", () => {
  const command = { sequence: 5, input: still };
  const shots = (weapon: Weapon, ride: Ride | null, carrier = sherman) =>
    firedWith(weapon, 1, { soldier, ride }, command, carrier);

  it("comes from the hands or the eyes of somebody on foot", () => {
    expect(isThrown(Weapon.grenade)).toBe(true);
    expect(isThrown(Weapon.garand)).toBe(false);
    expect(shots(Weapon.grenade, null)).toHaveLength(1);
    expect(shots(Weapon.garand, null)[0]?.position[1]).toBeCloseTo(5 + 1.62, 1);
  });

  it("comes from the gun of a tank, and nowhere from a car", () => {
    expect(shots(Weapon.shermanGun, { seat: Seat.driver, tankId: 1, tank: sherman })).toMatchObject([
      { weapon: Weapon.shermanGun, position: gunMount(sherman) },
    ]);
    expect(shots(Weapon.shermanGun, { seat: Seat.driver, tankId: 1, tank: jeep })).toEqual([]);
  });

  it("comes from the hatch of a gunner, for as long as their tank is known", () => {
    const ride = { seat: Seat.gunner, tankId: 1, ...machineGun } as const;
    const [shot] = shots(Weapon.machineGun, ride);
    expect(shot?.position[1]).toBeGreaterThan(gunnerFeet(sherman)[1]);
    expect(firedWith(Weapon.machineGun, 1, { soldier, ride }, command, null)).toEqual([]);
  });

  it("comes from the nose of an aircraft, or falls away from its belly", () => {
    const ride = { seat: Seat.pilot, planeId: 1, plane: mustang } as const;
    expect(shots(Weapon.mustangGuns, ride)[0]?.position[2]).toBeLessThan(mustang.place[2]);
    expect(isBomb(Weapon.mustangBomb)).toBe(true);
    const [bomb] = shots(Weapon.mustangBomb, ride);
    expect(bomb?.position[1]).toBeLessThan(mustang.place[1]);
    expect(bomb?.velocity[1]).toBeCloseTo(-BOMB_PUSH);
  });

  it("comes from over a fixed gun", () => {
    expect(shots(Weapon.machineGun, atGun)[0]?.position[1]).toBeGreaterThan(5);
  });
});

describe("the crew", () => {
  it("drives in the open in a car alone", () => {
    expect(driverFeet(sherman)).toBeNull();
    expect(driverFeet(jeep)).not.toBeNull();
  });
});

describe("iron", () => {
  it("stops what flies into a fixed gun, and nothing beside it", () => {
    const gun = { kind: GunKind.machineGun, place: [0, 0, 0] } as const;
    expect(firstIron(gun, [0, 0.5, -5], [0, 0.5, 5])).toBeLessThan(0.5);
    expect(firstIron(gun, [3, 0.5, -5], [3, 0.5, 5])).toBeNull();
  });

  it("is gone where a wing was, but for its stub", () => {
    const torn = { faults: { ...mustang.faults, [PlanePart.leftWing]: true } };
    expect([-5, -1, 5].map((x) => isStillOn(torn, x))).toEqual([false, true, true]);
    expect(isStillOn(mustang, -5)).toBe(true);
  });
});
