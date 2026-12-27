import { WORLD_BLOCKS } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { type Cover, layGround, paveArea, paveWay } from "../groundwork.ts";
import { buildAdobe, buildHangar } from "../kit/desert.ts";
import { Front, plotOf } from "../kit/plot.ts";
import { BLOCKS, inBlocks } from "../layout.ts";
import { growBush, growPalm } from "../plants.ts";
import { rolling, scatter } from "../terrain.ts";
import { WADI, WADI_REACH } from "./lie-of-the-land.ts";
import { TOWN } from "./town.ts";

const track: Cover = (x, z) => (scatter(x >> 1, z >> 1) % 5 === 0 ? Material.sand : Material.gravel);
const pebbles: Cover = (x, z) => {
  const patch = rolling(x, z, 11) + (scatter(x, z) % 100) * 0.002;
  if (patch < 0.45) {
    return Material.gravel;
  }
  return patch < 0.75 ? Material.sand : Material.clay;
};
const trodden: Cover = (x, z) => (scatter(x >> 2, z >> 1) % 4 === 0 ? Material.gravel : Material.clay);
/** Stony ground between the dunes. */
const plain: Cover = (x, z) => {
  const patch = rolling(x + 700, z, 30) * 0.7 + rolling(x, z + 400, 8) * 0.3;
  return patch > 0.62 ? Material.gravel : Material.sand;
};

/** In metres. Through the town from depot to depot, over the bridge to the hangar, and along the south. */
const ROADS: readonly (readonly [width: number, places: readonly FlatPlace[]])[] = [
  [
    7,
    [
      [92, 236],
      [100, 200],
      [100, 110],
      [116, 93],
      [396, 93],
      [412, 110],
      [412, 200],
      [420, 236],
    ],
  ],
  [
    7,
    [
      [256, 100],
      [256, 178],
    ],
  ],
  [
    8,
    [
      [84, 236],
      [428, 236],
    ],
  ],
  [
    7,
    [
      [256, 200],
      [256, 236],
    ],
  ],
];

export function layDesert(world: VoxelWorld): void {
  layGround(world, { surface: Material.sand, below: Material.sand });
  paveArea(world, inBlocks([118, 52]), inBlocks([394, 262]), plain);
  paveWay(world, WADI.map(inBlocks), (WADI_REACH + 0.5) * 2 * BLOCKS, pebbles);
  paveArea(world, inBlocks(TOWN.from), inBlocks(TOWN.to), trodden);
  for (const [width, places] of ROADS) {
    paveWay(world, places.map(inBlocks), width * BLOCKS, track);
  }
  // The airstrips: one that nobody owns, and one for each side.
  paveArea(world, inBlocks([186, 191]), inBlocks([326, 201]), trodden);
  for (const x of [14, 472]) {
    paveArea(world, inBlocks([x, 88]), inBlocks([x + 26, 230]), trodden);
  }
}

const BRIDGE = { from: [252, 147], to: [260, 167] } as const;

export function buildDesert(world: VoxelWorld): void {
  layBridge(world);
  for (const [x, z] of OUTPOSTS) {
    const look = { storeys: 1, awning: false } as const;
    buildAdobe(plotOf(world, [x, z, 10, 12], Front.east), { ...look, walls: Material.plaster });
    buildAdobe(plotOf(world, [512 - x - 10, z, 10, 12], Front.west), { ...look, walls: Material.clay });
  }
  buildHangar(plotOf(world, [246, 175, 20, 13], Front.south));
  for (const [x, z] of BOULDERS) {
    dropBoulder(world, x * BLOCKS, z * BLOCKS);
    dropBoulder(world, (512 - x) * BLOCKS, z * BLOCKS);
  }
  for (const [x, z] of PALMS) {
    growPalm(world, x * BLOCKS, z * BLOCKS);
    growPalm(world, (512 - x) * BLOCKS, z * BLOCKS);
  }
  growScrub(world);
}

/** Farms before the starts, in metres, so that nobody sees from one to the other. */
const OUTPOSTS: readonly FlatPlace[] = [
  [149, 106],
  [149, 162],
];

/** Its deck breaks, its pillars do not. */
function layBridge(world: VoxelWorld): void {
  const [[west, north], [east, south]] = [inBlocks(BRIDGE.from), inBlocks(BRIDGE.to)];
  const deck = world.groundAt(west, north - 4);
  world.fill({ from: [west, deck - 1, north], to: [east, deck, south] }, Material.stone);
  for (const x of [west, east - 1]) {
    world.fill({ from: [x, deck, north], to: [x + 1, deck + 2, south] }, Material.stone);
    for (const z of [north + 12, south - 14]) {
      world.fill({ from: [x, deck - 10, z], to: [x + 1, deck - 1, z + 2] }, Material.core);
    }
  }
}

/** Those of the western half, in metres. They break the long lines over the plain. */
const BOULDERS: readonly FlatPlace[] = [
  [146, 100],
  [152, 122],
  [146, 134],
  [147, 190],
  [158, 194],
  [170, 114],
  [186, 104],
  [190, 128],
  [198, 140],
  [188, 183],
  [200, 176],
  [163, 166],
  [164, 170],
  [224, 142],
  [228, 178],
  [212, 188],
  [236, 206],
  [188, 212],
  [190, 246],
  [240, 224],
  [146, 224],
];

const PALMS: readonly FlatPlace[] = [
  [160, 176],
  [164, 180],
  [158, 184],
  [168, 174],
  [167, 185],
  [172, 188],
  [155, 180],
  [196, 134],
  [200, 130],
  [203, 136],
  [234, 88],
  [244, 104],
  [174, 142],
  [222, 172],
];

/** A rock as high as a man, wider at its foot. */
function dropBoulder(world: VoxelWorld, x: number, z: number): void {
  const ground = world.groundAt(x, z);
  const [wide, deep] = [3 + (scatter(x, z) % 2), 3 + (scatter(z, x) % 2)];
  world.fill({ from: [x - wide, ground - 1, z - deep], to: [x + wide, ground + 2, z + deep] }, Material.stone);
  world.fill({ from: [x - wide + 1, ground, z - deep], to: [x + wide, ground + 4, z + deep - 1] }, Material.stone);
  world.fill(
    { from: [x - wide + 2, ground, z - deep + 2], to: [x + wide - 1, ground + 5, z + deep - 1] },
    Material.stone,
  );
}

/** Dry bushes here and there, but not in the town. */
function growScrub(world: VoxelWorld): void {
  const spacing = 19;
  for (let z = spacing; z < WORLD_BLOCKS.z - spacing; z += spacing) {
    for (let x = spacing; x < WORLD_BLOCKS.x - spacing; x += spacing) {
      const place = [x + (scatter(x, z) % 11), z + (scatter(z, x) % 11)] as const;
      if (scatter(x + 5, z) % 5 === 0 && isWild(place[0] / BLOCKS, place[1] / BLOCKS)) {
        growBush(world, ...place);
      }
    }
  }
}

function isWild(x: number, z: number): boolean {
  const isInTown = x > TOWN.from[0] - 6 && x < TOWN.to[0] + 6 && z > TOWN.from[1] - 8 && z < TOWN.to[1] + 4;
  const isOnStrip = (x > 180 && x < 332 && z > 172 && z < 206) || ((x < 56 || x > 456) && z > 74 && z < 242);
  const isOnRoad = (z > 86 && z < 100) || (z > 228 && z < 244) || (x > 88 && x < 112) || (x > 400 && x < 424);
  const isAtStart = (x > 126 && x < 146) || (x > 366 && x < 386);
  return !(isInTown || isOnStrip || isOnRoad || isAtStart);
}
