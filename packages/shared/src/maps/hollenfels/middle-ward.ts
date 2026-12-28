import { Material } from "#/world/material.ts";

import type { FlatPlace } from "../game-map.ts";
import type { Grounds } from "../kit/grounds.ts";
import { buildHouse, State } from "../kit/house.ts";
import { disc } from "../kit/landmarks.ts";
import { Front } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";

const { north, east, south, west } = Front;

type Bits = readonly (readonly [prop: Prop, at: FlatPlace, front: Front])[];

const KITCHEN_BITS: Bits = [
  [Prop.woodpile, [24, 61], north],
  [Prop.woodpile, [29, 61], north],
  [Prop.crates, [31, 53], east],
  [Prop.drums, [4.5, 57], east],
  [Prop.sledge, [26, 36], north],
  [Prop.trough, [8, 61], north],
  [Prop.cart, [28, 49.5], north],
  [Prop.brazier, [21, 55], north],
  [Prop.snowman, [11, 47], east],
];

const ARMOURY_BITS: Bits = [
  [Prop.fieldGun, [67, 58], south],
  [Prop.tankHull, [88, 58], west],
  [Prop.shells, [66, 47], north],
  [Prop.shells, [70, 47], north],
  [Prop.crates, [72, 60], north],
  [Prop.crates, [92, 53], east],
  [Prop.lorry, [70, 38], east],
  [Prop.tent, [66, 42.5], south],
  [Prop.girders, [87, 62.5], north],
  [Prop.brazier, [74, 54.5], north],
];

/** The kitchens in the west and the armoury in the east. The great hall stands between them. */
export function buildMiddleWard(ward: Grounds): void {
  buildHouse(ward.plot([22, 38.5, 10, 8], south), {
    storeys: 2,
    walls: Material.plaster,
    trim: Material.wood,
    roof: Material.slate,
    state: State.whole,
  });
  buildSmithy(ward);
  freezeFountain(ward, [9, 52]);
  buildHouse(ward.plot([84, 38, 9, 13], west), {
    storeys: 2,
    walls: Material.brick,
    trim: Material.stone,
    roof: Material.slate,
    state: State.holed,
  });
  curbRamps(ward);
  for (const [prop, at, front] of [...KITCHEN_BITS, ...ARMOURY_BITS]) {
    ward.prop(prop, at, front);
  }
  for (const at of [
    [21, 62],
    [12, 41],
    [31, 58.5],
    [4, 46],
    [64, 49],
    [75, 61],
    [83.5, 60],
    [74, 40],
    [93, 60],
  ] as const) {
    ward.lampPost(at);
  }
}

/** A roof on posts against the western wall, with a fire that somebody keeps up. */
function buildSmithy(ward: Grounds): void {
  ward.fill([1.5, -1, 36], [8, 0, 43], Material.stone);
  ward.fill([1.5, 6, 35.5], [8.5, 7, 43.5], Material.slate);
  for (const z of [36, 42.5]) {
    ward.post([7.5, 0, z], 6, Material.wood);
  }
  ward.fill([1.5, 0, 38], [3.5, 2, 41], Material.sootyBrick);
  ward.fill([2, 2, 38.5], [3, 3, 40.5], Material.lamp);
  ward.fill([1.5, 3, 38], [2, 12, 41], Material.sootyBrick);
  ward.fill([5, 0, 37], [6, 2, 37.5], Material.metal);
}

/** It froze while it ran. */
function freezeFountain(ward: Grounds, at: FlatPlace): void {
  const middle = ward.columnAt(at);
  const ground = ward.world.groundAt(...middle);
  disc(ward.world, middle, 5, [ground, ground + 2], Material.stone);
  disc(ward.world, middle, 4, [ground + 1, ground + 2], Material.ice);
  disc(ward.world, middle, 1, [ground + 2, ground + 7], Material.stone);
  disc(ward.world, middle, 2, [ground + 5, ground + 6], Material.ice);
  for (const [x, z] of [
    [-2, 0],
    [1, -2],
    [0, 1],
  ] as const) {
    ward.world.fill(
      { from: [middle[0] + x, ground + 2, middle[1] + z], to: [middle[0] + x + 1, ground + 5, middle[1] + z + 1] },
      Material.ice,
    );
  }
}

/** Low walls on both sides of the two ramps to the gates of the upper ward. */
function curbRamps(ward: Grounds): void {
  for (const [left, right] of [
    [12.5, 19],
    [75.5, 82],
  ] as const) {
    for (const side of [left, right]) {
      for (let step = 0; step < 5; step += 1) {
        ward.fill([side, 0, 33.5 + step], [side + 0.5, 7 - step, 34.5 + step], Material.stone);
      }
    }
  }
}
