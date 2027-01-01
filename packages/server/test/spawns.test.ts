import { spawnSites } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Team } from "@rookmarch/shared/team";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import { WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { Spawns } from "../src/match/spawns.ts";

/** Level ground, and a wall in front of each area where the Allies start: 160 m, 138 m and 182 m south. */
const map = { ...VILLAGE, ground: () => 28 };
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

  it("comes in beside a flag, out of sight of enemies where that is possible", () => {
    // The wall runs past the flag, with an enemy behind it.
    const flag = [215, 160] as const;
    const enemy: Position = [240, 14, 160];
    const spawn = spawns.beside(flag, [], [enemy]);
    const [x = 0, , z = 0] = spawn?.feet ?? [];
    expect(Math.hypot(x - flag[0], z - flag[1])).toBeLessThan(26);
    expect(Math.hypot(x - enemy[0], z - enemy[2])).toBeGreaterThan(45);
    expect(spawns.beside(flag, spawn === null ? [] : [spawn.feet], [enemy])?.feet).not.toEqual(spawn?.feet);
  });

  it("comes in at the front only out of danger, looking towards the next zone", () => {
    const front = { at: [215, 160], zone: [215, 90] } as const;
    const spawn = spawns.atFront(front, [], []);
    expect(Math.abs(spawn?.yaw ?? Math.PI)).toBeLessThan(0.5);
    expect(spawns.atFront(front, [], [[215, 14, 160]])).toBeNull();
  });

  it("starts where there is room, and away from the crowd", () => {
    const [first] = everyPlace;
    expect(startOf([], [])).toEqual(first);
    const second = startOf(first === undefined ? [] : [first], []);
    expect(Math.abs(second[2] - (first?.[2] ?? 0))).toBeGreaterThan(10);
    expect(everyPlace).toContainEqual(startOf(everyPlace, []));
  });
});
