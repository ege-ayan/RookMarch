import { CROSSROADS } from "@rookmarch/shared/maps/crossroads";
import { spawnSites } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Team } from "@rookmarch/shared/team";
import { WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { Spawns } from "../src/match/spawns.ts";

/** Level ground, and a wall in front of each area where the Allies start: 160 m, 138 m and 182 m south. */
const map = { ...CROSSROADS, ground: () => 28 };
const world = new VoxelWorld(map.ground);
world.fill({ from: [0, 0, 0], to: [WORLD_BLOCKS.x, 28, WORLD_BLOCKS.z] }, Material.soil);
world.fill({ from: [440, 28, 200], to: [442, 40, 440] }, Material.brick);

const spawns = new Spawns({ map, world });
const everyPlace = spawnSites({ map, world }, Team.allies).map(({ feet }) => feet);

function startOf(friends: readonly Position[], enemies: readonly Position[]): Position {
  return spawns.next(Team.allies, friends, enemies).feet;
}

describe("a soldier who comes back", () => {
  it("starts as near to the battle as is safe", () => {
    // Behind the wall, 50 m from the northern area.
    expect(startOf([], [[262, 14, 130]])[2]).toBeLessThan(142);
    expect(startOf([], [[262, 14, 190]])[2]).toBeGreaterThan(178);
  });

  it("does not start in sight of an enemy, or close to one", () => {
    const beforeTheWall: Position = [215, 14, 100];
    const hidden = startOf([], [[230, 14, 140]]);
    expect(hidden[2]).toBeGreaterThan(178);
    expect(startOf([], [beforeTheWall])).toEqual(everyPlace.toSorted((one, other) => other[2] - one[2])[0]);
  });

  it("starts where there is room, and away from the crowd", () => {
    const [first] = everyPlace;
    expect(startOf([], [])).toEqual(first);
    const second = startOf(first === undefined ? [] : [first], []);
    expect(Math.abs(second[2] - (first?.[2] ?? 0))).toBeGreaterThan(10);
    expect(everyPlace).toContainEqual(startOf(everyPlace, []));
  });
});
