import { describe, expect, it } from "vitest";

import { Material } from "#/world/material.ts";
import { firstBlock } from "#/world/raycast.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const world = new VoxelWorld();
world.fill({ from: [20, 0, 0], to: [21, 60, 60] }, Material.brick);
world.fill({ from: [40, 10, 10], to: [41, 11, 11] }, Material.wood);

describe("the first block on a line", () => {
  it.each([
    { from: [5, 5, 5], to: [15, 5, 5], share: 0.5, normal: [-1, 0, 0] },
    { from: [15, 5, 5], to: [5, 5, 5], share: 0.45, normal: [1, 0, 0] },
    { from: [5, 5, 5], to: [15, 9, 11], share: 0.5, normal: [-1, 0, 0] },
  ] as const)("is a wall seen from $from", ({ from, to, share, normal }) => {
    const hit = firstBlock(world, from, to);
    expect(hit?.share).toBeCloseTo(share, 6);
    expect(hit?.material).toBe(Material.brick);
    expect(hit?.normal.map(Math.abs)).toEqual(normal.map(Math.abs));
    expect(hit?.normal[0]).toBe(normal[0]);
  });

  it("is missed by a line that ends before it or passes it by", () => {
    expect(firstBlock(world, [5, 5, 5], [9.9, 5, 5])).toBeNull();
    expect(firstBlock(world, [15, 5.6, 5.2], [25, 5.6, 5.2])).toBeNull();
    expect(firstBlock(world, [15, 5.2, 5.2], [25, 5.2, 5.2])?.material).toBe(Material.wood);
  });

  it("is found from every side, however the line runs", () => {
    const centre = [20.25, 5.25, 5.25] as const;
    for (let step = 0; step < 200; step += 1) {
      const [turn, rise] = [step * 0.7, Math.sin(step) * 1.4];
      const away = [Math.cos(turn) * Math.cos(rise), Math.sin(rise), Math.sin(turn) * Math.cos(rise)] as const;
      const from = [centre[0] + away[0] * 4, centre[1] + away[1] * 4, centre[2] + away[2] * 4] as const;
      const hit = firstBlock(world, from, centre);
      expect(hit?.material).toBe(Material.wood);
      // Between the half width of a block and the half diagonal, on a line of 4 m.
      expect(hit?.share).toBeGreaterThan(1 - 0.44 / 4);
      expect(hit?.share).toBeLessThanOrEqual(1 - 0.25 / 4 + 1e-9);
    }
  });
});
