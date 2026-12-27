import { Material } from "#/world/material.ts";

import type { FlatPlace } from "../game-map.ts";
import { buildHouse, type HouseLook, STOREY, State } from "../kit/house.ts";
import { Front, type Lot } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import type { Village } from "./village.ts";

const { north, east, south } = Front;

const INN: Lot = [23, 45, 14, 9];

const HOUSES: readonly { lot: Lot; front: Front; look: HouseLook }[] = [
  {
    lot: INN,
    front: south,
    look: { storeys: 2, walls: Material.plaster, trim: Material.wood, roof: Material.roofTile, state: State.whole },
  },
  // The bakery.
  {
    lot: [6, 57, 12, 7],
    front: north,
    look: { storeys: 1, walls: Material.brick, trim: Material.plaster, roof: Material.roofTile, state: State.whole },
  },
  {
    lot: [6, 44, 11, 8],
    front: south,
    look: { storeys: 1, walls: Material.plaster, trim: Material.brick, roof: Material.slate, state: State.holed },
  },
  {
    lot: [27, 59, 11, 7],
    front: north,
    look: { storeys: 1, walls: Material.stone, trim: Material.plaster, roof: Material.slate, state: State.ruined },
  },
];

const BITS: readonly (readonly [prop: Prop, at: FlatPlace, front: Front])[] = [
  [Prop.cart, [42, 62], north],
  [Prop.stall, [20, 56.5], north],
  [Prop.crates, [25, 62], north],
  [Prop.well, [41, 50], north],
  [Prop.drums, [38.5, 46], east],
  [Prop.sandbags, [40, 57], north],
  [Prop.woodpile, [22, 48], east],
  [Prop.crates, [43.5, 45], south],
  [Prop.hayBale, [15, 66.5], north],
];

/** A bent street between houses, the inn above it, and the stream behind them. */
export function buildStreet(village: Village): void {
  for (const { lot, front, look } of HOUSES) {
    buildHouse(village.plot(lot, front), look);
  }
  finishInn(village);
  for (const [prop, at, front] of BITS) {
    village.prop(prop, at, front);
  }
  // The baker's oven glows in the back, and its chimney smokes no more.
  village.fill([16, 0, 61], [17.5, 4, 63.5], Material.brick);
  village.lamp([16, 1, 62]);
  layFootbridges(village);
  for (const at of [
    [19, 66],
    [38, 58],
    [13, 56],
    [44.5, 53],
    [27.5, 43.5],
  ] as const) {
    village.lampPost(at);
  }
}

/** Three ways up: the stairs, a ladder, and a balcony over the stream that the dead climb. */
function finishInn(village: Village): void {
  const [left, back, width] = INN;
  const right = left + width;
  village.fill([left + 3, STOREY - 1, back - 1.5], [right - 3, STOREY, back], Material.wood);
  village.fill([left + 3, STOREY, back - 1.5], [right - 3, STOREY + 2, back - 1], Material.wood);
  village.fill([left + 6, STOREY, back - 1.5], [left + 8, STOREY + 2, back - 1], Material.air);
  for (const x of [left + 3, right - 3.5]) {
    village.post([x, 0, back - 1.5], STOREY - 1, Material.wood);
  }
  village.fill([left + 6, STOREY, back], [left + 8, STOREY + 5, back + 0.5], Material.air);
  village.fill([left, STOREY, back + 4], [left + 0.5, STOREY + 5, back + 6], Material.air);
  village.ladder([left - 0.5, 0, back + 5], [1, 0], STOREY);
  // Its sign, and a lamp over the door.
  village.fill([left + 11, 7, back + 9], [left + 11.5, 9, back + 10], Material.cloth);
  village.lamp([left + 5, 6, back + 9]);
  village.lamp([left + 7, STOREY - 2, back + 4.5]);
  village.lamp([left + 7, STOREY * 2 - 2, back + 4.5]);
  // The bar below, and beds above.
  village.fill([left + 1.5, 0, back + 2.5], [left + 5, 2, back + 3], Material.wood);
  village.fill([left + 9, STOREY, back + 1], [left + 10, STOREY + 1, back + 3], Material.cloth);
}

function layFootbridges(village: Village): void {
  for (const [from, to] of [
    [9, 11],
    [30, 32],
  ] as const) {
    village.fill([from, -1, 35], [to, 0, 43], Material.wood);
    for (const z of [36.5, 41]) {
      village.fill([from, -3, z], [from + 0.5, -1, z + 0.5], Material.wood);
      village.fill([to - 0.5, -3, z], [to, -1, z + 0.5], Material.wood);
    }
  }
}
