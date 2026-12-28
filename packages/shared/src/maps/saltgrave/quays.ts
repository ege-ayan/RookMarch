import { Material } from "#/world/material.ts";

import type { FlatPlace } from "../game-map.ts";
import { buildCrane, buildFreighter } from "../kit/harbour.ts";
import { buildChimney } from "../kit/industry.ts";
import { buildBarn } from "../kit/landmarks.ts";
import { Front } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { buildWorkshop } from "../kit/works.ts";
import type { Island } from "./island.ts";

const { north, east, south, west } = Front;

type Bits = readonly (readonly [prop: Prop, at: FlatPlace, front: Front])[];

/** Of the fish market: posts that carry a roof over the stalls. In metres, and in blocks up. */
const MARKET = { from: [37, 44], to: [47, 55], height: 7 } as const;
/** The boat that nobody will finish: how long and how wide it is, in metres. */
const HULL = { from: 45, length: 16, middle: 75.5, half: 2.5, height: 7 } as const;

const FISH_QUAY: Bits = [
  [Prop.sandbags, [44, 65.5], south],
  [Prop.sandbags, [56, 65.5], south],
  [Prop.crates, [36.5, 60], east],
  [Prop.crates, [63, 60], west],
  [Prop.drums, [62, 70], north],
  [Prop.reel, [38, 70], north],
  [Prop.boat, [59.5, 74], north],
  [Prop.cart, [58, 53], east],
  [Prop.lorry, [60, 42.5], north],
  [Prop.bench, [52, 42], south],
  [Prop.stall, [39.5, 53], north],
  [Prop.brazier, [50, 53], north],
];

const CANNERY: Bits = [
  [Prop.coal, [27, 42.5], north],
  [Prop.crates, [20, 41.5], north],
  [Prop.drums, [30, 48], east],
  [Prop.crates, [10, 73.5], north],
  [Prop.reel, [20, 73.8], north],
  [Prop.wagon, [16, 74.2], north],
  [Prop.sandbags, [28, 74], south],
];

const BOATYARD: Bits = [
  [Prop.logs, [82, 57], east],
  [Prop.logs, [88, 57], east],
  [Prop.woodpile, [70.5, 42], north],
  [Prop.woodpile, [92, 53.5], north],
  [Prop.boat, [70.5, 70], west],
  [Prop.boat, [82, 71], north],
  [Prop.girders, [78, 41.5], north],
  [Prop.beams, [92, 62], east],
  [Prop.drums, [94, 42], east],
  [Prop.brazier, [80.5, 63.5], north],
];

/** Where the night begins: the fish market, over a slipway that all sorts of things come up. */
export function buildFishQuay(island: Island): void {
  const { from, to, height } = MARKET;
  island.fill([from[0] - 1, height, from[1] - 1], [to[0] + 1, height + 1, to[1] + 1], Material.slate);
  island.fill([from[0] + 1, height + 1, from[1] + 1], [to[0] - 1, height + 2, to[1] - 1], Material.slate);
  for (const x of [from[0], (from[0] + to[0]) / 2, to[0] - 0.5]) {
    for (const z of [from[1], to[1] - 0.5]) {
      island.post([x, 0, z], height, Material.wood);
    }
    island.lamp([x, height - 1, (from[1] + to[1]) / 2]);
  }
  setAnchor(island, [57, 46]);
  strew(island, FISH_QUAY, [
    [44, 70],
    [56, 70],
    [35.5, 42],
    [64.5, 48],
    [64.5, 66],
    [35.5, 66],
    [53, 41],
  ]);
}

/** As high as a house, for those who did not come back. */
function setAnchor(island: Island, [x, z]: FlatPlace): void {
  island.fill([x - 1.5, 0, z - 1], [x + 1.5, 1, z + 1], Material.concrete);
  island.fill([x - 0.5, 1, z - 0.5], [x + 0.5, 9, z + 0.5], Material.metal);
  island.fill([x - 1.5, 7, z - 0.5], [x + 1.5, 8, z + 0.5], Material.metal);
  for (const [aside, up] of [
    [1, 1],
    [1.5, 2],
    [2, 3],
  ] as const) {
    island.fill([x - aside - 0.5, up, z - 0.5], [x - aside + 0.5, up + 1, z + 0.5], Material.metal);
    island.fill([x + aside - 0.5, up, z - 0.5], [x + aside + 0.5, up + 1, z + 0.5], Material.metal);
  }
}

/** The hall where fish went into tins, and the freighter that waited for them. */
export function buildCannery(island: Island): void {
  buildWorkshop(island.plot([8, 45, 20, 26], east), {
    panels: Material.brick,
    front: [{ along: 23, width: 8, height: 7 }],
    back: [{ along: 23, width: 6, height: 6 }],
    ends: [{ along: 17, width: 6, height: 6 }],
  });
  const [chimneyX, chimneyZ] = island.columnAt([11, 42]);
  buildChimney(island.world, chimneyX, chimneyZ, 46);
  // Vats, and the belt between them.
  for (const z of [52, 57, 62]) {
    island.fill([12, 0, z], [15, 3, z + 2], Material.metal);
    island.fill([12.5, 2, z + 0.5], [14.5, 3, z + 1.5], Material.water);
  }
  island.fill([20, 2, 51], [21, 3, 65], Material.rust);
  for (const z of [51, 55, 59, 63]) {
    island.post([20, 0, z], 2, Material.metal);
  }
  for (const at of [54, 62] as const) {
    island.lamp([17, 14, at]);
  }
  strew(island, CANNERY, [
    [30.5, 53],
    [30.5, 63],
    [6.5, 48],
    [6.5, 70],
    [24.5, 73.5],
    [20.5, 43.5],
  ]);
}

/** Aground in the west. Whoever wades out to it gets in through its side, and the dead have done so. */
export function berthFreighter(island: Island): void {
  buildFreighter(island.plot([-11, 20, 10, 50], north), { hull: Material.sootyBrick, band: Material.roofTile });
  island.fill([-1, -1, 40.5], [4, 0, 43], Material.wood);
  for (const z of [28, 37, 47]) {
    island.lamp([-6, -2, z]);
  }
  island.lamp([-10.5, 2, 41]);
}

/** A hull on its stocks, a shed, and a crane that lifted the others into the water. */
export function buildBoatyard(island: Island): void {
  const { from, length, middle, half, height } = HULL;
  for (let along = 0; along < length; along += 0.5) {
    // It narrows to the bow in the south, and its ribs are bare on the side that looks at the yard.
    const share = Math.min(1, (length - along) / 5);
    const isRib = along % 2 === 0;
    for (let up = 0; up < height; up += 1) {
      const aside = Math.round(half * share * Math.min(1, 0.45 + up * 0.13) * 2) / 2;
      const z = from + along;
      island.fill([middle - aside - 0.5, up + 1, z], [middle - aside, up + 2, z + 0.5], Material.wood);
      if (isRib || up < 3) {
        island.fill([middle + aside, up + 1, z], [middle + aside + 0.5, up + 2, z + 0.5], Material.wood);
      }
    }
    island.fill(
      [middle - half * share * 0.45, 1, from + along],
      [middle + half * share * 0.45, 2, from + along + 0.5],
      Material.wood,
    );
  }
  for (let along = 1; along < length; along += 4) {
    island.fill([middle - 2, 0, from + along], [middle + 2, 1, from + along + 0.5], Material.core);
  }
  buildBarn(island.plot([84, 42, 9, 11], west), { walls: Material.wood, roof: Material.slate });
  buildCrane(island.plot([87, 66, 7, 7], south));
  strew(island, BOATYARD, [
    [70, 53],
    [70, 63],
    [82, 41],
    [80.5, 54.5],
    [94, 65],
    [78, 73.5],
  ]);
}

function strew(island: Island, bits: Bits, lampPosts: readonly FlatPlace[]): void {
  for (const [prop, at, front] of bits) {
    island.prop(prop, at, front);
  }
  for (const at of lampPosts) {
    island.lampPost(at);
  }
}
