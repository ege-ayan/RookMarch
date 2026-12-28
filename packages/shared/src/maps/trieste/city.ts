import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Fence, fenceAlong } from "../kit/along.ts";
import { buildAqueduct, buildTheatre } from "../kit/antiquity.ts";
import { buildBridge } from "../kit/bridges.ts";
import { buildHall } from "../kit/halls.ts";
import { buildCrane, buildFreighter, buildLighthouse, DECK, GANGWAY } from "../kit/harbour.ts";
import { State } from "../kit/house.ts";
import { buildGreatChurch, buildWaterTower } from "../kit/landmarks.ts";
import type { Rect } from "../kit/lines.ts";
import { raiseDome } from "../kit/medina.ts";
import { Front, Plot, plotOf } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { buildQuarter, type Style, stylesOf, worn } from "../kit/quarters.ts";
import { Roof } from "../kit/roofs.ts";
import type { SitePlan } from "../kit/site-plan.ts";
import { placeAll } from "../kit/strew.ts";
import { growCypress, growStonePine } from "../kit/trees.ts";
import { buildHomestead, type Homestead, landOf } from "../kit/village.ts";
import { buildPlatform } from "../kit/winter.ts";
import { buildWorkshop } from "../kit/works.ts";
import { BLOCKS } from "../layout.ts";
import { scatter } from "../terrain.ts";
import { buildCastle } from "./castle.ts";
import {
  CANAL_CHURCH,
  CASTLE,
  CRANES,
  HEADLANDS,
  LEVEL,
  NEW_TOWN,
  OLD_CHURCH,
  OLD_TOWN,
  SEA_LEVEL,
  SHIPS,
  TERMINUS,
  THEATRE,
  TOWN_HALL,
  VIADUCT,
} from "./plan.ts";

const { north, east, south, west } = Front;

/** Built for merchants and insurers: tall, bright and all alike. */
const PALACES: readonly Style[] = stylesOf(
  [Material.ochre, Material.whitewash, Material.plaster, Material.ochre, Material.stone],
  { trim: Material.whitewash, roof: Roof.hip, tiles: Material.roofTile },
).map((style) => ({ ...style, hasBalconies: true }));
const ALLEYS = stylesOf([Material.plaster, Material.ochre, Material.stone, Material.brick, Material.whitewash], {
  trim: Material.stone,
  roof: Roof.low,
  tiles: Material.roofTile,
});

export function buildCity(world: VoxelWorld, plan: SitePlan): void {
  for (const rect of NEW_TOWN) {
    buildQuarter(world, plan, {
      rect,
      styles: PALACES,
      storeys: [3, 5],
      wear: worn(56, 24, 10, 6),
      lot: 13,
      tree: growStonePine,
    });
  }
  for (const rect of OLD_TOWN) {
    buildQuarter(world, plan, {
      rect,
      styles: ALLEYS,
      storeys: [2, 4],
      wear: worn(46, 26, 12, 8),
      lot: 9,
      depth: 10,
      tree: growCypress,
    });
  }
  const marble = { walls: Material.whitewash, trim: Material.stone, floor: Material.stone } as const;
  plan.take(TOWN_HALL, 1);
  buildHall(plotOf(world, TOWN_HALL, south), { ...marble, height: 22, hasPortico: true, hits: 1 });
  plan.take(CANAL_CHURCH, 1);
  buildHall(plotOf(world, CANAL_CHURCH, south), { ...marble, height: 20, hasPortico: true, hits: 0 });
  const [x, z, wide, deep] = CANAL_CHURCH;
  raiseDome(world, [(x + wide / 2) * BLOCKS, (z + deep / 2) * BLOCKS], LEVEL + 21, 11);
  plan.take(TERMINUS, 1);
  buildHall(plotOf(world, TERMINUS, east), {
    walls: Material.ochre,
    trim: Material.whitewash,
    floor: Material.concrete,
    height: 17,
    hits: 2,
  });
  buildPlatform(plotOf(world, [306, 440, 88, 3], south));
}

export function buildHill(world: VoxelWorld, plan: SitePlan): void {
  plan.take(CASTLE, 7);
  buildCastle(world);
  const { nave, tower } = OLD_CHURCH;
  plan.take([tower[0] - 1, nave[1] - 1, 37, 14]);
  buildGreatChurch(world, plotOf(world, nave, north), { x: tower[0] * BLOCKS, z: tower[1] * BLOCKS });
  plan.take([THEATRE[0] - 19, THEATRE[1] - 19, 38, 22]);
  buildTheatre(world, THEATRE);
  buildAqueduct(world, VIADUCT, 74);
  plan.takeWay(VIADUCT, 6);
  placeAll(world, plan, [
    [Prop.statue, 590, 214],
    [Prop.column, 556, 200],
    [Prop.column, 562, 203],
    [Prop.column, 569, 200],
    [Prop.column, 575, 204],
    [Prop.cross, 584, 172],
    [Prop.fieldGun, 606, 186],
    [Prop.fieldGun, 622, 184, south],
    [Prop.crates, 602, 194],
    [Prop.shells, 624, 192],
    [Prop.well, 628, 186],
    [Prop.sandbags, 612, 180],
  ]);
}

/** Three bridges over the canal, and boats under them. */
export function buildCanal(world: VoxelWorld, plan: SitePlan): void {
  for (const lot of [
    [503, 429, 18, 10],
    [502, 468, 20, 15],
  ] as const) {
    buildBridge(world, lot, { road: Material.stone, walls: Material.whitewash, level: LEVEL, isLit: true });
    plan.take(lot, 1);
  }
  placeAll(world, plan, [
    [Prop.boat, 509, 444, east],
    [Prop.boat, 515, 452, east],
    [Prop.boat, 509, 460, east],
    [Prop.boat, 514, 494, east],
    [Prop.boat, 536, 498],
    [Prop.boat, 612, 506],
    [Prop.boat, 628, 522, east],
    [Prop.boat, 330, 520, east],
    [Prop.boat, 700, 508],
    [Prop.boat, 292, 512, east],
  ]);
}

export function buildHarbour(world: VoxelWorld, plan: SitePlan): void {
  for (const [lot, front] of [
    [[304, 406, 34, 20], south],
    [[344, 406, 42, 20], south],
    [[646, 512, 16, 40], north],
    [[743, 400, 36, 24], west],
  ] as const) {
    plan.take(lot, 1);
    raiseStore(plotOf(world, lot, front));
  }
  for (const [x, z] of CRANES) {
    buildCrane(plotOf(world, [x - 3.5, z - 3.5, 7, 7], south));
    plan.takeAround([x, z], 6);
  }
  const { liberty, tramp, sunken } = SHIPS;
  buildFreighter(plotOf(world, liberty, north), { hull: Material.metal, band: Material.whitewash });
  buildFreighter(plotOf(world, tramp, north), { hull: Material.sootyBrick, band: Material.roofTile });
  layGangway(world, liberty, [357, 362]);
  layGangway(world, tramp, [562, 567]);
  // Only its deck and what stands on it still look out of the water.
  const [x, z, span, across] = sunken;
  const place = { x: x * BLOCKS, z: z * BLOCKS, width: across * BLOCKS, depth: span * BLOCKS, front: west };
  buildFreighter(new Plot(world, place, SEA_LEVEL - DECK + 1), { hull: Material.rust, band: Material.brick });
  buildYard(world, plan);
  placeAll(world, plan, [
    [Prop.wagon, 330, 446],
    [Prop.wagon, 338, 446],
    [Prop.flatWagon, 346, 446],
    [Prop.locomotive, 378, 451],
    [Prop.wagon, 366, 451],
    [Prop.wagon, 220, 460],
    [Prop.wagon, 212, 460],
    [Prop.flatWagon, 204, 460],
    [Prop.crates, 346, 502],
    [Prop.crates, 354, 510],
    [Prop.lorry, 347, 522, east],
    [Prop.reel, 354, 534],
    [Prop.crates, 346, 542],
    [Prop.drums, 353, 552],
    [Prop.girders, 348, 558],
    [Prop.crates, 402, 506],
    [Prop.logs, 407, 518, east],
    [Prop.coal, 402, 532],
    [Prop.sandbags, 404, 546, south],
    [Prop.bench, 558, 500, east],
    [Prop.bench, 562, 540, east],
    [Prop.sandbags, 560, 556, south],
    [Prop.crates, 561, 576],
    [Prop.crates, 645, 496],
    [Prop.drums, 663, 500],
    [Prop.sandbags, 420, 612],
    [Prop.sandbags, 470, 612, south],
    [Prop.barricade, 394, 484],
    [Prop.crates, 310, 486],
    [Prop.coal, 318, 488],
  ]);
}

/** A store for whatever the ships bring, open at both long sides. */
function raiseStore(plot: Plot): void {
  const doors = Array.from({ length: Math.floor((plot.width - 14) / 24) + 1 }, (_, index) => ({
    along: 9 + index * 24,
    width: 8,
    height: 8,
  })).filter(({ along, width }) => along + width < plot.width - 2);
  buildWorkshop(plot, {
    panels: Material.brick,
    front: doors,
    back: doors,
    ends: [{ along: Math.floor(plot.depth / 2) - 3, width: 7, height: 7 }],
  });
}

function layGangway(world: VoxelWorld, [, z]: Rect, [from, to]: readonly [number, number]): void {
  const start = z * BLOCKS;
  world.fill(
    {
      from: [from * BLOCKS, LEVEL - 1, start + GANGWAY.from],
      to: [to * BLOCKS, LEVEL, start + GANGWAY.to],
    },
    Material.wood,
  );
}

/** The ribs of a ship that nobody will finish, on a slip that leads into the sea. */
function buildYard(world: VoxelWorld, plan: SitePlan): void {
  const lot = [748, 434, 14, 52] as const;
  plan.take(lot, 3);
  const plot = plotOf(world, lot, south);
  const { width, depth } = plot;
  plot.fill([12, 0, 4], [16, 2, depth - 4], Material.wood);
  for (let back = 6; back < depth - 4; back += 6) {
    const slack = Math.max(0, Math.ceil((18 - back) / 2));
    for (let up = 0; up < 14; up += 1) {
      const inwards = Math.max(slack, 6 - up);
      plot.fill([inwards, up, back], [inwards + 2, up + 1, back + 2], Material.rust);
      plot.fill([width - inwards - 2, up, back], [width - inwards, up + 1, back + 2], Material.rust);
    }
    plot.fill([Math.max(6, slack), 0, back], [width - Math.max(6, slack), 1, back + 2], Material.rust);
  }
  // Plates have been put on only one side.
  plot.fill([0, 5, 30], [1, 12, depth - 8], Material.metal);
  plot.fill([width - 1, 7, 52], [width, 12, depth - 20], Material.metal);
  buildWaterTower(world, 786 * BLOCKS, 442 * BLOCKS);
  plan.takeAround([786, 442], 7);
  placeAll(world, plan, [
    [Prop.girders, 740, 440, east],
    [Prop.girders, 770, 462, east],
    [Prop.reel, 772, 440],
    [Prop.lorry, 742, 474, east],
    [Prop.crates, 774, 478],
  ]);
}

/** A white castle on one headland, and a lighthouse on the other. */
export function buildHeadlands(world: VoxelWorld, plan: SitePlan): void {
  const [[castleX, castleZ], light] = HEADLANDS;
  const lot = [castleX - 11, castleZ - 8, 22, 16] as const;
  plan.take(lot, 6);
  const plot = plotOf(world, lot, north);
  buildHall(plot, {
    walls: Material.whitewash,
    trim: Material.stone,
    floor: Material.stone,
    height: 18,
    hits: 1,
  });
  // A tower taller than the house at its corner.
  plot.fill([-8, -4, 20], [2, 32, 30], Material.whitewash);
  plot.fill([-7, 20, 21], [1, 30, 29], Material.air);
  plot.fill([-8, 22, 23], [2, 26, 27], Material.air);
  plot.fill([-9, 31, 19], [3, 32, 31], Material.stone);
  for (let along = -9; along < 3; along += 4) {
    plot.fill([along, 32, 19], [along + 2, 34, 20], Material.stone);
    plot.fill([along, 32, 30], [along + 2, 34, 31], Material.stone);
  }
  buildLighthouse(world, light);
  plan.takeAround(light, 9);
}

const VILLA: Homestead["look"] = {
  storeys: 2,
  walls: Material.ochre,
  trim: Material.whitewash,
  roof: Material.roofTile,
};
const FARMHOUSE: Homestead["look"] = { ...VILLA, storeys: 1, walls: Material.stone };

const HOMES: readonly (readonly [x: number, z: number, front: Front])[] = [
  [338, 268, south],
  [318, 292, south],
  [296, 292, south],
  [268, 292, south],
  [268, 330, north],
  [296, 330, north],
  [700, 292, south],
  [744, 292, south],
  [766, 292, south],
  [744, 330, north],
  [766, 330, north],
  [738, 356, west],
  [738, 378, west],
  [436, 122, south],
  [460, 146, north],
  [484, 142, north],
  [526, 142, north],
  [340, 126, north],
  [312, 134, north],
  [262, 140, north],
  [182, 134, north],
  [156, 126, north],
  [730, 132, north],
  [756, 134, north],
  [784, 140, north],
  [850, 140, north],
  [876, 132, north],
  [514, 74, west],
  [482, 60, east],
];

export function buildVillas(world: VoxelWorld, plan: SitePlan): void {
  for (const [x, z, front] of HOMES) {
    const luck = scatter(x, z);
    const home: Homestead = {
      at: [x, z],
      front,
      look: z < 260 ? FARMHOUSE : { ...VILLA, walls: luck % 2 === 0 ? Material.whitewash : Material.ochre },
      state: luck % 5 === 0 ? State.holed : State.whole,
      fence: z < 260 ? Fence.stoneWall : Fence.iron,
      fruit: luck % 2 === 0 ? growCypress : growStonePine,
    };
    if (plan.isClear(landOf(home))) {
      buildHomestead(world, plan, home);
    }
  }
  fenceAlong(
    world,
    [
      [644, 474.5],
      [592, 474.5],
    ],
    Fence.iron,
    [
      [600, 474.5],
      [616, 474.5],
      [632, 474.5],
    ],
  );
}
