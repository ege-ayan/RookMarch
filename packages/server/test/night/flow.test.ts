import type { Area } from "@rookmarch/shared/last-stand/positions";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { Flow, type Goal } from "#/night/flow.ts";
import { HordeGrid } from "#/night/horde-grid.ts";

const GROUND = 20;
const AREA: Area = { x: 0, z: 0, width: 20, depth: 20 };

/** Level ground. */
function field(): { world: VoxelWorld; grid: HordeGrid } {
  const world = new VoxelWorld(() => GROUND);
  world.fill({ from: [0, 0, 0], to: [60, GROUND, 60] }, Material.soil);
  return { world, grid: new HordeGrid(world, AREA) };
}

function at(x: number, z: number): Position {
  return [x, GROUND / 2, z];
}

function goalAt(grid: HordeGrid, x: number, z: number): Goal[] {
  return [{ node: grid.nodeAt(at(x, z)), handicap: 0 }];
}

describe("the ways to somebody", () => {
  it("are worked out again only for somebody who has moved", () => {
    const { grid } = field();
    const flow = new Flow(grid);
    expect(flow.begin(goalAt(grid, 5.5, 5.5))).toBe(true);
    // Not finished yet, so it has to begin again.
    expect(flow.begin(goalAt(grid, 5.5, 5.5))).toBe(true);
    flow.advance(Number.POSITIVE_INFINITY);
    expect(flow.begin(goalAt(grid, 5.5, 5.5))).toBe(false);
    expect(flow.begin(goalAt(grid, 6.5, 5.5))).toBe(true);
  });

  it("are worked out again once the ground or what it costs has changed", () => {
    const { world, grid } = field();
    const tolls = new Uint8Array(grid.nodeCount);
    const flow = new Flow(grid, tolls);
    const goals = goalAt(grid, 2.5, 5.5);
    const from = grid.nodeAt(at(12.5, 5.5));
    flow.begin(goals);
    flow.advance(Number.POSITIVE_INFINITY);
    const straight = flow.distanceOf(from);

    world.fill({ from: [14, GROUND, 0], to: [16, GROUND + 14, 30] }, Material.brick);
    grid.resurvey(Array.from({ length: 60 }, (_, index) => [14 + (index % 2), GROUND, Math.floor(index / 2)]));
    expect(flow.begin(goals)).toBe(true);
    flow.advance(Number.POSITIVE_INFINITY);
    const around = flow.distanceOf(from);
    expect(around).toBeGreaterThan(straight);

    tolls.fill(1);
    flow.forget();
    expect(flow.begin(goals)).toBe(true);
    flow.advance(Number.POSITIVE_INFINITY);
    expect(flow.distanceOf(from)).toBeGreaterThan(around);
  });

  it("stay as they were while there is nobody to go to", () => {
    const { grid } = field();
    const flow = new Flow(grid);
    flow.begin(goalAt(grid, 5.5, 5.5));
    flow.advance(Number.POSITIVE_INFINITY);
    const from = grid.nodeAt(at(12.5, 5.5));
    const steps = flow.distanceOf(from);
    flow.begin([]);
    expect(flow.isIdle).toBe(true);
    expect(flow.distanceOf(from)).toBe(steps);
  });
});
