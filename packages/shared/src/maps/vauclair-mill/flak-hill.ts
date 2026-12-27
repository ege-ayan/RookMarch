import { Material } from "#/world/material.ts";

import type { FlatPlace } from "../game-map.ts";
import { Front } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { growFruitTree } from "../plants.ts";
import { boxBetween, type Village } from "./village.ts";

/** None is near enough to a wall for people to get on to it from the crown. */
const TREES: readonly FlatPlace[] = [
  [57, 6],
  [61, 9],
  [57, 12],
  [62, 15],
  [58, 18],
  [65, 20],
  [66, 25],
  [71, 26],
  [65, 6],
  [87, 6],
  [88, 11],
];

/** An orchard on a hill, with a gun on its top that nobody can hold from behind. */
export function buildFlakHill(village: Village): void {
  for (const at of TREES) {
    const [x, , z] = boxBetween([at[0], 0, at[1]], [at[0], 0, at[1]]).from;
    growFruitTree(village.world, x, z);
  }
  buildTelephoneHut(village);
  raiseSearchlight(village, [79, 12]);
  for (const [prop, at, front] of BITS) {
    village.prop(prop, at, front);
  }
  for (const at of [
    [55, 22],
    [85, 30],
    [70, 21],
    [90, 14],
    [66, 9],
  ] as const) {
    village.lampPost(at);
  }
}

const BITS: readonly (readonly [prop: Prop, at: FlatPlace, front: Front])[] = [
  [Prop.sandbags, [75, 23], Front.north],
  [Prop.sandbags, [66, 15], Front.east],
  [Prop.sandbags, [84, 17], Front.west],
  [Prop.crates, [71.5, 9.5], Front.north],
  [Prop.tent, [60, 24], Front.north],
  [Prop.crates, [77, 29], Front.east],
  [Prop.cart, [67, 31], Front.north],
  [Prop.hayBale, [92, 30.5], Front.north],
];

/** Of planks, with a bench and a wire that leads out of its roof. Two doors, as everywhere. */
function buildTelephoneHut(village: Village): void {
  village.fill([87, -1, 26], [92, 0, 30], Material.wood);
  village.fill([87, 0, 26], [92, 6, 30], Material.wood);
  village.fill([87.5, 0, 26.5], [91.5, 6, 29.5], Material.air);
  village.fill([86.5, 6, 25.5], [92.5, 7, 30.5], Material.slate);
  village.fill([87, 0, 27], [87.5, 5, 29], Material.air);
  village.fill([89, 0, 26], [91, 5, 26.5], Material.air);
  village.fill([89, 2, 29.5], [90.5, 4, 30], Material.air);
  village.fill([88, 0, 29], [91, 2, 29.5], Material.wood);
  village.post([91.5, 7, 29.5], 7, Material.wood);
  village.fill([91, 13, 29.5], [92.5, 14, 30], Material.wood);
  village.lamp([89, 5, 28]);
}

/** The gunners' lamp, which one sees from anywhere in the village. */
function raiseSearchlight(village: Village, [east, south]: FlatPlace): void {
  const top = village.world.groundAt(...groundPlace(east, south)) - village.world.groundAt(...groundPlace(20, 90));
  village.fill([east - 0.5, top, south - 0.5], [east + 1, top + 2, south + 1], Material.metal);
  village.post([east, top + 2, south], 2, Material.metal);
  village.fill([east - 0.5, top + 4, south - 0.5], [east + 1, top + 7, south + 0.5], Material.metal);
  village.fill([east - 0.5, top + 4, south + 0.5], [east + 1, top + 7, south + 1], Material.lamp);
}

function groundPlace(east: number, south: number): readonly [number, number] {
  const [x, , z] = boxBetween([east, 0, south], [east, 0, south]).from;
  return [x, z];
}
