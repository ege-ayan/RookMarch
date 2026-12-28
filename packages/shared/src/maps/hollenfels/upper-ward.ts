import { Material } from "#/world/material.ts";

import type { FlatPlace } from "../game-map.ts";
import type { Grounds } from "../kit/grounds.ts";
import { bite, layFoundation, raiseGable } from "../kit/house.ts";
import { disc } from "../kit/landmarks.ts";
import { Front, type Lot } from "../kit/plot.ts";
import { heapRubble, Prop } from "../kit/props.ts";
import { growPine, growSapling } from "../plants.ts";

const { north, east, south } = Front;

const CHAPEL: Lot = [6, 5, 20, 9];
/** The keep: its corner and its side in metres, and in blocks how far one floor is above the other. */
const KEEP = { x: 66, z: 4, side: 14, storey: 8, floors: 3 } as const;

type Bits = readonly (readonly [prop: Prop, at: FlatPlace, front: Front])[];

const BITS: Bits = [
  // In the garden.
  [Prop.statue, [30, 24], south],
  [Prop.bench, [24, 27], north],
  [Prop.bench, [36, 27], north],
  [Prop.bench, [36, 15], south],
  [Prop.brazier, [28, 8], north],
  [Prop.woodpile, [7, 16.5], north],
  [Prop.sledge, [42, 6], east],
  // Around the keep.
  [Prop.sandbags, [60, 21], east],
  [Prop.sandbags, [72, 24], south],
  [Prop.crates, [90, 28], east],
  [Prop.crates, [86, 5], north],
  [Prop.reel, [84, 13], east],
  [Prop.drums, [56, 6], north],
  [Prop.logs, [58, 29], north],
  [Prop.brazier, [70, 21], north],
  [Prop.brazier, [84, 21], north],
  [Prop.car, [90, 15], north],
];

const SAPLINGS: readonly FlatPlace[] = [
  [22, 20],
  [22, 24],
  [38, 20],
  [38, 24],
  [27, 29],
  [33, 29],
  [44, 10],
  [44, 28],
];

/** The garden of the chapel in the west, and the keep in the east. Nothing is higher, and the best is sold here. */
export function buildUpperWard(ward: Grounds): void {
  buildChapel(ward);
  freezePond(ward);
  buildKeep(ward);
  for (const [prop, at, front] of BITS) {
    ward.prop(prop, at, front);
  }
  for (const at of SAPLINGS) {
    growSapling(ward.world, ...ward.columnAt(at));
  }
  growPine(ward.world, ...ward.columnAt([42, 23.5]));
  for (const at of [
    [12, 28],
    [21, 17],
    [45, 15],
    [34, 6],
    [51, 15],
    [51, 24],
    [62, 28],
    [83, 29],
    [92, 9],
    [62, 5],
  ] as const) {
    ward.lampPost(at);
  }
}

/** Two doors and a wall that is gone. Its organ still works, if it is given power. */
function buildChapel(ward: Grounds): void {
  const plot = ward.plot(CHAPEL, south);
  const { width, depth } = plot;
  const eaves = 11;
  layFoundation(plot, Material.stone);
  plot.fill([0, 0, 0], [width, eaves, depth], Material.whitewash);
  plot.fill([0, 0, 0], [width, 2, depth], Material.stone);
  plot.fill([1, 0, 1], [width - 1, eaves, depth - 1], Material.air);
  for (let along = 4; along < width - 3; along += 6) {
    for (const back of [0, depth - 1]) {
      plot.fill([along, 4, back], [along + 2, 9, back + 1], Material.air);
    }
  }
  raiseGable(plot, { walls: Material.whitewash, roof: Material.slate }, eaves);
  for (const back of [0, depth - 1]) {
    plot.fill([18, 0, back], [22, 6, back + 1], Material.air);
  }
  for (const along of [8, 12, 26, 30]) {
    plot.fill([along, 0, 3], [along + 1, 1, 8], Material.wood);
    plot.fill([along, 0, depth - 8], [along + 1, 1, depth - 3], Material.wood);
  }
  bite(plot, [width - 1, 4, 9], 6);
  heapRubble(plot, [width + 2, 9], 3);
  const [x, z] = CHAPEL;
  ward.lamp([x + 4, 8, z + 4]);
  ward.lamp([x + 14, 8, z + 4]);
  // A turret with a bell on its ridge.
  ward.fill([x + 2, 20, z + 3], [x + 4, 27, z + 5], Material.wood);
  ward.fill([x + 1.5, 27, z + 2.5], [x + 4.5, 28, z + 5.5], Material.slate);
  ward.fill([x + 2.5, 22, z + 2.5], [x + 3.5, 25, z + 5.5], Material.copper);
}

function freezePond(ward: Grounds): void {
  const middle = ward.columnAt([37, 9.5]);
  const level = ward.world.groundAt(...middle);
  disc(ward.world, middle, 8, [level - 1, level], Material.stone);
  disc(ward.world, middle, 7, [level - 1, level], Material.ice);
}

/** Three floors, one above the other, and a roof with a battlement. Stairs lead up along its walls. */
function buildKeep(ward: Grounds): void {
  const { x, z, side, storey, floors } = KEEP;
  const [right, front] = [x + side, z + side];
  const top = storey * floors;
  ward.fill([x, -6, z], [right, top + 2, front], Material.stone);
  ward.fill([x + 1, 0, z + 1], [right - 1, top + 2, front - 1], Material.air);
  ward.fill([x + 1, -1, z + 1], [right - 1, 0, front - 1], Material.wood);
  for (let floor = 1; floor <= floors; floor += 1) {
    ward.fill([x + 1, storey * floor - 1, z + 1], [right - 1, storey * floor, front - 1], Material.wood);
    buildFlight(ward, floor);
  }
  cutKeep(ward);
  // Corners that stand out a little, and merlons.
  for (const [cornerX, cornerZ] of [
    [x - 0.5, z - 0.5],
    [right - 1.5, z - 0.5],
    [x - 0.5, front - 1.5],
    [right - 1.5, front - 1.5],
  ] as const) {
    ward.fill([cornerX, top - 6, cornerZ], [cornerX + 2, top + 4, cornerZ + 2], Material.sootyBrick);
  }
  for (let along = 3; along < side - 2; along += 2) {
    ward.fill([x + along, top + 2, z], [x + along + 1, top + 3, z + 1], Material.stone);
    ward.fill([x + along, top + 2, front - 1], [x + along + 1, top + 3, front], Material.stone);
    ward.fill([x, top + 2, z + along], [x + 1, top + 3, z + along + 1], Material.stone);
    ward.fill([right - 1, top + 2, z + along], [right, top + 3, z + along + 1], Material.stone);
  }
  ward.fill([x + 6.5, top, z + 6.5], [x + 7.5, top + 12, z + 7.5], Material.wood);
  ward.fill([x + 7.5, top + 8, z + 6.5], [x + 10.5, top + 12, z + 7], Material.cloth);
  furnishKeep(ward);
}

/** The first and the third run south to north along the eastern wall, the second north to south along the western one. */
function buildFlight(ward: Grounds, floor: number): void {
  const { x, z, side, storey } = KEEP;
  const isEast = floor % 2 === 1;
  const left = isEast ? x + side - 3 : x + 1;
  const bottom = storey * (floor - 1);
  const [from, to] = isEast ? [z + 2, z + 2 + storey] : [z + side - 2 - storey, z + side - 2];
  ward.fill([left, storey * floor - 1, from], [left + 2, storey * floor, to], Material.air);
  for (let step = 0; step < storey; step += 1) {
    const row = isEast ? to - 1 - step : from + step;
    ward.fill([left, bottom, row], [left + 2, bottom + step + 1, row + 1], Material.wood);
  }
}

/** Doors in the south and the west, windows that the dead climb to, and slits. */
function cutKeep(ward: Grounds): void {
  const { x, z, side, storey } = KEEP;
  const [right, front] = [x + side, z + side];
  ward.fill([x + 5.5, 0, front - 1], [x + 8.5, 6, front], Material.air);
  ward.fill([x, 0, z + 5.5], [x + 1, 6, z + 8.5], Material.air);
  for (const at of [3, 9]) {
    ward.fill([x + at, storey + 2, front - 1], [x + at + 2, storey + 6, front], Material.air);
    ward.fill([x + at, storey + 2, z], [x + at + 2, storey + 6, z + 1], Material.air);
  }
  ward.fill([right - 1, storey + 2, z + 11], [right, storey + 6, z + 12.5], Material.air);
  for (const at of [4, 9]) {
    ward.fill([x + at, storey * 2 + 2, front - 1], [x + at + 1, storey * 2 + 6, front], Material.air);
    ward.fill([x + at, storey * 2 + 2, z], [x + at + 1, storey * 2 + 6, z + 1], Material.air);
  }
  ward.fill([x + 5, 6, front], [x + 9, 7, front + 0.5], Material.slate);
}

function furnishKeep(ward: Grounds): void {
  const { x, z, storey } = KEEP;
  for (const [floor, places] of [
    [
      0,
      [
        [3, 3],
        [9, 11],
      ],
    ],
    [
      1,
      [
        [6, 3],
        [6, 10],
      ],
    ],
    [
      2,
      [
        [6, 3],
        [6, 10],
      ],
    ],
  ] as const) {
    for (const [asideX, asideZ] of places) {
      ward.lamp([x + asideX, storey * (floor + 1) - 2, z + asideZ]);
    }
  }
  ward.fill([x + 5, storey, z + 5.5], [x + 8, storey + 2, z + 7.5], Material.wood);
  ward.fill([x + 1, storey * 2, z + 1], [x + 3, storey * 2 + 1, z + 4], Material.cloth);
  ward.fill([x + 9, storey * 2, z + 11], [x + 11, storey * 2 + 2, z + 13], Material.wood);
}
