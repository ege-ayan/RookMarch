import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { idle } from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import { Team } from "@rookmarch/shared/team";
import { type Engine, FOOTBALL_ENGINE } from "@rookmarch/shared/vehicles/engine";
import { launchedPlane } from "@rookmarch/shared/vehicles/plane";
import { ALL_SOUND, PlanePart } from "@rookmarch/shared/vehicles/plane-faults";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { LocalPlayer } from "#/play/local-player.ts";
import { Ruins } from "#/play/ruins.ts";

const RIFLEMAN = PRESETS[Trade.rifleman][Team.allies];
const still = idle({ yaw: -Math.PI / 2, pitch: 0 }, { isCrouched: false });
const walk: PlayerInput = { ...still, forward: 1 };

/** A floor 5 m up with stairs that rise along +x from 22 m on. */
function stairs(): VoxelWorld {
  const world = new VoxelWorld();
  world.fill({ from: [0, 0, 0], to: [200, 10, 200] }, Material.soil);
  for (let step = 0; step < 10; step += 1) {
    world.fill({ from: [44 + step, 10, 30], to: [100, 11 + step, 50] }, Material.wood);
  }
  return world;
}

function playerAt(feet: Position, engine?: Engine): LocalPlayer {
  const world = stairs();
  const ignored = (): undefined => undefined;
  const ruins = new Ruins(world, { replaced: ignored, isAstray: ignored, foreseen: ignored, mistaken: ignored });
  return new LocalPlayer(world, ruins, { id: 0, feet, loadout: RIFLEMAN, ...(engine && { engine }) });
}

describe("the player at this computer", () => {
  it("foresees how fast a tank is in a match of football", () => {
    const speedWith = (engine?: Engine): number => {
      const player = playerAt([10, 5, 80], engine);
      const ride = { seat: Seat.driver, tankId: 0, tank: parkedTank([10, 5, 80], still.yaw) } as const;
      player.reconcile(0, { ...player.actor, ride });
      player.advance(0.05, walk);
      for (let frame = 0; frame < 180; frame += 1) {
        player.advance(1 / 60, walk);
      }
      const { ride: after } = player.actor;
      return after?.seat === Seat.driver ? after.tank.speed : 0;
    };
    expect(speedWith(FOOTBALL_ENGINE)).toBeCloseTo(FOOTBALL_ENGINE.speed);
    expect(speedWith()).toBeLessThan(FOOTBALL_ENGINE.speed - 2);
  });

  it.each([30, 60, 144])("sees smoothly while climbing stairs at %d frames per second", (frameRate) => {
    const player = playerAt([20, 5, 20]);
    let [lastX, lastY] = player.eyes();
    for (let frame = 0; frame < frameRate * 2.5; frame += 1) {
      player.advance(1 / frameRate, walk);
      const [x, y] = player.eyes();
      // Climbing at walking speed is 4.5 m/s; easing may briefly go faster, but never half a metre at once.
      expect(Math.abs(y - lastY) * frameRate).toBeLessThan(9);
      expect(x).toBeGreaterThanOrEqual(lastX);
      [lastX, lastY] = [x, y];
    }
    expect(player.soldier.body.feet[1]).toBe(10);
    expect(lastY).toBeCloseTo(10 + 1.62, 1);
  });

  it("moves as far whatever the frame rate", () => {
    const distances = [30, 60, 144].map((frameRate) => {
      const player = playerAt([10, 5, 80]);
      for (let frame = 0; frame < frameRate * 2; frame += 1) {
        player.advance(1 / frameRate, walk);
      }
      return player.eyes()[0] - 10;
    });
    expect(Math.max(...distances) - Math.min(...distances)).toBeLessThan(0.1);
  });

  it("goes where the server says and repeats what it has not answered yet", () => {
    const player = playerAt([10, 5, 80]);
    const { commands } = player.advance(0.1, walk);
    const twin = playerAt([11, 5, 80]);
    const states = commands.map(() => {
      twin.advance(1 / 60, walk);
      return twin.actor;
    });
    const [seenX] = player.eyes();
    const third = states[2];
    if (third === undefined) {
      throw new Error("There were fewer than three commands.");
    }
    player.reconcile(3, third);
    expect(player.corrections).toBe(1);
    expect(player.actor).toEqual(states.at(-1));
    // The view does not jump, but it arrives.
    expect(player.eyes()[0]).toBeCloseTo(seenX, 5);
    player.advance(1, { ...walk, forward: 0 });
    expect(Math.abs(player.eyes()[0] - player.soldier.body.feet[0])).toBeLessThan(0.05);
  });

  it("changes nothing when the server agrees", () => {
    const player = playerAt([10, 5, 80]);
    player.advance(1 / 60 + 1e-6, walk);
    const first = player.actor;
    player.advance(1 / 60, walk);
    const second = player.actor;
    player.reconcile(1, first);
    player.reconcile(1, first);
    expect(player.actor).toEqual(second);
    expect(player.corrections).toBe(0);
  });

  it("fires a bullet for each pull, and none again when it is corrected", () => {
    const player = playerAt([10, 5, 80]);
    const { shots } = player.advance(0.1, { ...still, fire: true });
    expect(shots).toHaveLength(1);
    expect(player.soldier.arms.first.rounds).toBe(7);
    const { soldier, ride } = player.actor;
    const arms = { ...soldier.arms, first: { ...soldier.arms.first, rounds: 5 } };
    player.reconcile(1, { soldier: { ...soldier, arms }, ride });
    expect(player.soldier.arms.first.rounds).toBe(5);
    expect(player.advance(0.1, { ...still, fire: true }).shots).toEqual([]);
  });

  it("falls when the server says so, and does not count that as a mistake", () => {
    const player = playerAt([10, 5, 80]);
    player.advance(0.1, still);
    player.reconcile(3, { soldier: { ...player.soldier, isAlive: false }, ride: null });
    player.advance(1, { ...walk, fire: true });
    expect(player.eyes()[1]).toBeCloseTo(5.35, 1);
    expect(player.corrections).toBe(0);
  });

  it("drives a tank that the server lets them into, and is not corrected for getting in", () => {
    const player = playerAt([10, 5, 80]);
    player.advance(0.1, walk);
    expect(player.tank()).toBeNull();
    const ride = { seat: Seat.driver, tankId: 0, tank: parkedTank([12, 5, 80], -Math.PI / 2) };
    player.reconcile(3, { soldier: player.soldier, ride });
    expect(player.corrections).toBe(0);
    let lastX = player.tank()?.place[0] ?? 0;
    for (let frame = 0; frame < 288; frame += 1) {
      player.advance(1 / 144, walk);
      const x = player.tank()?.place[0] ?? 0;
      expect(x).toBeGreaterThanOrEqual(lastX);
      expect((x - lastX) * 144).toBeLessThan(9.5);
      lastX = x;
    }
    expect(lastX).toBeGreaterThan(17);
    expect(player.advance(0.05, { ...walk, fire: true }).shots).toMatchObject([[{ weapon: Weapon.shermanGun }]]);
  });

  it("flies a plane that the server lets them into, and drops a bomb from it", () => {
    const player = playerAt([10, 5, 80]);
    player.advance(0.1, still);
    const plane = launchedPlane([12, 60, 80], -Math.PI / 2);
    player.reconcile(3, { soldier: player.soldier, ride: { seat: Seat.pilot, planeId: 0, plane } });
    expect(player.corrections).toBe(0);
    let lastX = player.plane()?.place[0] ?? 0;
    for (let frame = 0; frame < 144; frame += 1) {
      player.advance(1 / 144, still);
      const x = player.plane()?.place[0] ?? 0;
      // It cruises at 48 m/s.
      expect((x - lastX) * 144).toBeCloseTo(48, 0);
      lastX = x;
    }
    const [[bomb] = []] = player.advance(0.05, { ...still, jump: true }).shots;
    expect(bomb).toMatchObject({ weapon: Weapon.mustangBomb });
    expect(bomb?.velocity[0]).toBeCloseTo(48, 0);
  });

  it("falls with a plane that is shot to pieces, and does not count that as a mistake", () => {
    const player = playerAt([10, 5, 80]);
    const plane = launchedPlane([12, 60, 80], -Math.PI / 2);
    const broken = { ...ALL_SOUND, [PlanePart.tail]: true };
    const rideIn = (isLost: boolean, faults = ALL_SOUND) => {
      return { seat: Seat.pilot, planeId: 0, plane: { ...plane, isLost, faults } };
    };
    player.reconcile(0, { soldier: player.soldier, ride: rideIn(false) });
    player.reconcile(0, { soldier: player.soldier, ride: rideIn(false, broken) });
    player.reconcile(0, { soldier: player.soldier, ride: rideIn(true) });
    expect(player.corrections).toBe(0);
    const { shots } = player.advance(0.1, { ...still, pitch: 1, fire: true, jump: true });
    expect(shots).toEqual([]);
    for (let frame = 0; frame < 20; frame += 1) {
      player.advance(0.05, { ...still, pitch: 1 });
    }
    expect(player.plane()?.pitch).toBeLessThan(0);
  });

  it("eases a tank to where the server puts it", () => {
    const player = playerAt([10, 5, 80]);
    const tank = parkedTank([12, 5, 80], -Math.PI / 2);
    const rideIn = (x: number) => ({ seat: Seat.driver, tankId: 0, tank: { ...tank, place: [x, 5, 80] as const } });
    player.reconcile(0, { soldier: player.soldier, ride: rideIn(12) });
    player.advance(0.05, still);
    player.reconcile(1, { soldier: player.soldier, ride: rideIn(13) });
    expect(player.corrections).toBe(1);
    expect(player.tank()?.place[0]).toBeCloseTo(12, 5);
    player.advance(0.1, still);
    expect(player.tank()?.place[0]).toBeGreaterThan(12.3);
    for (let frame = 0; frame < 20; frame += 1) {
      player.advance(0.05, still);
    }
    expect(player.tank()?.place[0]).toBeCloseTo(13, 2);
  });
});
