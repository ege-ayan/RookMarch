import { gzipSync } from "node:zlib";

import { buildStage, gunSites, spawnSites, tankSites, teamsOf } from "@rookmarch/shared/maps/stage";
import { HULL } from "@rookmarch/shared/movement/hulls";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { DriveGrid } from "#/bots/drive-grid.ts";
import { Routes } from "#/bots/routes.ts";
import { Search } from "#/bots/search.ts";
import { cellOf, WalkGrid } from "#/bots/walk-grid.ts";
import { Ways } from "#/bots/ways.ts";

/** Searches until the ways to the first goal are found again, which takes several ticks. */
function find(routes: Routes, from: number): void {
  for (let tick = from; tick < from + 200; tick += 1) {
    routes.distance([0, 0, 0], 0);
    routes.step(tick);
  }
}

/** Searches until the ways to every goal are found. */
function foundAll(routes: Routes, goals: number): Routes {
  for (let tick = 0; tick < goals * 30; tick += 1) {
    for (let goal = 0; goal < goals; goal += 1) {
      routes.distance([0, 0, 0], goal);
    }
    routes.step(tick);
  }
  return routes;
}

describe("the ways of tanks", () => {
  it("lead from where each of them starts to every post, and not through houses", () => {
    const stage = buildStage(VILLAGE);
    const { tankPosts: posts, hotspots } = stage.map;
    const goals = [...posts, ...hotspots];
    const routes = foundAll(new Routes(DriveGrid.over(stage.world), goals), goals.length);
    const lost = tankSites(stage).flatMap(({ place }, tankId) =>
      [...posts.keys()].filter((post) => routes.distance(place, post) === null).map((post) => ({ tankId, post })),
    );
    expect(lost).toEqual([]);
    const [tank] = tankSites(stage);
    const hasWay = (goal: number): boolean => routes.distance(tank?.place ?? [0, 0, 0], goal) !== null;
    expect(hotspots.every((_, hotspot) => hasWay(posts.length + hotspot))).toBe(false);
  });
});

describe("routes", () => {
  it("lead from every start to every place worth holding and every fixed gun", () => {
    const stage = buildStage(VILLAGE);
    const spawns = teamsOf(stage.map).flatMap((team) => spawnSites(stage, team));
    const guns = gunSites(stage).map(({ place: [x, , z] }) => [x, z] as const);
    const goals = [...stage.map.hotspots, ...guns];
    const routes = foundAll(new Routes(WalkGrid.over(stage.world), goals), goals.length);
    const lost = goals.filter((_, goal) => spawns.some(({ feet }) => routes.distance(feet, goal) === null));
    expect(lost).toEqual([]);
  });

  it("go around a wall, through a new hole in it, and around a tank in the hole", () => {
    const world = new VoxelWorld(() => 28);
    world.fill({ from: [0, 0, 0], to: [512, 28, 512] }, Material.soil);
    // From one edge of the map to 20 m past the straight way.
    world.fill({ from: [240, 28, 0], to: [242, 36, 280] }, Material.brick);
    const grid = WalkGrid.over(world);
    const routes = new Routes(grid, [[130.5, 120.5]]);
    const start = [110.5, 14, 120.5] as const;
    const steps = (): number | null => routes.distance([...start], 0);
    find(routes, 0);
    expect(steps()).toBe(20 + 2 * 20);
    world.fill({ from: [240, 28, 238], to: [242, 36, 244] }, Material.air);
    grid.resurvey(Array.from({ length: 6 }, (_, z) => [240, 28, 238 + z] as const));
    routes.spoil();
    find(routes, 200);
    expect(steps()).toBe(20);
    expect(routes.next([...start], 0)).toMatchObject({ needsJump: false });
    expect(grid.parkOn([{ place: [120.5, 14, 120.5], yaw: 0, size: HULL }])).toBe(true);
    routes.spoil();
    find(routes, 400);
    expect(steps()).toBe(20 + 2 * 20);
  });

  it("are found first where none are known, and only then again where the ground has changed", () => {
    const routes = new Routes(WalkGrid.over(new VoxelWorld(() => 28)), [
      [130.5, 120.5],
      [150.5, 120.5],
    ]);
    find(routes, 0);
    routes.spoil();
    let ticks = 0;
    while (routes.distance([110.5, 14, 120.5], 1) === null && ticks < 100) {
      routes.distance([110.5, 14, 120.5], 0);
      ticks += 1;
      routes.step(1000 + ticks);
    }
    expect(ticks).toBeLessThan(20);
  });

  it("are known at once where they are saved, and found again once the ground has changed", () => {
    const world = new VoxelWorld(() => 28);
    world.fill({ from: [0, 0, 0], to: [512, 28, 512] }, Material.soil);
    const grid = WalkGrid.over(world);
    const search = new Search(grid, cellOf([130.5, 0, 120.5]));
    search.advance(Number.POSITIVE_INFINITY);
    const saved = gzipSync(Ways.from(search.distances).save(), { level: 1 });
    const routes = new Routes(grid, [[130.5, 120.5]], [saved]);
    const steps = (): number | null => routes.distance([110.5, 14, 120.5], 0);
    expect(steps()).toBeNull();
    routes.step(0);
    expect(steps()).toBe(20);
    world.fill({ from: [240, 28, 0], to: [242, 36, 280] }, Material.brick);
    grid.resurvey(Array.from({ length: 140 }, (_, cell) => [240, 28, cell * 2] as const));
    routes.spoil();
    find(routes, 200);
    expect(steps()).toBe(20 + 2 * 20);
  });
});
