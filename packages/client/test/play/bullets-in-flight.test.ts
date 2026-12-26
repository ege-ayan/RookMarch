import { bulletTowards } from "@rookmarch/shared/combat/bullet";
import type { PlayerPose } from "@rookmarch/shared/protocol/server-message";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { BulletsInFlight } from "#/play/bullets-in-flight.ts";

const world = new VoxelWorld();
world.fill({ from: [100, 0, 0], to: [102, 40, 100] }, Material.brick);

const east = -Math.PI / 2;
const enemy: PlayerPose = {
  id: 2,
  feet: [30, 5, 20],
  yaw: 0,
  pitch: 0,
  isCrouched: false,
  isAiming: false,
  isAlive: true,
};

/** Fires one bullet eastwards and lets half a second pass at 144 frames per second. */
function fireAt(poses: readonly PlayerPose[]) {
  const bullets = new BulletsInFlight(world);
  bullets.add(1, bulletTowards([10, 6.2, 20], east, 0), [10.5, 6, 20.2]);
  return Array.from({ length: 72 }, () => bullets.advance(1 / 144, poses)).flat();
}

describe("bullets in flight", () => {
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

  it("are seen to leave from the muzzle", () => {
    const bullets = new BulletsInFlight(world);
    bullets.add(1, bulletTowards([10, 6.2, 20], east, 0), [10.5, 6, 20.2]);
    bullets.advance(1.001 / 60, []);
    const [tracer] = bullets.tracers();
    expect(tracer?.place[2]).toBeCloseTo(20.2, 1);
    expect(tracer?.yaw).toBeCloseTo(east, 5);
  });
});
