import { idle } from "@rookmarch/shared/combat/soldier";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { LocalPlayer } from "#/play/local-player.ts";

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

describe("the player at this computer", () => {
  it.each([30, 60, 144])("sees smoothly while climbing stairs at %d frames per second", (frameRate) => {
    const player = new LocalPlayer(stairs(), 0, [20, 5, 20]);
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
      const player = new LocalPlayer(stairs(), 0, [10, 5, 80]);
      for (let frame = 0; frame < frameRate * 2; frame += 1) {
        player.advance(1 / frameRate, walk);
      }
      return player.eyes()[0] - 10;
    });
    expect(Math.max(...distances) - Math.min(...distances)).toBeLessThan(0.1);
  });

  it("goes where the server says and repeats what it has not answered yet", () => {
    const player = new LocalPlayer(stairs(), 0, [10, 5, 80]);
    const { commands } = player.advance(0.1, walk);
    const twin = new LocalPlayer(stairs(), 0, [11, 5, 80]);
    const states = commands.map(() => {
      twin.advance(1 / 60, walk);
      return twin.soldier;
    });
    const [seenX] = player.eyes();
    const third = states[2];
    if (third === undefined) {
      throw new Error("There were fewer than three commands.");
    }
    player.reconcile(3, third);
    expect(player.corrections).toBe(1);
    expect(player.soldier).toEqual(states.at(-1));
    // The view does not jump, but it arrives.
    expect(player.eyes()[0]).toBeCloseTo(seenX, 5);
    player.advance(1, { ...walk, forward: 0 });
    expect(Math.abs(player.eyes()[0] - player.soldier.body.feet[0])).toBeLessThan(0.05);
  });

  it("changes nothing when the server agrees", () => {
    const player = new LocalPlayer(stairs(), 0, [10, 5, 80]);
    player.advance(1 / 60 + 1e-6, walk);
    const first = player.soldier;
    player.advance(1 / 60, walk);
    const second = player.soldier;
    player.reconcile(1, first);
    player.reconcile(1, first);
    expect(player.soldier).toEqual(second);
    expect(player.corrections).toBe(0);
  });

  it("fires a bullet for each pull, and none again when it is corrected", () => {
    const player = new LocalPlayer(stairs(), 0, [10, 5, 80]);
    const { bullets } = player.advance(0.1, { ...still, fire: true });
    expect(bullets).toHaveLength(1);
    expect(player.soldier.rifle.rounds).toBe(7);
    player.reconcile(1, { ...player.soldier, rifle: { ...player.soldier.rifle, rounds: 5 } });
    expect(player.soldier.rifle.rounds).toBe(5);
    expect(player.advance(0.1, { ...still, fire: true }).bullets).toEqual([]);
  });

  it("falls when the server says so, and does not count that as a mistake", () => {
    const player = new LocalPlayer(stairs(), 0, [10, 5, 80]);
    player.advance(0.1, still);
    player.reconcile(3, { ...player.soldier, isAlive: false });
    player.advance(1, { ...walk, fire: true });
    expect(player.eyes()[1]).toBeCloseTo(5.35, 1);
    expect(player.corrections).toBe(0);
  });
});
