import { Material } from "#/world/material.ts";

import type { FlatPlace } from "../game-map.ts";
import { buildHouse, STOREY, State } from "../kit/house.ts";
import { Front, type Lot } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { BLOCKS } from "../layout.ts";
import type { Village } from "./village.ts";

const { north, east, south } = Front;

const MILL: Lot = [57, 43, 14, 11];
const SHED: Lot = [77, 53, 16, 12];

/** The mill with its wheel, the forge, and a shed where someone was mending a tank. */
export function buildWorkshop(village: Village): void {
  buildMill(village);
  buildForge(village);
  buildTankShed(village);
  layBridge(village);
  for (const [prop, at, front] of BITS) {
    village.prop(prop, at, front);
  }
  for (const at of [
    [69, 66],
    [75, 50],
    [50, 53],
    [91, 47.5],
    [78.5, 44.5],
  ] as const) {
    village.lampPost(at);
  }
}

const BITS: readonly (readonly [prop: Prop, at: FlatPlace, front: Front])[] = [
  [Prop.lorry, [64, 62], south],
  [Prop.woodpile, [61, 57], north],
  [Prop.woodpile, [66, 57], north],
  [Prop.girders, [86, 67], north],
  [Prop.crates, [58, 66], east],
  [Prop.cart, [74, 47], east],
  [Prop.drums, [75, 61], east],
  [Prop.crates, [52, 46], north],
  [Prop.sandbags, [88, 49], south],
  [Prop.coal, [50.5, 50], north],
];

function buildMill(village: Village): void {
  buildHouse(village.plot(MILL, south), {
    storeys: 2,
    walls: Material.stone,
    trim: Material.wood,
    roof: Material.slate,
    state: State.whole,
  });
  const [left, back, width, depth] = MILL;
  const right = left + width;
  // The upper floor is of planks.
  for (const [from, to] of [
    [
      [left, back + depth - 0.5],
      [right, back + depth],
    ],
  ] as const) {
    village.fill([from[0] + 0.5, STOREY - 1, from[1]], [to[0] - 0.5, STOREY + 1, to[1]], Material.wood);
  }
  // Behind it is only the wheel, which would lead people on to the roof. The doors are in both ends.
  village.fill([left + 1, 0, back], [right - 1, STOREY * 2, back + 0.5], Material.stone);
  for (const x of [left, right - 0.5]) {
    village.fill([x, 0, back + 5], [x + 0.5, 5, back + 7], Material.air);
  }
  // Sacks go up through a wide hatch, and so do the dead.
  village.fill([left + 8, STOREY, back + depth - 0.5], [left + 10, STOREY + 5, back + depth], Material.air);
  village.fill([left + 8.5, STOREY + 5, back + depth], [left + 9, STOREY + 6, back + depth + 1.5], Material.wood);
  village.fill([right - 0.5, STOREY, back + 3], [right, STOREY + 5, back + 5], Material.air);
  village.ladder([right, 0, back + 4], [-1, 0], STOREY);
  // Two pairs of stones, and the sacks beside them.
  for (const x of [left + 2, left + 5]) {
    village.fill([x, 0, back + 2], [x + 2, 2, back + 4], Material.stone);
    village.fill([x + 0.5, 2, back + 2.5], [x + 1.5, 3, back + 3.5], Material.wood);
  }
  village.fill([left + 1, STOREY, back + 8], [left + 3, STOREY + 2, back + 10], Material.sandbag);
  village.lamp([left + 6, STOREY - 2, back + 6]);
  village.lamp([left + 6, STOREY * 2 - 2, back + 6]);
  village.lamp([left + 9, 6, back + depth]);
  turnWheel(village, [left + 7, 5, back - 1.5], 7);
  layFlume(village);
}

/** A wheel of so many blocks to its rim, which hangs beside the wall that carries its axle. */
function turnWheel(village: Village, [x, y, z]: readonly [number, number, number], reach: number): void {
  for (let along = -reach - 1; along <= reach; along += 1) {
    for (let up = -reach - 1; up <= reach; up += 1) {
      const [byX, byY] = [along + 0.5, up + 0.5];
      const away = Math.hypot(byX, byY);
      const isRim = away > reach - 1.2 && away < reach + 0.3;
      const isSpoke = away < reach && (Math.abs(byX) < 1 || Math.abs(byY) < 1);
      const isPaddle = away >= reach + 0.3 && away < reach + 1.3 && Math.round(Math.atan2(byY, byX) * 4) % 2 === 0;
      if (isRim || isSpoke || isPaddle) {
        village.fill([x + along / BLOCKS, y + up, z], [x + (along + 1) / BLOCKS, y + up + 1, z + 1], Material.wood);
      }
    }
  }
  village.fill([x - 0.5, y - 1, z], [x + 0.5, y + 1, z + 1.5], Material.rust);
}

/** A trough on stilts that once led the water onto the wheel. */
function layFlume(village: Village): void {
  village.fill([49, 14, 41], [63, 15, 42.5], Material.wood);
  village.fill([49, 15, 41], [63, 16, 41.5], Material.wood);
  village.fill([49, 15, 42], [63, 16, 42.5], Material.wood);
  village.fill([49, 15, 41.5], [63, 16, 42], Material.water);
  for (const x of [49, 53, 57]) {
    village.fill([x, -2, 41], [x + 0.5, 14, 41.5], Material.wood);
    village.fill([x, -2, 42], [x + 0.5, 14, 42.5], Material.wood);
  }
}

/** Open to the east, with a fire that never went out. */
function buildForge(village: Village): void {
  village.fill([49, 0, 58], [49.5, 7, 65], Material.brick);
  village.fill([49, 0, 58], [54, 7, 58.5], Material.brick);
  village.fill([48.5, 7, 57.5], [56.5, 8, 65.5], Material.slate);
  village.fill([49, 8, 58], [55.5, 9, 65], Material.slate);
  for (const z of [58, 61, 64.5]) {
    village.post([55.5, 0, z], 7, Material.wood);
  }
  village.fill([49.5, 0, 62.5], [51.5, 2, 64.5], Material.brick);
  village.fill([49.5, 2, 63], [51, 3, 64], Material.lamp);
  village.fill([49.5, 5, 62.5], [51.5, 13, 64.5], Material.brick);
  // The anvil and the vat.
  village.fill([53, 0, 62.5], [54, 1, 63], Material.wood);
  village.fill([52.5, 1, 62.5], [54.5, 2, 63], Material.metal);
  village.lamp([54, 6, 61]);
}

/** Wide doors to the yard and to the south, a small one in the back, and a hull that never got its turret. */
function buildTankShed(village: Village): void {
  const [left, back, width, depth] = SHED;
  const [right, front] = [left + width, back + depth];
  const top = 9;
  village.fill([left, -1, back], [right, 0, front], Material.concrete);
  village.fill([left, 0, back], [right, top, front], Material.brick);
  village.fill([left + 0.5, 0, back + 0.5], [right - 0.5, top, front - 0.5], Material.air);
  village.fill([left - 0.5, top, back - 0.5], [right + 0.5, top + 1, front + 0.5], Material.rust);
  village.fill([left + 1, top + 1, back + 1], [right - 1, top + 2, front - 1], Material.rust);
  for (const x of [left + 4, left + 10]) {
    village.fill([x, top, back + 3], [x + 2, top + 2, front - 3], Material.air);
  }
  village.fill([left, 0, back + 3], [left + 0.5, 7, back + 9], Material.air);
  village.fill([left + 9, 0, front - 0.5], [left + 13, 7, front], Material.air);
  village.fill([right - 5, 0, back], [right - 3, 5, back + 0.5], Material.air);
  for (let x = left + 2; x < right - 6; x += 3) {
    village.fill([x, 4, back], [x + 1.5, 7, back + 0.5], Material.air);
  }
  village.prop(Prop.tankHull, [left + 7.5, back + 5.5], north);
  village.prop(Prop.lathe, [left + 4, back + 1.5], south);
  village.prop(Prop.drums, [right - 1.5, front - 2.5], east);
  village.fill([left + 1, 0, front - 1.5], [left + 5, 2, front - 0.5], Material.wood);
  village.lamp([left + 3, top - 1, back + 6]);
  village.lamp([left + 12.5, top - 1, back + 6]);
}

/** The road bridge to the hill. */
function layBridge(village: Village): void {
  village.fill([79, -1, 34.5], [85, 0, 43], Material.stone);
  for (const x of [79, 84.5]) {
    village.fill([x, -4, 36], [x + 0.5, 2, 43], Material.stone);
  }
  village.fill([79, -2, 37], [85, -1, 42], Material.stone);
}
