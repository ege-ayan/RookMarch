import { Material } from "#/world/material.ts";

import type { FlatPlace } from "../game-map.ts";
import type { Grounds } from "../kit/grounds.ts";
import { buildHouse, State } from "../kit/house.ts";
import { buildBarn } from "../kit/landmarks.ts";
import { Front } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";

const { north, east, south, west } = Front;

/** The walk behind the southern wall: how high it is in blocks, and where it runs, in metres. */
const WALK = { up: 6, from: 92.5, to: 94.5 } as const;

const BITS: readonly (readonly [prop: Prop, at: FlatPlace, front: Front])[] = [
  [Prop.sandbags, [43, 84], south],
  [Prop.sandbags, [53, 84], south],
  [Prop.hedgehog, [41, 90], north],
  [Prop.hedgehog, [55.5, 90], north],
  [Prop.sledge, [28, 88], east],
  [Prop.logs, [66, 71], north],
  [Prop.woodpile, [31, 69], north],
  [Prop.brazier, [40, 76], north],
  [Prop.brazier, [56, 76], north],
  [Prop.brazier, [30, 84], north],
  [Prop.snowman, [36, 71], south],
  [Prop.crates, [26, 74], east],
  [Prop.drums, [70, 80], east],
  [Prop.car, [64, 86], east],
  [Prop.cart, [8, 88], north],
  [Prop.hayBale, [24, 86], north],
  [Prop.hayBale, [88, 88], north],
  [Prop.bench, [48, 72.5], south],
];

/** Where the night begins: stables, a guardhouse, and a gate that stands open. */
export function buildGateWard(ward: Grounds): void {
  buildBarn(ward.plot([5, 73, 16, 11], south), { walls: Material.wood, roof: Material.slate });
  buildHouse(ward.plot([76, 74, 9, 12], west), {
    storeys: 2,
    walls: Material.stone,
    trim: Material.wood,
    roof: Material.slate,
    state: State.holed,
  });
  layWalk(ward);
  curbRamps(ward);
  for (const [prop, at, front] of BITS) {
    ward.prop(prop, at, front);
  }
  for (const at of [
    [42, 88],
    [54, 88],
    [24, 70],
    [72, 70],
    [90, 72],
    [12, 87],
    [66, 78],
  ] as const) {
    ward.lampPost(at);
  }
}

/** Of planks on posts, with stairs beside the gate. Whoever stands on it sees over the wall. */
function layWalk(ward: Grounds): void {
  const { up, from, to } = WALK;
  for (const [start, end] of [
    [8, 33],
    [63, 88],
  ] as const) {
    ward.fill([start, up - 1, from], [end, up, to], Material.wood);
    for (let along = start; along < end; along += 5) {
      ward.post([along, 0, from], up - 1, Material.wood);
    }
    ward.lamp([start + 0.5, up, to - 0.5]);
  }
  for (let step = 0; step < up; step += 1) {
    ward.fill([38 - step, 0, from], [39 - step, step + 1, to], Material.stone);
    ward.fill([57 + step, 0, from], [58 + step, step + 1, to], Material.stone);
  }
}

/** Low walls on both sides of the two ramps to the gates of the middle ward. */
function curbRamps(ward: Grounds): void {
  for (const [left, right] of [
    [12.5, 19],
    [75.5, 82],
  ] as const) {
    for (const side of [left, right]) {
      for (let step = 0; step < 5; step += 1) {
        ward.fill([side, 0, 65.5 + step], [side + 0.5, 7 - step, 66.5 + step], Material.stone);
      }
    }
  }
}
