import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Fence, fenceAlong } from "../kit/along.ts";
import { buildAqueduct, buildTemple, buildTheatre } from "../kit/antiquity.ts";
import { buildBridge } from "../kit/bridges.ts";
import { buildAdobe, buildWatchtower, coverSouk, type Opening, raiseTownWall } from "../kit/desert.ts";
import { buildBarn, buildWaterTower } from "../kit/landmarks.ts";
import { buildMedina, buildMinaret, buildMosque } from "../kit/medina.ts";
import { Front, plotOf } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import type { SitePlan } from "../kit/site-plan.ts";
import { type Placed, placeAll } from "../kit/strew.ts";
import { BLOCKS } from "../layout.ts";
import { AQUEDUCT, FORT, LEVEL, MINE, SQUARE, TEMPLE, THEATRE, TOWN } from "./plan.ts";

const { north, east, south, west } = Front;

export function buildTown(world: VoxelWorld, plan: SitePlan): void {
  const [x, z, wide, deep] = TOWN;
  plan.take(SQUARE);
  // The mosque looks down on the market from the north.
  const mosque = [472, 268, 20, 28] as const;
  plan.take(mosque, 2);
  buildMosque(world, mosque);
  plan.take([494, 268, 7, 7], 1);
  buildMinaret(world, [494, 270]);
  buildMedina(world, plan, [x + 3, z + 3, wide - 6, deep - 6]);
  coverSouk(world, [532 * BLOCKS, 313 * BLOCKS], [566 * BLOCKS, 321 * BLOCKS]);
  raiseWalls(
    world,
    [x, z, wide, deep],
    [
      { at: 512, side: north },
      { at: 512, side: south },
      { at: 317, side: west },
      { at: 317, side: east },
      { at: 470, side: south },
      { at: 556, side: north },
      { at: 256, side: west },
      { at: 340, side: east },
    ],
  );
  placeAll(world, plan, [
    [Prop.well, 512, 312],
    [Prop.stall, 502, 304],
    [Prop.stall, 508, 304],
    [Prop.stall, 520, 304],
    [Prop.stall, 502, 330, south],
    [Prop.stall, 522, 330, south],
    [Prop.cart, 524, 312, east],
    [Prop.crates, 500, 312],
    [Prop.bales, 500, 322, east],
    [Prop.bales, 524, 322],
    [Prop.lorry, 526, 308, east],
    [Prop.stall, 538, 314],
    [Prop.stall, 547, 320, south],
    [Prop.stall, 556, 314],
    [Prop.bales, 562, 320],
    [Prop.wreck, 462, 316, east],
    [Prop.barricade, 454, 313, east],
    [Prop.barricade, 570, 321, east],
  ]);
}

type Gate = { at: number; side: Front };

/** A wall around a piece of ground with gates, each wide enough for a tank, and a tower beside every other one. */
function raiseWalls(
  world: VoxelWorld,
  [x, z, wide, deep]: readonly [number, number, number, number],
  gates: readonly Gate[],
) {
  const [west_, north_, east_, south_] = [x, z, x + wide, z + deep].map((metres) => metres * BLOCKS);
  const [left, top, right, bottom] = [west_ ?? 0, north_ ?? 0, east_ ?? 0, south_ ?? 0];
  const gatesOf = (side: Front): Opening[] =>
    gates.filter((gate) => gate.side === side).map(({ at }) => [(at - 4) * BLOCKS, (at + 4) * BLOCKS]);
  raiseTownWall(world, [left, top], [right, top + 2], gatesOf(north));
  raiseTownWall(world, [left, bottom - 2], [right, bottom], gatesOf(south));
  raiseTownWall(world, [left, top], [left + 2, bottom], gatesOf(west));
  raiseTownWall(world, [right - 2, top], [right, bottom], gatesOf(east));
}

/** A fort of the Foreign Legion: four towers, a gate in the south and one in the west, barracks along the walls. */
export function buildFort(world: VoxelWorld, plan: SitePlan): void {
  const [x, z, wide, deep] = FORT;
  plan.take(FORT, 3);
  raiseWalls(world, FORT, [
    { at: x + wide / 2, side: south },
    { at: z + deep / 2, side: west },
    { at: x + 12, side: north },
  ]);
  for (const [towerX, towerZ] of [
    [x - 2, z - 2],
    [x + wide - 5, z + deep - 5],
  ] as const) {
    buildWatchtower(world, towerX * BLOCKS, towerZ * BLOCKS, Material.whitewash);
  }
  buildAdobe(plotOf(world, [x + 20, z + 2, 24, 10], south), { storeys: 2, walls: Material.whitewash, awning: true });
  buildAdobe(plotOf(world, [x + wide - 13, z + 14, 10, 18], west), {
    storeys: 1,
    walls: Material.whitewash,
    awning: false,
  });
  buildAdobe(plotOf(world, [x + 3, z + deep - 13, 14, 10], north), {
    storeys: 1,
    walls: Material.whitewash,
    awning: true,
  });
  placeAll(world, plan, [
    [Prop.well, x + 28, z + 18],
    [Prop.fieldGun, x + 8, z + 14, east],
    [Prop.fieldGun, x + 28, z + 34],
    [Prop.shells, x + 12, z + 18],
    [Prop.crates, x + 24, z + 30],
    [Prop.sandbags, x + 16, z + 28],
    [Prop.tent, x + 8, z + 24],
    [Prop.lorry, x + 32, z + 26, east],
    [Prop.brazier, x + 18, z + 16],
  ]);
}

/** Sheds and heaps of phosphate over the railway. */
export function buildMine(world: VoxelWorld, plan: SitePlan): void {
  const [x, z] = MINE;
  for (const [lot, front] of [
    [[x - 34, z - 16, 20, 12], north],
    [[x + 8, z - 16, 18, 12], north],
  ] as const) {
    plan.take(lot, 2);
    buildBarn(plotOf(world, lot, front), { walls: Material.rust, roof: Material.metal });
  }
  // Two silos and the slide between them.
  for (const aside of [-8, 0]) {
    const [blockX, blockZ] = [(x + aside) * BLOCKS, (z - 12) * BLOCKS];
    const level = world.groundAt(blockX, blockZ);
    for (const [legX, legZ] of [
      [0, 0],
      [8, 0],
      [0, 8],
      [8, 8],
    ] as const) {
      world.fill(
        { from: [blockX + legX, level, blockZ + legZ], to: [blockX + legX + 2, level + 9, blockZ + legZ + 2] },
        Material.core,
      );
    }
    world.fill({ from: [blockX, level + 9, blockZ], to: [blockX + 10, level + 20, blockZ + 10] }, Material.rust);
    world.fill(
      { from: [blockX + 1, level + 20, blockZ + 1], to: [blockX + 9, level + 21, blockZ + 9] },
      Material.whitewash,
    );
    plan.take([x + aside, z - 12, 5, 5], 1);
  }
  buildWaterTower(world, (x + 34) * BLOCKS, (z + 4) * BLOCKS);
  plan.takeAround([x + 34, z + 4], 8);
  const wagons: Placed[] = [
    [Prop.flatWagon, 560, 159],
    [Prop.wagon, 568, 159],
    [Prop.wagon, 576, 159],
    [Prop.wagon, 588, 158],
    [Prop.locomotive, 470, 176],
    [Prop.reel, x - 8, z + 6],
    [Prop.girders, x + 2, z + 8],
    [Prop.drums, x + 14, z + 2],
    [Prop.lorry, x - 22, z + 2],
    [Prop.wreck, x + 24, z + 10],
  ];
  placeAll(world, plan, wagons);
}

export function buildRuins(world: VoxelWorld, plan: SitePlan): void {
  buildTheatre(world, THEATRE);
  plan.take([THEATRE[0] - 19, THEATRE[1] - 19, 38, 26]);
  buildTemple(plotOf(world, TEMPLE, north));
  plan.take(TEMPLE, 3);
  buildAqueduct(world, AQUEDUCT, LEVEL + 17);
  plan.takeWay(AQUEDUCT, 6);
  placeAll(world, plan, [
    [Prop.fallenPlane, 566, 444],
    [Prop.wreck, 604, 442, east],
    [Prop.sandbags, 618, 470, south],
    [Prop.sandbags, 632, 470, south],
    [Prop.boulder, 580, 456],
    [Prop.boulder, 606, 424],
    [Prop.tent, 648, 470],
    [Prop.crates, 644, 458],
  ]);
}

/** Bridges over the wadi, and walls around the gardens beside it. */
export function buildOasis(world: VoxelWorld, plan: SitePlan): void {
  for (const lot of [
    [400, 313, 22, 9],
    [396, 364, 22, 9],
    [408, 212, 24, 9],
  ] as const) {
    buildBridge(world, lot, { road: Material.stone, walls: Material.clay, level: LEVEL });
    plan.take(lot, 1);
  }
  for (const [x, z, wide, deep] of [
    [368, 396, 22, 30],
    [416, 404, 22, 34],
    [370, 440, 20, 22],
  ] as const) {
    fenceAlong(
      world,
      [
        [x, z],
        [x + wide, z],
        [x + wide, z + deep],
        [x, z + deep],
        [x, z],
      ],
      Fence.stoneWall,
      [
        [x + wide / 2, z],
        [x + wide / 2, z + deep],
        [x + wide, z + deep / 2],
        [x, z + deep / 2],
      ],
    );
  }
  for (const [lot, front] of [
    [[372, 380, 11, 10], south],
    [[424, 442, 11, 10], north],
    [[362, 466, 11, 10], east],
  ] as const) {
    plan.take(lot, 1);
    buildAdobe(plotOf(world, lot, front), { storeys: 1, walls: Material.clay, awning: true });
  }
  // The camp of those who come with their camels.
  const tents: Placed[] = [
    [Prop.tent, 338, 252],
    [Prop.tent, 346, 262],
    [Prop.tent, 332, 266],
    [Prop.brazier, 340, 260],
    [Prop.cart, 350, 252],
    [Prop.trough, 330, 256],
    [Prop.bales, 342, 270],
  ];
  placeAll(world, plan, tents);
}
