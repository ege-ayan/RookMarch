import { Material } from "#/world/material.ts";

import type { FlatPlace } from "../game-map.ts";
import { buildHouse, layFoundation, raiseChimney, raiseGable, State } from "../kit/house.ts";
import { buildBarn } from "../kit/landmarks.ts";
import { Front, type Lot } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { BLOCKS } from "../layout.ts";
import type { Village } from "./village.ts";

const { north, east, south, west } = Front;

const FARMHOUSE: Lot = [8, 73, 12, 9];
const BARN: Lot = [62, 74, 16, 12];
const RUIN: Lot = [46, 72, 10, 8];

/** Where the night begins: a farm behind walls that every heavy one of the dead can break. */
export function buildFarmyard(village: Village): void {
  buildFarmhouse(village);
  buildBarn(village.plot(BARN, north), { walls: Material.wood, roof: Material.hay });
  // A second way out of the barn, so that its loft never has only two.
  village.fill([71, 0, 85.5], [73, 6, 86], Material.air);
  buildHouse(village.plot(RUIN, south), {
    storeys: 1,
    walls: Material.brick,
    trim: Material.stone,
    roof: Material.roofTile,
    state: State.ruined,
  });
  buildCartShed(village);
  buildSties(village);
  raiseGateway(village);
  furnishYard(village);
}

/** Strong walls, three doors, and a loft under the thatch with a hatch at either end. */
function buildFarmhouse(village: Village): void {
  const plot = village.plot(FARMHOUSE, north);
  const { width, depth } = plot;
  const [loft, top] = [6, 8];
  layFoundation(plot, Material.stone);
  plot.fill([0, 0, 0], [width, top, depth], Material.stone);
  plot.fill([2, 0, 2], [width - 2, top, depth - 2], Material.air);
  plot.fill([2, loft - 1, 2], [width - 2, loft, depth - 2], Material.wood);
  raiseGable(plot, { walls: Material.stone, roof: Material.hay }, top);
  raiseChimney(plot, top);
  // To the lane in the north, the yard in the south and the yard in the east.
  plot.fill([16, 0, 0], [20, 5, 2], Material.air);
  plot.fill([10, 0, depth - 2], [14, 5, depth], Material.air);
  plot.fill([width - 2, 0, 8], [width, 5, 12], Material.air);
  for (const [along, back] of [
    [4, 0],
    [10, 0],
    [4, depth - 2],
    [18, depth - 2],
  ] as const) {
    plot.fill([along, 2, back], [along + 2, 5, back + 2], Material.air);
  }
  plot.fill([0, 2, 5], [2, 5, 7], Material.air);
  for (const along of [0, width - 2]) {
    plot.fill([along, loft, 7], [along + 2, loft + 5, 11], Material.air);
  }
  plot.ladder(-1, 9, [1, 0], [0, loft]);
  plot.fill([16, loft - 1, 10], [20, loft, 14], Material.air);
  plot.column(15, 12, [0, loft], Material.wood);
  plot.ladder(16, 12, [-1, 0], [0, loft]);
  // The hearth still burns.
  plot.fill([2, 0, 8], [4, 5, 11], Material.brick);
  plot.fill([3, 1, 9], [4, 2, 10], Material.lamp);
  plot.fill([7, 0, 7], [11, 2, 9], Material.wood);
  plot.fill([2, 0, depth - 5], [4, 1, depth - 2], Material.cloth);
  plot.fill([width - 5, 0, depth - 3], [width - 2, 4, depth - 2], Material.wood);
  village.lamp([12, loft - 2, 77.5]);
  village.lamp([13.5, 5, 82]);
  village.lamp([20, 5, 78]);
}

/** Open towards the yard. Its roof is so high that nobody gets on to it from the wall beside it. */
function buildCartShed(village: Village): void {
  village.fill([86, 9, 71], [95, 10, 78], Material.wood);
  village.fill([85.5, 10, 70.5], [95, 11, 78.5], Material.slate);
  for (const z of [71, 74.5, 77.5]) {
    village.post([86, 0, z], 9, Material.wood);
    village.post([94.5, 0, z], 9, Material.wood);
  }
  village.prop(Prop.cart, [91, 73], north);
  village.prop(Prop.hayBale, [93, 76.5], east);
  village.lamp([88, 8, 74.5]);
}

function buildSties(village: Village): void {
  village.fill([85, -1, 85], [94, 0, 93], Material.mud);
  village.fill([85, 0, 85], [94, 2, 85.5], Material.stone);
  village.fill([85, 0, 85], [85.5, 2, 93], Material.stone);
  village.fill([89.5, 0, 85], [90, 2, 90], Material.stone);
  village.fill([86.5, 0, 85], [88.5, 2, 85.5], Material.air);
  village.fill([91, 0, 85], [93, 2, 85.5], Material.air);
  village.fill([85, 0, 90], [85.5, 2, 92], Material.air);
  village.prop(Prop.trough, [92.5, 88.5], east);
}

/** The road from the south, between two posts with lamps on them. One wing of the gate still hangs there. */
function raiseGateway(village: Village): void {
  for (const x of [26, 33]) {
    village.fill([x, 0, 95], [x + 1, 7, 96], Material.stone);
    village.fill([x, 7, 95], [x + 1, 8, 96], Material.slate);
    village.lamp([x + 0.5, 8, 95.5]);
  }
  village.fill([31.5, 1, 95.5], [33, 5, 96], Material.rust);
}

const BITS: readonly (readonly [prop: Prop, at: FlatPlace, front: Front])[] = [
  [Prop.well, [41, 80], north],
  [Prop.trough, [37, 79], east],
  [Prop.cart, [36, 73.5], west],
  [Prop.woodpile, [24, 86], east],
  [Prop.woodpile, [8.5, 84], north],
  [Prop.hayBale, [59, 74], north],
  [Prop.hayBale, [59, 88], east],
  [Prop.hayBale, [62.5, 92], north],
  [Prop.lorry, [50, 91], north],
  [Prop.crates, [76, 89], north],
  [Prop.crates, [30, 75], east],
  [Prop.drums, [58, 71.5], north],
  [Prop.sandbags, [81, 90], south],
  [Prop.hayBale, [14, 90], north],
  [Prop.cart, [18, 91], south],
];

function furnishYard(village: Village): void {
  for (const [prop, at, front] of BITS) {
    village.prop(prop, at, front);
  }
  // Low walls between the yard and the paddock, to be jumped over on the run.
  for (const [from, to] of [
    [
      [44, 86],
      [50, 86.5],
    ],
    [
      [53, 86],
      [57, 86.5],
    ],
    [
      [44, 86],
      [44.5, 91],
    ],
    [
      [24, 74],
      [24.5, 80],
    ],
  ] as const) {
    village.fill([from[0], 0, from[1]], [to[0], 2, to[1]], Material.stone);
  }
  // A dung heap.
  for (let layer = 0; layer < 3; layer += 1) {
    const [x, z] = [67 + layer / BLOCKS, 89.5 + layer / BLOCKS];
    village.fill([x, layer, z], [72 - layer / BLOCKS, layer + 1, 93 - layer / BLOCKS], Material.mud);
  }
  for (const at of [
    [44, 77],
    [30, 91],
    [80, 83],
    [57, 83],
    [8, 71.5],
    [77, 71],
  ] as const) {
    village.lampPost(at);
  }
}
