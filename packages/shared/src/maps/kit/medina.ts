import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { BLOCKS } from "../layout.ts";
import { scatter } from "../terrain.ts";
import { buildAdobe, buildWatchtower } from "./desert.ts";
import { layFoundation, STOREY } from "./house.ts";
import { disc } from "./landmarks.ts";
import type { Rect } from "./lines.ts";
import { Front, type Plot, plotOf } from "./plot.ts";
import type { SitePlan } from "./site-plan.ts";
import { Wear, wearDown } from "./wear.ts";

/** Towns of mud bricks. All places are in metres. */

const HOUSE = { least: 9, spread: 5, deep: 10 } as const;
const ALLEY = 3;
const WALLS = [Material.clay, Material.whitewash, Material.clay, Material.ochre, Material.plaster] as const;

/** Houses with alleys between them wherever nothing else is planned. */
export function buildMedina(world: VoxelWorld, plan: SitePlan, [x, z, east, south]: Rect): void {
  for (let row = 0; row * (HOUSE.deep + ALLEY) + HOUSE.deep <= south; row += 1) {
    const atZ = z + row * (HOUSE.deep + ALLEY);
    let atX = x + (row % 3) * 2;
    while (atX + HOUSE.least <= x + east) {
      const luck = scatter(atX, atZ);
      const lot = [atX, atZ, Math.min(HOUSE.least + (luck % HOUSE.spread), x + east - atX), HOUSE.deep] as const;
      if (plan.isClear(lot)) {
        plan.take(lot);
        raiseHouse(plotOf(world, lot, row % 2 === 0 ? Front.south : Front.north), luck);
        atX += lot[2] + ((luck >>> 8) % 3 === 0 ? 0 : ALLEY);
      } else {
        atX += 1;
      }
    }
  }
}

function raiseHouse(plot: Plot, luck: number): void {
  const storeys = (luck >>> 4) % 5 < 3 ? 1 : 2;
  const walls = WALLS[(luck >>> 10) % WALLS.length] ?? Material.clay;
  buildAdobe(plot, { storeys, walls, awning: (luck >>> 13) % 3 === 0 });
  const wear = ([Wear.whole, Wear.whole, Wear.whole, Wear.split, Wear.holed, Wear.ruined, Wear.whole] as const)[
    (luck >>> 16) % 7
  ];
  wearDown(plot, wear ?? Wear.whole, { top: storeys * STOREY, roof: storeys * STOREY + 2, storey: STOREY });
}

/** A court with arcades, a hall under a dome and a minaret beside it: 40 blocks wide and 56 deep, from the south. */
export function buildMosque(world: VoxelWorld, lot: Rect): void {
  const plot = plotOf(world, lot, Front.south);
  const { width, depth } = plot;
  const [court, top] = [24, 12];
  layFoundation(plot, Material.whitewash);
  plot.fill([0, 0, 0], [width, 8, depth], Material.whitewash);
  plot.fill([1, 0, 1], [width - 1, 8, depth - 1], Material.air);
  // Arcades on three sides of the court.
  for (let along = 6; along < width - 4; along += 5) {
    plot.column(along, 6, [0, 6], Material.stone);
  }
  plot.fill([1, 6, 1], [width - 1, 7, 7], Material.wood);
  for (const [from, to, post] of [
    [1, 6, 5],
    [width - 6, width - 1, width - 6],
  ] as const) {
    plot.fill([from, 6, 7], [to, 7, court], Material.wood);
    for (let back = 9; back < court; back += 5) {
      plot.column(post, back, [0, 6], Material.stone);
    }
  }
  plot.fill([width / 2 - 2, 0, 13], [width / 2 + 2, 1, 17], Material.copper);
  // The hall.
  plot.fill([0, 0, court], [width, top, depth], Material.whitewash);
  plot.fill([1, 0, court + 1], [width - 1, top - 1, depth - 1], Material.air);
  for (const along of [9, width - 11]) {
    for (const back of [court + 8, court + 20]) {
      plot.fill([along, 0, back], [along + 2, top, back + 2], Material.core);
    }
  }
  for (let along = 4; along < width - 5; along += 7) {
    plot.fill([along, 0, court], [along + 4, 6, court + 1], Material.air);
    plot.fill([along + 1, 4, depth - 1], [along + 3, 9, depth], Material.air);
  }
  for (const along of [0, width - 1]) {
    plot.fill([along, 0, court + 12], [along + 1, 6, court + 16], Material.air);
    plot.fill([along, 0, 12], [along + 1, 6, 16], Material.air);
  }
  plot.fill([width / 2 - 3, 0, 0], [width / 2 + 3, 7, 1], Material.air);
  plot.fill([width / 2 - 4, 8, 0], [width / 2 + 4, 10, 1], Material.whitewash);
  const [middleX, middleZ] = [(lot[0] + lot[2] / 2) * BLOCKS, lot[1] * BLOCKS + (depth - court) / 2];
  raiseDome(world, [middleX, middleZ], plot.ground + top, 9);
}

/** Half a ball on a ring, hollow where it is large. `up` is in blocks above the bottom of the world. */
export function raiseDome(
  world: VoxelWorld,
  middle: readonly [x: number, z: number],
  up: number,
  reach: number,
  material: Material = Material.copper,
): void {
  disc(world, middle, reach, [up, up + 2], Material.whitewash);
  disc(world, middle, reach - 1, [up - 1, up + 2], Material.air);
  for (let layer = 0; layer < reach; layer += 1) {
    const wide = Math.round(Math.sqrt(reach ** 2 - layer ** 2));
    disc(world, middle, wide, [up + 2 + layer, up + 3 + layer], material);
    if (wide > 2) {
      disc(world, middle, wide - 1, [up + 2 + layer, up + 3 + layer - (wide < 5 ? 1 : 0)], Material.air);
    }
  }
  disc(world, middle, 1, [up + 2 + reach, up + 6 + reach], Material.lamp);
}

/** A square tower with a small dome. Its north-western corner. */
export function buildMinaret(world: VoxelWorld, [x, z]: FlatPlace): void {
  const [blockX, blockZ] = [x * BLOCKS, z * BLOCKS];
  const ground = world.groundAt(blockX + 7, blockZ + 7);
  buildWatchtower(world, blockX, blockZ, Material.whitewash);
  world.fill(
    { from: [blockX + 4, ground + 33, blockZ + 4], to: [blockX + 10, ground + 40, blockZ + 10] },
    Material.whitewash,
  );
  raiseDome(world, [blockX + 7, blockZ + 7], ground + 40, 4);
}
