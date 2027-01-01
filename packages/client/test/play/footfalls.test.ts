import type { Position } from "@rookmarch/shared/movement/collision";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { type Footfall, Footfalls, type Walker } from "#/play/footfalls.ts";

const FRAME = 1 / 60;
const world = new VoxelWorld();
world.fill({ from: [0, 0, 0], to: [40, 10, 100] }, Material.snow);
world.fill({ from: [40, 0, 0], to: [100, 10, 100] }, Material.wood);

function walker(feet: Position, change: Partial<Walker> = {}): Walker {
  return {
    id: 1,
    feet,
    isAlive: true,
    isCrouched: false,
    isProne: false,
    isSwimming: false,
    isParachuting: false,
    ...change,
  };
}

/** Goes east from there for two seconds. */
function stepsAt(speed: number, from: Position, change: Partial<Walker> = {}): Footfall[] {
  const footfalls = new Footfalls(world);
  return Array.from({ length: 120 }, (_, frame) => {
    const [x, y, z] = from;
    return footfalls.advance([walker([x + frame * FRAME * speed, y, z], change)], FRAME).steps;
  }).flat();
}

describe("footfalls", () => {
  it("follow each other sooner and louder the faster somebody goes", () => {
    const [walks, runs] = [stepsAt(3, [5, 5, 20]), stepsAt(6.5, [5, 5, 20])];
    expect(walks.length).toBeGreaterThanOrEqual(4);
    expect(runs.length).toBeGreaterThan(walks.length);
    expect(runs[0]?.strength).toBeGreaterThan(walks[0]?.strength ?? 1);
    expect(stepsAt(0, [5, 5, 20])).toEqual([]);
  });

  it("tell what the ground is made of", () => {
    expect(stepsAt(3, [5, 5, 20])[0]?.ground).toBe(Material.snow);
    expect(stepsAt(3, [25, 5, 20])[0]?.ground).toBe(Material.wood);
  });

  it("are quieter when somebody crouches, and none are heard in the air", () => {
    const crouched = stepsAt(2, [5, 5, 20], { isCrouched: true })[0]?.strength ?? 1;
    expect(crouched).toBeLessThan(0.3);
    expect(stepsAt(1.1, [5, 5, 20], { isCrouched: true, isProne: true })[0]?.strength).toBeLessThan(crouched);
    expect(stepsAt(3, [5, 8, 20])).toEqual([]);
    expect(stepsAt(3, [5, 5, 20], { isSwimming: true })).toEqual([]);
  });

  it("tell once of whoever falls dead", () => {
    const footfalls = new Footfalls(world);
    footfalls.advance([walker([5, 5, 20])], FRAME);
    expect(footfalls.advance([walker([5, 5, 20], { isAlive: false })], FRAME).falls).toHaveLength(1);
    expect(footfalls.advance([walker([5, 5, 20], { isAlive: false })], FRAME).falls).toEqual([]);
  });
});
