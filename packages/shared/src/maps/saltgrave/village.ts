import { Material } from "#/world/material.ts";

import type { FlatPlace } from "../game-map.ts";
import { buildLighthouse } from "../kit/harbour.ts";
import { buildHouse, type HouseLook, State } from "../kit/house.ts";
import { Front, type Lot } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { growBush, growTree } from "../plants.ts";
import { type Island, inWorld } from "./island.ts";
import { ROCK } from "./lie-of-the-land.ts";

const { north, east, south } = Front;

const HOUSES: readonly { lot: Lot; front: Front; look: Omit<HouseLook, "roof"> }[] = [
  // The tavern stands on the square, between the cottages of those who fished.
  { lot: [30, 7, 14, 10], front: south, look: look(2, Material.whitewash, State.whole) },
  { lot: [9, 7, 10, 8], front: south, look: look(1, Material.stone, State.holed) },
  { lot: [21, 27, 10, 8], front: north, look: look(1, Material.whitewash, State.whole) },
  { lot: [53, 7, 10, 8], front: south, look: look(2, Material.brick, State.holed) },
  { lot: [58, 26, 10, 8], front: north, look: look(1, Material.stone, State.whole) },
];

function look(storeys: 1 | 2, walls: Material, state: State): Omit<HouseLook, "roof"> {
  return { storeys, walls, trim: Material.wood, state };
}

const BITS: readonly (readonly [prop: Prop, at: FlatPlace, front: Front])[] = [
  [Prop.bench, [34, 18.5], south],
  [Prop.bench, [42, 18.5], south],
  [Prop.drums, [46.5, 9], east],
  [Prop.cart, [24, 20], east],
  [Prop.woodpile, [21, 10], east],
  [Prop.boat, [48, 7], east],
  [Prop.trough, [54, 24], north],
  [Prop.crates, [66, 14], east],
  [Prop.reel, [8, 27], north],
  [Prop.boat, [10, 33], north],
  [Prop.brazier, [40, 27.5], north],
  // On the rock.
  [Prop.sandbags, [82, 34], south],
  [Prop.crates, [92, 34], east],
  [Prop.drums, [76, 8], north],
  [Prop.boat, [92, 7], north],
];

const NETS: readonly FlatPlace[] = [
  [36, 31],
  [36, 34],
  [65, 8],
];

/** A tavern on a square, and the cottages around it. */
export function buildVillage(island: Island): void {
  for (const { lot, front, look: plan } of HOUSES) {
    buildHouse(island.plot(lot, front), { ...plan, roof: Material.slate });
  }
  for (const at of NETS) {
    hangNet(island, at);
  }
  for (const at of [
    [46, 31],
    [26, 7],
    [68, 36],
  ] as const) {
    growTree(island.world, ...island.columnAt(at));
  }
  for (const at of [
    [8, 17],
    [20, 7],
    [64, 23],
    [57, 34],
    [90, 28],
    [77, 27],
  ] as const) {
    growBush(island.world, ...island.columnAt(at));
  }
  for (const [prop, at, front] of BITS) {
    island.prop(prop, at, front);
  }
  for (const at of [
    [28.5, 19],
    [46, 19],
    [12, 21],
    [20, 36],
    [45, 36],
    [55, 19],
    [69, 16],
    [75, 24],
    [81, 36],
    [93, 24],
    [76, 12],
  ] as const) {
    island.lampPost(at);
  }
}

/** Between two posts, to dry. */
function hangNet(island: Island, [at, row]: FlatPlace): void {
  for (const along of [at, at + 5]) {
    island.post([along, 0, row], 5, Material.wood);
  }
  island.fill([at, 4, row], [at + 5.5, 5, row + 0.5], Material.wood);
  for (let along = 0.5; along < 5; along += 1) {
    island.fill([at + along, 2, row], [at + along + 0.5, 4, row + 0.5], Material.cloth);
  }
}

/** Nothing is higher, and one ladder leads up. */
export function buildRock(island: Island): void {
  buildLighthouse(island.world, inWorld(ROCK.middle));
}
