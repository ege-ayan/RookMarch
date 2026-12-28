import { WORLD_BLOCKS } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { type Cover, layGround, paveArea, paveWay } from "../groundwork.ts";
import { Front } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { BLOCKS, inBlocks } from "../layout.ts";
import { growTree } from "../plants.ts";
import { scatter } from "../terrain.ts";
import { CORNER, type Island, inWorld, LAND, ORIGIN } from "./island.ts";
import { isLand, SLIPWAY, TIDE } from "./lie-of-the-land.ts";

const cobbles: Cover = (x, z) => (scatter(x >> 1, z >> 1) % 8 === 0 ? Material.gravel : Material.stone);
const flags: Cover = (x, z) => (scatter(x >> 2, z >> 2) % 5 === 0 ? Material.stone : Material.concrete);
const boards: Cover = (_, z) => (z % 4 === 0 ? Material.gravel : Material.wood);

/** Around the island one wades, and here and there the sand looks out of the water. */
const SEA_LEVEL = ORIGIN.level - TIDE;
const SANDBANKS: readonly { at: FlatPlace; reach: number }[] = [
  { at: [50, 88], reach: 9 },
  { at: [22, 84], reach: 5 },
  { at: [82, 83], reach: 6 },
  { at: [104, 48], reach: 6 },
  { at: [104, 14], reach: 4 },
  { at: [30, -3], reach: 5 },
  { at: [66, -4], reach: 6 },
];

const WAYS: readonly { places: readonly FlatPlace[]; width: number }[] = [
  {
    places: [
      [16, 38],
      [16, 21],
      [38, 24],
      [50, 21],
      [70, 20],
    ],
    width: 8,
  },
  {
    places: [
      [50, 38],
      [50, 21],
    ],
    width: 8,
  },
  {
    places: [
      [74, 20],
      [80, 28],
      [86, 38],
    ],
    width: 5,
  },
];

/** Out on the sand, where the dead come from. */
const BITS: readonly (readonly [prop: Prop, at: FlatPlace, front: Front])[] = [
  [Prop.boat, [43, 87], Front.north],
  [Prop.boat, [57, 90], Front.east],
  [Prop.boat, [22, 84], Front.south],
  [Prop.boulder, [83, 82], Front.north],
  [Prop.boat, [104, 48], Front.north],
  [Prop.boulder, [66, -4], Front.north],
  [Prop.boat, [29, -3], Front.east],
  [Prop.beams, [64, 83], Front.north],
];

export function layLand(world: VoxelWorld): void {
  layGround(world, { surface: coverAt, below: Material.stone });
  for (const { places, width } of WAYS) {
    paveWay(world, places.map(inWorld).map(inBlocks), width, cobbles);
  }
  paveRect(world, [LAND.west, 39.5], [LAND.east, LAND.south], flags);
  paveRect(world, [SLIPWAY.west, SLIPWAY.top], [SLIPWAY.east, SLIPWAY.bottom], boards);
}

function paveRect(world: VoxelWorld, from: FlatPlace, to: FlatPlace, cover: Cover): void {
  paveArea(world, inBlocks(inWorld(from)), inBlocks(inWorld(to)), cover);
}

function coverAt(x: number, z: number): Material {
  const [east, south] = [x / BLOCKS - CORNER.x, z / BLOCKS - CORNER.z];
  if (isLand(east, south)) {
    return scatter(x >> 2, z >> 2) % 6 === 0 ? Material.sand : Material.grass;
  }
  const isBank = SANDBANKS.some(({ at, reach }) => {
    return Math.hypot(east - at[0], south - at[1]) < reach + (scatter(x >> 2, z >> 2) % 3);
  });
  if (isBank) {
    return Material.sand;
  }
  return south > 200 ? Material.grass : Material.water;
}

export function strewLand(island: Island): void {
  const { world } = island;
  for (const [prop, at, front] of BITS) {
    island.prop(prop, at, front);
  }
  // What the tide has left on the piles of the quays.
  const edge = (from: number, to: number, build: (along: number) => void): void => {
    for (let along = from + 2; along < to; along += 4) {
      build(along);
    }
  };
  edge(LAND.west, LAND.east, (along) => {
    if (along < SLIPWAY.west - 1 || along > SLIPWAY.east) {
      island.post([along, -TIDE, LAND.south], TIDE + 1, Material.wood);
    }
    island.post([along, -TIDE, LAND.north - 0.5], TIDE + 1, Material.wood);
  });
  edge(LAND.north, LAND.south, (along) => {
    island.post([LAND.east, -TIDE, along], TIDE + 1, Material.wood);
  });
  for (let z = (CORNER.z + 235) * BLOCKS; z < WORLD_BLOCKS.z - 20; z += 17) {
    for (let x = 20; x < WORLD_BLOCKS.x - 20; x += 17) {
      const [treeX, treeZ] = [x + (scatter(x, z) % 11), z + (scatter(z, x) % 11)];
      if (world.groundAt(treeX, treeZ) > SEA_LEVEL + 2 && scatter(treeX, treeZ) % 3 > 0) {
        growTree(world, treeX, treeZ);
      }
    }
  }
}
