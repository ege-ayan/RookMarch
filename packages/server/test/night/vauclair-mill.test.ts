import { atNight, buildStage } from "@rookmarch/shared/maps/stage";
import { VAUCLAIR_MILL } from "@rookmarch/shared/maps/vauclair-mill/vauclair-mill";
import { CORNER } from "@rookmarch/shared/maps/vauclair-mill/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Material } from "@rookmarch/shared/world/material";
import { describe, expect, it } from "vitest";

import { HordeGrid } from "#/night/horde-grid.ts";

const VILLAGE_LEVEL = 20;
/** What somebody gets over without a ladder, in metres. */
const VAULT = 1.5;

const { night } = VAUCLAIR_MILL;
if (night === null) {
  throw new Error("The mill has no night.");
}
const { area, start, stores, doors } = night;

/** Metres east and south of the corner of the village. */
function inVillage(east: number, south: number): Position {
  return [CORNER.x + east, VILLAGE_LEVEL, CORNER.z + south];
}

const QUARTERS = [
  { name: "the street", place: inVillage(28, 57) },
  { name: "the workshop", place: inVillage(74, 60) },
  { name: "the churchyard", place: inVillage(27, 24) },
  { name: "the hill", place: inVillage(56, 24) },
];
const OTHER_FLOORS = [
  { name: "the tunnel", place: [CORNER.x + 4.5, VILLAGE_LEVEL - 4, CORNER.z + 50.5] },
  { name: "the belfry", place: [CORNER.x + 10.5, VILLAGE_LEVEL + 11, CORNER.z + 10.5] },
  { name: "the inn", place: [CORNER.x + 30.5, VILLAGE_LEVEL + 3, CORNER.z + 50.5] },
  { name: "the mill", place: [CORNER.x + 62.5, VILLAGE_LEVEL + 3, CORNER.z + 50.5] },
] as const;

function gridOf(isOpen: boolean): HordeGrid {
  const { world } = atNight(buildStage(VAUCLAIR_MILL));
  for (const { box } of isOpen ? doors : []) {
    world.fill(box, Material.air);
  }
  return new HordeGrid(world, area);
}

/** Every node that can be got to from a place, by ways that rise no more than so many metres at once. */
function reachedFrom(grid: HordeGrid, place: Position, rise: number): ReadonlySet<number> {
  const reached = new Set([grid.nodeNear(place)]);
  for (const node of reached) {
    for (const { to } of grid.waysFrom(node)) {
      if (grid.heightOf(to) - grid.heightOf(node) <= rise) {
        reached.add(to);
      }
    }
  }
  return reached;
}

const [firstPlace = [0, 0] as const] = start.places;
const START: Position = [firstPlace[0], VILLAGE_LEVEL, firstPlace[1]];

describe("Vauclair Mill", () => {
  it("lets the dead get everywhere from outside, whatever is still shut", () => {
    const grid = gridOf(false);
    const reached = reachedFrom(grid, [area.x + 2, VILLAGE_LEVEL, area.z + 2], Number.POSITIVE_INFINITY);
    const counters = [...stores, ...doors].map(({ at: [x, z] }): Position => [x, VILLAGE_LEVEL, z]);
    const places: Position[] = [START, ...counters, ...[...QUARTERS, ...OTHER_FLOORS].map(({ place }) => place)];
    expect(places.filter((place) => !reached.has(grid.nodeNear(place)))).toEqual([]);
  });

  it("keeps people on the farm until they open a door", () => {
    const grid = gridOf(false);
    const reached = reachedFrom(grid, START, VAULT);
    expect(QUARTERS.filter(({ place }) => reached.has(grid.nodeNear(place)))).toEqual([]);
  });

  it("lets people walk everywhere once all doors are open", () => {
    const grid = gridOf(true);
    const reached = reachedFrom(grid, START, VAULT);
    expect(QUARTERS.filter(({ place }) => !reached.has(grid.nodeNear(place)))).toEqual([]);
  });
});
