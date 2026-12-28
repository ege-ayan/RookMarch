import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { bite, layFoundation } from "../kit/house.ts";
import { disc } from "../kit/landmarks.ts";
import { Front, type Plot, plotOf } from "../kit/plot.ts";
import { heapRubble } from "../kit/props.ts";
import { Roof } from "../kit/roofs.ts";
import { buildTownhouse } from "../kit/townhouse.ts";
import { Wear } from "../kit/wear.ts";
import { BLOCKS } from "../layout.ts";
import { CASTLE } from "./plan.ts";

/** Of its walls, in blocks: how high one walks on them, and how thick they are. */
const WALK = 11;
const THICK = 5;
const TOWER = { reach: 11, top: 18 } as const;

/** Walls that one can walk on, round towers at three corners, and a house in the yard. Two gates and a breach lead in. */
export function buildCastle(world: VoxelWorld): void {
  const plot = plotOf(world, CASTLE, Front.north);
  const { width, depth, ground } = plot;
  layFoundation(plot, Material.stone);
  plot.fill([0, 0, 0], [width, WALK + 2, depth], Material.stone);
  plot.fill([1, WALK, 1], [width - 1, WALK + 2, depth - 1], Material.air);
  plot.fill([THICK, 0, THICK], [width - THICK, WALK + 2, depth - THICK], Material.air);
  cutBattlements(plot);
  const [x, z] = [CASTLE[0] * BLOCKS, CASTLE[1] * BLOCKS];
  for (const [east, south] of [
    [4, 4],
    [width - 4, depth - 4],
    [4, depth - 4],
  ] as const) {
    raiseTower(world, [x + east, z + south], ground);
  }
  for (const along of [40, width - 22]) {
    plot.fill([along - 1, 0, -1], [along + 11, 10, THICK], Material.whitewash);
    plot.fill([along, 0, -1], [along + 10, 9, THICK], Material.air);
  }
  plot.fill([0, 0, 38], [THICK, 7, 46], Material.air);
  for (const back of [THICK, depth - THICK - 4]) {
    climbWall(plot, back);
  }
  bite(plot, [width - 2, 8, 34], 9);
  plot.fill([width - THICK - 1, 0, 30], [width + 1, 8, 38], Material.air);
  heapRubble(plot, [width - 12, 34], 4);
  heapRubble(plot, [width + 4, 36], 4);
  buildTownhouse(plotOf(world, [CASTLE[0] + 8, CASTLE[1] + 28, 24, 11], Front.north), {
    storeys: 2,
    walls: Material.stone,
    trim: Material.whitewash,
    roof: Roof.low,
    tiles: Material.roofTile,
    wear: Wear.holed,
  });
}

function cutBattlements(plot: Plot): void {
  const { width, depth } = plot;
  for (let along = 3; along < width; along += 5) {
    plot.fill([along, WALK + 1, 0], [along + 2, WALK + 2, depth], Material.air);
  }
  for (let back = 3; back < depth; back += 5) {
    plot.fill([0, WALK + 1, back], [width, WALK + 2, back + 2], Material.air);
  }
}

/** Stairs of stone along the inside of a wall. */
function climbWall(plot: Plot, back: number): void {
  for (let step = 0; step < WALK; step += 1) {
    plot.fill([22 + step, 0, back], [23 + step, step + 1, back + 4], Material.stone);
  }
}

function raiseTower(world: VoxelWorld, middle: readonly [number, number], ground: number): void {
  const { reach, top } = TOWER;
  disc(world, middle, reach, [ground - 6, ground + top], Material.stone);
  disc(world, middle, reach, [ground + top - 5, ground + top - 4], Material.whitewash);
  // One room at the height of the walls, with slits all around, and a roof over it.
  disc(world, middle, reach - 2, [ground + WALK, ground + top - 1], Material.air);
  disc(world, middle, reach - 1, [ground + top, ground + top + 1], Material.stone);
  for (const [east, south] of [
    [1, reach + 1],
    [reach + 1, 1],
  ] as const) {
    world.fill(
      {
        from: [middle[0] - east, ground + WALK + 2, middle[1] - south],
        to: [middle[0] + east, ground + WALK + 4, middle[1] + south],
      },
      Material.air,
    );
  }
  // Doors on to both walls.
  world.fill(
    {
      from: [middle[0] - 8, ground + WALK, middle[1] - 2],
      to: [middle[0] + 8, ground + WALK + 5, middle[1] + 2],
    },
    Material.air,
  );
}
