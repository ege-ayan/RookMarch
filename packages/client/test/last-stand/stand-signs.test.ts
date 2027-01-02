import { Condition } from "@rookmarch/shared/last-stand/conditions";
import { positionOn } from "@rookmarch/shared/last-stand/positions";
import { RushKind } from "@rookmarch/shared/last-stand/pushes";
import { MapId } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { expect, test } from "vitest";

import { cacheSigns, roadSigns } from "#/last-stand/stand-signs.ts";

const ORIGIN: Position = [0, 0, 0];

test("the nearest two boxes of parts show, and none from afar", () => {
  const caches: Position[] = [
    [30, 2, 0],
    [0, 2, 10],
    [20, 2, 0],
    [200, 2, 0],
  ];
  expect(cacheSigns({ caches }, ORIGIN).map(({ name }) => name)).toEqual(["Parts 10 m", "Parts 20 m"]);
  expect(cacheSigns({ caches: [[200, 2, 0]] }, ORIGIN)).toEqual([]);
});

test("every road leads to a sign over its position, and staying has none", () => {
  const world = new VoxelWorld();
  const { at, name } = positionOn(MapId.mortain, 1);
  world.fill({ from: [0, 0, 0], to: [800, 10, 800] }, Material.soil);
  const road = { condition: Condition.none, rush: RushKind.radio, boxes: 0 };
  const choices = [
    { ...road, goal: null },
    { ...road, goal: 1 },
  ];
  const signs = roadSigns({ choices }, { map: MapId.mortain, world, eyes: [at[0] + 30, 2, at[1]] });
  expect(signs).toHaveLength(1);
  expect(signs).toMatchObject([{ name: `${name} 30 m`, place: [at[0], expect.any(Number), at[1]] }]);
});
