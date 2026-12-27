import { WORLD_BLOCKS } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { type Cover, layGround, pave, paveArea, paveWay } from "../groundwork.ts";
import { Front } from "../kit/plot.ts";
import { Prop, placeProp } from "../kit/props.ts";
import { BLOCKS, inBlocks } from "../layout.ts";
import { growHedge, growTree } from "../plants.ts";
import { scatter, woodland } from "../terrain.ts";
import { cellarAt, MARGIN, streamAt, streamDepth } from "./lie-of-the-land.ts";
import { CORNER, cobbles, earth, gravel, inWorld, mud, SIDE } from "./village.ts";

/** All places are in metres from the corner of the village. */
const WAYS: readonly { places: readonly FlatPlace[]; width: number; cover: Cover }[] = [
  // The road from the south, through the farm to the street, and from there to the church.
  {
    places: [
      [38, 150],
      [26, 120],
      [30, 96],
      [30, 86],
      [22, 70],
      [22, 56],
    ],
    width: 9,
    cover: mud,
  },
  {
    places: [
      [30, 86],
      [44, 82],
      [60, 82],
      [73, 71],
      [73, 60],
      [76, 48],
      [82, 42],
    ],
    width: 7,
    cover: gravel,
  },
  {
    places: [
      [80, 98],
      [80, 84],
      [60, 82],
    ],
    width: 5,
    cover: earth,
  },
  {
    places: [
      [-14, 55],
      [6, 55],
      [22, 56.5],
      [40, 56],
      [58, 56],
      [74, 50],
      [97, 48],
    ],
    width: 8,
    cover: cobbles,
  },
  {
    places: [
      [31, 34],
      [29, 26],
      [24, 16],
      [24, 3],
    ],
    width: 5,
    cover: gravel,
  },
  {
    places: [
      [3, 16],
      [22, 16.5],
      [38, 15],
      [49, 24],
    ],
    width: 3,
    cover: gravel,
  },
  {
    places: [
      [52, 24],
      [62, 24],
      [72, 22],
      [82, 33],
    ],
    width: 4,
    cover: earth,
  },
  {
    places: [
      [15, 44],
      [44, 44],
    ],
    width: 3,
    cover: earth,
  },
];

const HEDGES: readonly (readonly [FlatPlace, FlatPlace])[] = [
  [
    [-30, 112],
    [18, 114],
  ],
  [
    [40, 114],
    [76, 113],
  ],
  [
    [92, 113],
    [130, 116],
  ],
  [
    [-20, -14],
    [40, -16],
  ],
  [
    [60, -16],
    [118, -14],
  ],
];

/** Out in the margin, where the dead come from. */
const BITS: readonly (readonly [prop: Prop, at: FlatPlace, front: Front])[] = [
  [Prop.wreck, [38, 103], Front.north],
  [Prop.hayBale, [58, 103], Front.north],
  [Prop.hayBale, [62, 106], Front.east],
  [Prop.cart, [8, 102], Front.south],
  [Prop.lorry, [-7, 58], Front.east],
  [Prop.hayBale, [103, 70], Front.north],
];

/** Fields around the walls, a wood in the north, and all that is paved inside. */
export function layLand(world: VoxelWorld): void {
  layGround(world, { surface: Material.grass, below: Material.soil });
  for (const { places, width, cover } of WAYS) {
    paveWay(world, places.map(inWorld).map(inBlocks), width * 1, cover);
  }
  const [from, to] = [inWorld([26, 82]), inWorld([58, 90])].map(inBlocks);
  if (from !== undefined && to !== undefined) {
    paveArea(world, from, to, earth);
  }
  fillStream(world);
}

export function plantLand(world: VoxelWorld): void {
  for (const [from, to] of HEDGES) {
    growHedge(world, ...ends(from, to));
  }
  for (const [prop, at, front] of BITS) {
    const [x, z] = inBlocks(inWorld(at));
    placeProp(world, { prop, x, z, front });
  }
  growWoods(world);
}

function ends(from: FlatPlace, to: FlatPlace): readonly [readonly [number, number], readonly [number, number]] {
  return [inBlocks(inWorld(from)), inBlocks(inWorld(to))];
}

function fillStream(world: VoxelWorld): void {
  for (let z = 0; z < WORLD_BLOCKS.z; z += 1) {
    for (let x = 0; x < WORLD_BLOCKS.x; x += 1) {
      const [east, south] = [x / BLOCKS - CORNER.x, z / BLOCKS - CORNER.z];
      const depth =
        Math.abs(south - streamAt(east)) < 8 && cellarAt(east, south) === null ? streamDepth(east, south) : 0;
      if (depth > 0) {
        pave(world, x, z, depth > 1 ? Material.water : Material.mud);
      }
    }
  }
}

/** None so near that it would lead over a wall. */
function growWoods(world: VoxelWorld): void {
  const spacing = 14;
  for (let z = spacing; z < WORLD_BLOCKS.z - spacing; z += spacing) {
    for (let x = spacing; x < WORLD_BLOCKS.x - spacing; x += spacing) {
      const [treeX, treeZ] = [x + (scatter(x, z) % 9), z + (scatter(z, x) % 9)];
      const [east, south] = [treeX / BLOCKS - CORNER.x, treeZ / BLOCKS - CORNER.z];
      const away = Math.max(-east, east - SIDE, -south, south - SIDE);
      const isWood = south < 0 || woodland(treeX, treeZ) > 0.55 || scatter(treeX, treeZ) % 9 === 0;
      const isOnRoad = (Math.abs(east - 30) < 14 && south > SIDE) || (Math.abs(east - 82) < 8 && south > SIDE);
      const isWet = Math.abs(south - streamAt(east)) < 6;
      if (away > MARGIN / 2 && isWood && !isOnRoad && !isWet) {
        growTree(world, treeX, treeZ);
      }
    }
  }
}
