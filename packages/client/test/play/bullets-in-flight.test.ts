import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { bulletTowards } from "@rookmarch/shared/combat/bullet";
import type { PlanePose, PlayerPose, TankPose } from "@rookmarch/shared/protocol/poses";
import { Team } from "@rookmarch/shared/team";
import { ALL_SOUND } from "@rookmarch/shared/vehicles/plane-faults";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { BulletsInFlight, type Ending, Sighting } from "#/play/bullets-in-flight.ts";
import { Surface } from "#/play/first-met.ts";
import { NOTHING_SHOWN } from "#/play/scenery.ts";
import { streakOf } from "#/play/shot-looks.ts";
import { Glow } from "#/scene/effects/effects-view.ts";

const world = new VoxelWorld();
world.fill({ from: [100, 0, 0], to: [102, 40, 100] }, Material.brick);

const east = -Math.PI / 2;
const enemy: PlayerPose = {
  id: 2,
  feet: [30, 5, 20],
  yaw: 0,
  pitch: 0,
  isCrouched: false,
  isProne: false,
  isAiming: false,
  isAlive: true,
  weapon: Weapon.garand,
  isParachuting: false,
  isReloading: false,
  isMarked: false,
  isDown: false,
  lean: 0,
  isClimbing: false,
  isLit: false,
  isSwimming: false,
};

/** Fires one bullet eastwards and lets half a second pass at 144 frames per second. */
function fireAt(
  poses: readonly PlayerPose[],
  tanks: readonly TankPose[] = [],
  planes: readonly PlanePose[] = [],
  weapon: Weapon = Weapon.garand,
) {
  const bullets = new BulletsInFlight(world);
  bullets.add(1, bulletTowards(weapon, [10, 6.2, 20], east, 0), [10.5, 6, 20.2]);
  return Array.from({ length: 72 }, () =>
    bullets.advance(1 / 144, { poses, tanks, planes, guns: [], crates: [], zombies: [], ball: null }),
  ).flat();
}

describe("bullets in flight", () => {
  it("are heard once by whoever they miss, and not by whoever fires them", () => {
    const heardBy = (id: number, ears: [number, number, number]): number[] => {
      const bullets = new BulletsInFlight(world);
      bullets.add(1, bulletTowards(Weapon.garand, [10, 6.2, 20], east, 0), [10.5, 6, 20.2]);
      return Array.from({ length: 72 }, () => {
        bullets.advance(1 / 144, NOTHING_SHOWN, { id, ears });
        return bullets.passings.map(({ metres }) => metres);
      }).flat();
    };
    const missed = heardBy(2, [30, 6.2, 23]);
    expect(missed).toHaveLength(1);
    expect(missed[0]).toBeCloseTo(3, 1);
    expect(heardBy(1, [30, 6.2, 23])).toEqual([]);
    expect(heardBy(2, [5, 6.2, 23])).toEqual([]);
  });

  it("strike the wall behind once, on the side they came from", () => {
    const impacts = fireAt([]);
    expect(impacts).toHaveLength(1);
    expect(impacts[0]).toMatchObject({ material: Material.brick, normal: [-1, 0, 0] });
    expect(impacts[0]?.place[0]).toBeCloseTo(50, 5);
  });

  it("strike the living, but neither the dead nor whoever fired", () => {
    expect(fireAt([enemy])).toMatchObject([{ material: null }]);
    expect(fireAt([{ ...enemy, isAlive: false }])).toMatchObject([{ material: Material.brick }]);
    expect(fireAt([{ ...enemy, id: 1 }])).toMatchObject([{ material: Material.brick }]);
  });

  it("go through people, if the weapon is strong enough", () => {
    const line = [enemy, { ...enemy, id: 3, feet: [34, 5, 20] as const }];
    expect(fireAt(line)).toMatchObject([{ material: null }]);
    const through = fireAt(line, [], [], Weapon.springfieldScoped);
    expect(through).toMatchObject([{ material: null }, { material: null }, { material: Material.brick }]);
  });

  it("strike tanks, but not the one that they are fired from", () => {
    const crew = { driverId: null, gunnerId: null };
    const tank = {
      ...parkedTank([30, 5, 20], 0),
      ...crew,
      id: 0,
      make: Team.axis,
      team: null,
      health: 1000,
      isFused: false,
    };
    expect(fireAt([], [tank])).toMatchObject([{ surface: Surface.armour }]);
    expect(fireAt([], [{ ...tank, gunnerId: 1 }])).toMatchObject([{ surface: Surface.block }]);
  });

  it("strike aircraft, but not the one that they are fired from", () => {
    const model = { kind: PlaneKind.fighter, make: Team.axis, team: Team.axis, yaw: 0, pitch: 0, roll: 0 };
    const plane = { ...model, id: 1, place: [30, 6, 20], health: 400, pilotId: 2, faults: ALL_SOUND } as const;
    expect(fireAt([], [], [plane])).toMatchObject([{ surface: Surface.armour }]);
    expect(fireAt([], [], [{ ...plane, pilotId: 1 }])).toMatchObject([{ surface: Surface.block }]);
  });

  it("are numbered by who fires them, so that every second one can be a tracer", () => {
    const bullets = new BulletsInFlight(world);
    const shot = bulletTowards(Weapon.zsu37Gun, [10, 6, 20], east, 0.3);
    for (const shooterId of [1, 2, 1, 2]) {
      bullets.add(shooterId, shot, [10, 6, 20]);
    }
    bullets.advance(1 / 30, NOTHING_SHOWN);
    expect(bullets.tracers().map(({ number }) => number)).toEqual([1, 1, 2, 2]);
    expect(streakOf(Weapon.zsu37Gun, 2).glow).toBe(Glow.green);
    expect(streakOf(Weapon.zsu37Gun, 1).glow).toBe(Glow.warm);
    expect(streakOf(Weapon.mustangGuns, 2).glow).toBe(Glow.fire);
    expect(streakOf(Weapon.mustangGuns, 1).glow).toBe(Glow.warm);
  });

  it("burst in the air at the end of their way, if they are flak shells", () => {
    const bullets = new BulletsInFlight(world);
    bullets.add(1, bulletTowards(Weapon.flak, [10, 6, 20], east, 1), [10, 6, 20]);
    const impacts = Array.from({ length: 100 }, () => bullets.advance(1 / 60, NOTHING_SHOWN)).flat();
    expect(impacts).toMatchObject([{ surface: Surface.air }]);
  });

  it("burst where the server says, once they get there", () => {
    const bullets = new BulletsInFlight(world);
    const breach = { broken: [{ place: [100, 12, 40], material: Material.brick }], fallen: [] } as const;
    const ending: Ending = { shooterId: 1, weapon: Weapon.bazooka, place: [49.9, 6, 20], breach };
    expect(bullets.foretell(ending)).toBe(Sighting.missed);
    bullets.add(1, bulletTowards(Weapon.bazooka, [10, 6.2, 20], east, 0), [10, 6.2, 20]);
    expect(bullets.advance(0.2, NOTHING_SHOWN)).toEqual([]);
    expect(bullets.foretell({ ...ending, shooterId: 2 })).toBe(Sighting.missed);
    expect(bullets.foretell(ending)).toBe(Sighting.coming);
    // 40 m at 85 m/s.
    expect(bullets.advance(0.2, NOTHING_SHOWN)).toEqual([]);
    expect(bullets.advance(0.1, NOTHING_SHOWN)).toMatchObject([{ place: ending.place, breach }]);
  });

  it("do not burst again when the server confirms it", () => {
    const bullets = new BulletsInFlight(world);
    bullets.add(1, bulletTowards(Weapon.bazooka, [10, 6.2, 20], east, 0), [10, 6.2, 20]);
    const [impact] = bullets.advance(1, NOTHING_SHOWN);
    expect(impact).toMatchObject({ breach: null, material: Material.brick });
    const breach = { broken: [], fallen: [] };
    const ending: Ending = { shooterId: 1, weapon: Weapon.bazooka, place: impact?.place ?? [0, 0, 0], breach };
    expect(bullets.foretell(ending)).toBe(Sighting.seen);
    expect(bullets.foretell(ending)).toBe(Sighting.missed);
  });

  it("are seen to leave from the muzzle", () => {
    const bullets = new BulletsInFlight(world);
    bullets.add(1, bulletTowards(Weapon.garand, [10, 6.2, 20], east, 0), [10.5, 6, 20.2]);
    bullets.advance(1.001 / 60, NOTHING_SHOWN);
    const [tracer] = bullets.tracers();
    expect(tracer?.place[2]).toBeCloseTo(20.2, 1);
    expect(tracer?.yaw).toBeCloseTo(east, 5);
  });
});
