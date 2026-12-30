import type { DoorSite, NightPlan } from "@rookmarch/shared/maps/game-map";
import { HOTEL_MORGENRUH } from "@rookmarch/shared/maps/hotel-morgenruh/hotel-morgenruh";
import { atNight, buildStage, spawnSites } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Team } from "@rookmarch/shared/team";
import { Material } from "@rookmarch/shared/world/material";
import { describe, expect, it } from "vitest";

import { HordeGrid } from "#/night/horde-grid.ts";

/** What somebody gets over without a ladder, in metres. */
const VAULT = 1.5;

const { night } = HOTEL_MORGENRUH;
const stage = atNight(buildStage(HOTEL_MORGENRUH));
const [start] = spawnSites(stage, Team.allies);

function planOf(plan: NightPlan | null): NightPlan {
  if (plan === null) {
    throw new Error("Nobody can play it at night.");
  }
  return plan;
}
const { area, breaches, doors, engines, stores } = planOf(night);

function gridWith(open: readonly DoorSite[]): HordeGrid {
  const world = stage.world.copy();
  for (const { from, to } of open.map(({ box }) => box)) {
    for (let x = from[0]; x < to[0]; x += 1) {
      for (let y = from[1]; y < to[1]; y += 1) {
        for (let z = from[2]; z < to[2]; z += 1) {
          world.setBlock({ place: [x, y, z], material: Material.air });
        }
      }
    }
  }
  return new HordeGrid(world, area);
}

/** Every node that somebody on two legs can get to from a place. */
function reachedFrom(grid: HordeGrid, place: Position): ReadonlySet<number> {
  const reached = new Set([grid.nodeNear(place)]);
  for (const node of reached) {
    for (const { to } of grid.waysFrom(node)) {
      if (grid.heightOf(to) - grid.heightOf(node) <= VAULT) {
        reached.add(to);
      }
    }
  }
  return reached;
}

const standing = ({ at, level = 0 }: { at: readonly [number, number]; level?: number }): Position => {
  return [at[0], level, at[1]];
};

describe("Hotel Morgenruh", () => {
  const feet = start?.feet ?? [0, 0, 0];

  it("lets people walk to everything once all doors are open", () => {
    const grid = gridWith(doors);
    const reached = reachedFrom(grid, feet);
    const missed = [...stores, ...engines].filter((site) => !reached.has(grid.nodeNear(standing(site))));
    expect(missed).toEqual([]);
  });

  it("keeps people in the lobby until they open a door", () => {
    const grid = gridWith([]);
    const reached = reachedFrom(grid, feet);
    const met = stores.filter((site) => reached.has(grid.nodeNear(standing(site))));
    expect(met.length).toBeGreaterThan(3);
    expect(met.length).toBeLessThan(8);
  });

  it("has a way to people from every place where the dead come in", () => {
    const grid = gridWith(doors);
    const cut = breaches.filter((breach) => {
      const reached = reachedFrom(grid, breach.feet);
      return !(grid.isFloor(grid.nodeAt(breach.feet)) && reached.has(grid.nodeNear(feet)));
    });
    expect(cut).toEqual([]);
  });

  it("lets them into the lobby from at least a dozen places while all doors are shut", () => {
    const grid = gridWith([]);
    const near = breaches.filter((breach) => reachedFrom(grid, breach.feet).has(grid.nodeNear(feet)));
    expect(near.length).toBeGreaterThanOrEqual(12);
  });

  it("leaves nobody in a room with a single way out", () => {
    const grid = gridWith(doors);
    for (const door of doors) {
      const reached = reachedFrom(gridWith(doors.filter((other) => other !== door)), feet);
      const missed = stores.filter((site) => !reached.has(grid.nodeNear(standing(site))));
      expect([door.name, missed]).toEqual([door.name, []]);
    }
  });
});
