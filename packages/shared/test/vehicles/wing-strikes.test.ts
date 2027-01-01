import { describe, expect, it } from "vitest";

import { TEAMS } from "#/team.ts";
import { launchedPlane, NO_PILOT, type PlaneState, straightOn } from "#/vehicles/plane.ts";
import { ALL_SOUND, PlanePart } from "#/vehicles/plane-faults.ts";
import { PLANE_KINDS } from "#/vehicles/plane-kinds.ts";
import { planeTraits } from "#/vehicles/plane-traits.ts";
import { stepPlane } from "#/vehicles/step-plane.ts";
import { BLOCK_METRES } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const TYPES = TEAMS.flatMap((make) => PLANE_KINDS.map((kind) => ({ kind, make })));
const HERE = [100, 40, 100] as const;

/** A house with a wall from so many metres to so many, to the right of the way of an aircraft, 15 m ahead of it. */
function houseAt(from: number, to: number, deep = 10): VoxelWorld {
  const world = new VoxelWorld(() => 28);
  const blocks = (metres: number): number => Math.round(metres / BLOCK_METRES);
  const [near, far] = [blocks(HERE[2] - 15), blocks(HERE[2] - 15 - deep)];
  world.fill({ from: [blocks(HERE[0] + from), 28, far], to: [blocks(HERE[0] + to), 110, near] }, Material.brick);
  return world;
}

/** Flies straight past the house, or into it. */
function flyPast(world: VoxelWorld, from: PlaneState): { plane: PlaneState; hasCrashed: boolean } {
  let flight = { plane: from, hasCrashed: false };
  for (let tick = 0; tick < 35 && !flight.hasCrashed; tick += 1) {
    flight = stepPlane(world, flight.plane, straightOn(flight.plane));
  }
  return flight;
}

describe.each(TYPES)("an aircraft $kind of team $make", (type) => {
  const plane: PlaneState = { ...launchedPlane(HERE, 0, type), place: HERE };
  const { wingMetres } = planeTraits(type);

  it("loses only the wing that hits a house, and flies on", () => {
    const right = flyPast(houseAt(4, 20), plane);
    expect(right.hasCrashed).toBe(false);
    expect(right.plane).toMatchObject({ isLost: false, faults: { ...ALL_SOUND, [PlanePart.rightWing]: true } });
    expect(right.plane.speed).toBeLessThan(plane.speed);
    const left = flyPast(houseAt(-20, -4), plane);
    expect(left.hasCrashed).toBe(false);
    expect(left.plane).toMatchObject({ isLost: false, faults: { ...ALL_SOUND, [PlanePart.leftWing]: true } });
  });

  it("does not put the tip of a wing into a wall, nor lose it beside one", () => {
    const touched = flyPast(houseAt(Math.floor(wingMetres * 2) / 2 - 0.5, 20), plane);
    expect(touched.plane.faults[PlanePart.rightWing]).toBe(true);
    const missed = flyPast(houseAt(Math.ceil(wingMetres * 2) / 2 + 0.5, 20), plane);
    expect(missed.plane.faults).toEqual(ALL_SOUND);
  });

  it("is in pieces once its body hits the house", () => {
    expect(flyPast(houseAt(-8, 8), plane).hasCrashed).toBe(true);
    expect(flyPast(houseAt(1.5, 20), plane).hasCrashed).toBe(true);
  });
});

describe("the wings of an aircraft", () => {
  const plane: PlaneState = { ...launchedPlane(HERE, 0), place: HERE };

  it("do not pass through a post that stands between the body and a tip", () => {
    for (const late of [0, 0.3, 0.6, 0.9]) {
      const shifted: PlaneState = { ...plane, speed: 82, place: [HERE[0], HERE[1], HERE[2] + late] };
      expect(flyPast(houseAt(3.5, 4, 0.5), shifted).plane.faults[PlanePart.rightWing]).toBe(true);
    }
  });

  it("carry it no more once both are gone", () => {
    const torn = { ...plane, faults: { ...ALL_SOUND, [PlanePart.leftWing]: true } };
    const world = houseAt(4, 20);
    const { plane: after } = stepPlane(world, { ...torn, place: [HERE[0], HERE[1], HERE[2] - 15] }, NO_PILOT);
    expect(after).toMatchObject({ isLost: true, faults: { [PlanePart.rightWing]: true } });
  });
});
