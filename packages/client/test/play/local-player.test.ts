import type { PlayerInput } from "@rookmarch/shared/movement/player";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { LocalPlayer } from "#/play/local-player.ts";

const walk: PlayerInput = { forward: 1, right: 0, yaw: -Math.PI / 2, jump: false, sprint: false, crouch: false };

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
    const player = new LocalPlayer(stairs(), [20, 5, 20]);
    let [lastX, lastY] = player.eyes();
    for (let frame = 0; frame < frameRate * 2.5; frame += 1) {
      player.advance(1 / frameRate, walk);
      const [x, y] = player.eyes();
      // Climbing at walking speed is 4.5 m/s; easing may briefly go faster, but never half a metre at once.
      expect(Math.abs(y - lastY) * frameRate).toBeLessThan(9);
      expect(x).toBeGreaterThanOrEqual(lastX);
      [lastX, lastY] = [x, y];
    }
    expect(player.state.feet[1]).toBe(10);
    expect(lastY).toBeCloseTo(10 + 1.62, 1);
  });

  it("moves as far whatever the frame rate", () => {
    const distances = [30, 60, 144].map((frameRate) => {
      const player = new LocalPlayer(stairs(), [10, 5, 80]);
      for (let frame = 0; frame < frameRate * 2; frame += 1) {
        player.advance(1 / frameRate, walk);
      }
      return player.eyes()[0] - 10;
    });
    expect(Math.max(...distances) - Math.min(...distances)).toBeLessThan(0.1);
  });
});
