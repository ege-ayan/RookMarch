import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { Fence, fenceAlong } from "../kit/along.ts";
import { buildBridge } from "../kit/bridges.ts";
import { buildHall } from "../kit/halls.ts";
import { buildHouse, type HouseLook, raiseGable, State } from "../kit/house.ts";
import { buildSignalBox } from "../kit/industry.ts";
import { buildBarn, buildGreatChurch, buildWaterTower } from "../kit/landmarks.ts";
import type { Rect } from "../kit/lines.ts";
import { Front, plotOf } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { buildQuarter, stylesOf, worn } from "../kit/quarters.ts";
import { Roof } from "../kit/roofs.ts";
import type { SitePlan } from "../kit/site-plan.ts";
import { placeAll } from "../kit/strew.ts";
import { growFruit } from "../kit/trees.ts";
import { buildPlatform } from "../kit/winter.ts";
import { BLOCKS } from "../layout.ts";
import { ABBEY, CHURCH, HILL, QUARTERS, STATION } from "./plan.ts";

const { north, east, south, west } = Front;

const STYLES = stylesOf([Material.stone, Material.plaster, Material.whitewash, Material.stone, Material.brick], {
  trim: Material.brick,
  roof: Roof.gable,
  tiles: Material.slate,
});

export function buildTown(world: VoxelWorld, plan: SitePlan): void {
  const { nave, tower } = CHURCH;
  plan.take(nave, 2);
  plan.take([tower[0], tower[1], 7, 7], 2);
  buildGreatChurch(world, plotOf(world, nave, north), { x: tower[0] * BLOCKS, z: tower[1] * BLOCKS });
  for (const rect of QUARTERS) {
    buildQuarter(world, plan, {
      rect,
      styles: STYLES,
      storeys: [2, 3],
      wear: worn(34, 30, 14, 12),
      lot: 10,
      depth: 10,
      tree: growFruit,
    });
  }
  placeAll(world, plan, [
    [Prop.well, 520, 318],
    [Prop.statue, 502, 314],
    [Prop.stall, 540, 310],
    [Prop.stall, 550, 310],
    [Prop.cart, 560, 316],
    [Prop.wreck, 498, 333],
    [Prop.wreck, 544, 327, south],
    [Prop.bench, 510, 306],
    [Prop.car, 566, 324],
    [Prop.barricade, 456, 326, east],
    [Prop.barricade, 584, 334, east],
    [Prop.column, 524, 324],
  ]);
}

/** A church, two long houses and the walk between them around a garden. */
export function buildAbbey(world: VoxelWorld, plan: SitePlan): void {
  const [x, z] = ABBEY;
  plan.take([x, z, 36, 50]);
  buildHall(plotOf(world, [x, z, 36, 14], north), {
    walls: Material.whitewash,
    trim: Material.stone,
    floor: Material.stone,
    height: 18,
    hits: 1,
  });
  raiseGable(plotOf(world, [x, z, 36, 14], north), { walls: Material.whitewash, roof: Material.slate }, 20);
  const look: HouseLook = {
    storeys: 2,
    walls: Material.whitewash,
    trim: Material.stone,
    roof: Material.slate,
    state: State.whole,
  };
  buildHouse(plotOf(world, [x, z + 18, 10, 26], west), look);
  buildHouse(plotOf(world, [x + 26, z + 18, 10, 26], east), { ...look, state: State.holed });
  // Posts and a roof around the garden.
  const [fromX, fromZ, level] = [
    (x + 10) * BLOCKS,
    (z + 14) * BLOCKS,
    world.groundAt((x + 18) * BLOCKS, (z + 24) * BLOCKS),
  ];
  for (const [startX, startZ, wide, deep] of [
    [0, 4, 32, 6],
    [0, 50, 32, 6],
  ] as const) {
    world.fill(
      {
        from: [fromX + startX, level + 6, fromZ + startZ],
        to: [fromX + startX + wide, level + 7, fromZ + startZ + deep],
      },
      Material.slate,
    );
    for (let along = 1; along < wide; along += 5) {
      for (const aside of [0, deep - 1]) {
        world.fill(
          {
            from: [fromX + along, level, fromZ + startZ + aside],
            to: [fromX + along + 1, level + 6, fromZ + startZ + aside + 1],
          },
          Material.stone,
        );
      }
    }
  }
  fenceAlong(
    world,
    [
      [x - 3, z - 3],
      [x + 58, z - 3],
      [x + 58, z + 54],
      [x - 3, z + 54],
      [x - 3, z - 3],
    ],
    Fence.stoneWall,
    [
      [x + 34, z - 3],
      [x + 37, z - 3],
      [x + 34, z + 54],
      [x + 37, z + 54],
      [x + 40, z + 54],
      [x + 58, z + 26],
      [x - 3, z + 26],
      [x + 10, z + 54],
      [x + 38, z + 54],
    ],
  );
  placeAll(world, plan, [
    [Prop.well, x + 18, z + 30],
    [Prop.graves, x + 48, z + 8],
    [Prop.graves, x + 48, z + 18],
    [Prop.cart, x + 50, z + 38],
    [Prop.crates, x + 42, z + 46],
  ]);
}

export function buildStation(world: VoxelWorld, plan: SitePlan): void {
  plan.take(STATION, 1);
  buildHouse(plotOf(world, STATION, west), {
    storeys: 2,
    walls: Material.brick,
    trim: Material.whitewash,
    roof: Material.slate,
    state: State.holed,
  });
  buildPlatform(plotOf(world, [383, 404, 3, 42], east));
  plan.take([382, 402, 16, 48]);
  const box = [398, 372, 6, 5] as const;
  plan.take(box, 2);
  buildSignalBox(plotOf(world, box, north));
  buildWaterTower(world, 408 * BLOCKS, 398 * BLOCKS);
  plan.takeAround([408, 398], 7);
  placeAll(world, plan, [
    [Prop.wagon, 393.25, 402, east],
    [Prop.wagon, 393.25, 394, east],
    [Prop.wagon, 393.25, 386, east],
    [Prop.locomotive, 388.25, 370, east],
    [Prop.wagon, 393.25, 440, east],
    [Prop.flatWagon, 388.25, 456, east],
    [Prop.wagon, 388.25, 464, east],
    [Prop.crates, 412, 410],
    [Prop.lorry, 408, 428],
    [Prop.reel, 414, 416],
    [Prop.coal, 416, 424],
    [Prop.logs, 406, 436],
  ]);
}

/** A chapel of rough stone among the rocks, and what a battalion has dug around it. */
export function buildChapel(world: VoxelWorld, plan: SitePlan): void {
  const lot = [HILL[0] - 4, HILL[1] - 12, 14, 9] as const;
  plan.take(lot, 2);
  const plot = plotOf(world, lot, south);
  buildHouse(plot, {
    storeys: 1,
    walls: Material.stone,
    trim: Material.whitewash,
    roof: Material.slate,
    state: State.whole,
  });
  // A bell in the open over its western end.
  plot.fill([plot.width - 4, 6, 7], [plot.width - 1, 20, 11], Material.stone);
  plot.fill([plot.width - 4, 15, 8], [plot.width - 1, 18, 10], Material.air);
  plot.column(plot.width - 3, 9, [16, 17], Material.copper);
  placeAll(world, plan, [
    [Prop.cross, 624, 198],
    [Prop.sandbags, 620, 206, west],
    [Prop.sandbags, 626, 220, south],
    [Prop.sandbags, 640, 220, south],
    [Prop.shells, 636, 216],
    [Prop.crates, 644, 214],
    [Prop.boulder, 618, 214],
    [Prop.boulder, 648, 222],
    [Prop.boulder, 614, 196],
    [Prop.boulder, 632, 228],
    [Prop.boulder, 606, 214],
    [Prop.tent, 654, 210],
  ]);
}

export function buildBridges(world: VoxelWorld, plan: SitePlan): void {
  for (const [lot, level] of [
    [[412, 325, 26, 10], 47],
    [[430, 437, 24, 9], 46],
    [[442, 134, 26, 9], 48],
  ] as const) {
    buildBridge(world, lot, { road: Material.stone, walls: Material.stone, level, every: 9 });
    plan.take(lot, 1);
  }
}

type Farm = { house: Rect; front: Front; barn: Rect; barnFront: Front; look: Omit<HouseLook, "state" | "storeys"> };

const GRANITE = { walls: Material.stone, trim: Material.brick, roof: Material.slate } as const;
const TIMBER = { walls: Material.plaster, trim: Material.wood, roof: Material.hay } as const;

const FARMS: readonly Farm[] = [
  { house: [352, 464, 14, 10], front: south, barn: [370, 476, 10, 16], barnFront: west, look: TIMBER },
  { house: [526, 462, 14, 10], front: south, barn: [550, 462, 10, 16], barnFront: west, look: GRANITE },
  { house: [630, 464, 14, 10], front: south, barn: [652, 462, 10, 16], barnFront: west, look: GRANITE },
  { house: [634, 358, 14, 10], front: south, barn: [662, 360, 10, 16], barnFront: west, look: TIMBER },
  { house: [346, 268, 14, 10], front: south, barn: [366, 270, 10, 16], barnFront: west, look: GRANITE },
  { house: [288, 506, 12, 10], front: east, barn: [306, 512, 16, 10], barnFront: north, look: TIMBER },
  { house: [582, 512, 14, 10], front: north, barn: [602, 520, 10, 16], barnFront: west, look: TIMBER },
];

export function buildFarms(world: VoxelWorld, plan: SitePlan): void {
  for (const [index, { house, front, barn, barnFront, look }] of FARMS.entries()) {
    plan.take(house, 2);
    plan.take(barn, 2);
    const state = [State.whole, State.holed, State.whole, State.ruined][index % 4] ?? State.whole;
    buildHouse(plotOf(world, house, front), { ...look, storeys: index % 2 === 0 ? 2 : 1, state });
    buildBarn(plotOf(world, barn, barnFront), { walls: Material.wood, roof: look.roof });
    const [yardX, yardZ]: FlatPlace = [house[0] + 6, house[1] + 15];
    placeAll(world, plan, [
      [Prop.well, yardX, yardZ + 2],
      [Prop.cart, yardX + 6, yardZ + 4],
      [Prop.haystack, yardX - 2, yardZ + 8],
      [Prop.woodpile, yardX - 5, yardZ],
    ]);
  }
}
