import { WORLD_BLOCKS } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { type Cover, layGround, pave, paveArea, paveWay } from "../groundwork.ts";
import { Front } from "../kit/plot.ts";
import { Prop, placeProp } from "../kit/props.ts";
import { BLOCKS, inBlocks } from "../layout.ts";
import { growPine } from "../plants.ts";
import { scatter, woodland } from "../terrain.ts";
import { CORNER, SIDE } from "./castle.ts";
import { CAUSEWAY, MARGIN, MOAT, moatAt } from "./lie-of-the-land.ts";

/** Trodden snow, with the stones showing through it. */
const trodden: Cover = (x, z) => {
  const lot = scatter(x >> 1, z >> 1) % 7;
  if (lot === 0) {
    return Material.gravel;
  }
  return lot < 3 ? Material.snow : Material.stone;
};
const planks: Cover = (_, z) => (z % 4 === 0 ? Material.slate : Material.wood);

const WAYS: readonly { places: readonly FlatPlace[]; width: number }[] = [
  {
    places: [
      [66, 190],
      [38, 160],
      [56, 130],
      [48, 106],
      [48, 74],
    ],
    width: 9,
  },
  {
    places: [
      [16, 72],
      [48, 78],
      [79, 72],
    ],
    width: 7,
  },
  {
    places: [
      [16, 64],
      [16, 57],
      [33, 58],
    ],
    width: 7,
  },
  {
    places: [
      [16, 57],
      [16, 40],
    ],
    width: 6,
  },
  {
    places: [
      [63, 52],
      [79, 52],
      [79, 40],
    ],
    width: 7,
  },
  {
    places: [
      [79, 52],
      [79, 63],
    ],
    width: 7,
  },
  {
    places: [
      [16, 31],
      [16, 19],
      [46, 19],
    ],
    width: 6,
  },
  {
    places: [
      [49, 19],
      [79, 21],
      [79, 31],
    ],
    width: 6,
  },
];

/** Out in the margin, where the dead come from. */
const BITS: readonly (readonly [prop: Prop, at: FlatPlace, front: Front])[] = [
  [Prop.lorry, [56, 108], Front.north],
  [Prop.sledge, [40, 107.5], Front.east],
  [Prop.logs, [-7, 78], Front.north],
  [Prop.boulder, [-8, 44], Front.north],
  [Prop.boulder, [103, 57], Front.north],
  [Prop.logs, [103, 24], Front.north],
  [Prop.boulder, [28, -8], Front.north],
  [Prop.wreck, [72, -7], Front.east],
];

/** Snow on rock, which is bare where it is steep. */
export function layLand(world: VoxelWorld): void {
  layGround(world, {
    surface: (x, z) => {
      const eastwards = world.groundAt(x + 2, z) - world.groundAt(x - 2, z);
      const southwards = world.groundAt(x, z + 2) - world.groundAt(x, z - 2);
      return Math.max(Math.abs(eastwards), Math.abs(southwards)) > 4 ? Material.stone : Material.snow;
    },
    below: Material.stone,
  });
  for (const { places, width } of WAYS) {
    paveWay(world, places.map(inWorld).map(inBlocks), width, trodden);
  }
  const [from, to] = [inBlocks(inWorld([CAUSEWAY.from, MOAT.from - 2])), inBlocks(inWorld([CAUSEWAY.to, MOAT.to + 1]))];
  paveArea(world, from, to, planks);
  freezeMoat(world);
}

function freezeMoat(world: VoxelWorld): void {
  const [fromX, fromZ] = inBlocks(inWorld([-MARGIN, MOAT.from]));
  const [toX, toZ] = inBlocks(inWorld([SIDE + MARGIN, MOAT.to]));
  for (let z = fromZ; z < toZ; z += 1) {
    for (let x = fromX; x < toX; x += 1) {
      if (moatAt(x / BLOCKS - CORNER.x, z / BLOCKS - CORNER.z) > 0) {
        pave(world, x, z, Material.ice);
      }
    }
  }
}

export function plantLand(world: VoxelWorld): void {
  for (const [prop, at, front] of BITS) {
    const [x, z] = inBlocks(inWorld(at));
    placeProp(world, { prop, x, z, front });
  }
  growWoods(world);
}

/** None so near that it would lead over a wall, and none on the road to the castle. */
function growWoods(world: VoxelWorld): void {
  const spacing = 11;
  for (let z = spacing; z < WORLD_BLOCKS.z - spacing; z += spacing) {
    for (let x = spacing; x < WORLD_BLOCKS.x - spacing; x += spacing) {
      const [treeX, treeZ] = [x + (scatter(x, z) % 8), z + (scatter(z, x) % 8)];
      const [east, south] = [treeX / BLOCKS - CORNER.x, treeZ / BLOCKS - CORNER.z];
      const away = Math.max(-east, east - SIDE, -south, south - SIDE);
      const isOnRoad = south > SIDE && Math.abs(east - 50) < 20;
      if (away > MARGIN / 2 + 1 && woodland(treeX, treeZ) > 0.42 && !isOnRoad) {
        growPine(world, treeX, treeZ);
      }
    }
  }
}

function inWorld([east, south]: FlatPlace): FlatPlace {
  return [CORNER.x + east, CORNER.z + south];
}

/** All that snow falls on, in blocks. */
export const SNOWED: readonly [from: FlatPlace, to: FlatPlace] = [
  inBlocks(inWorld([-MARGIN, -MARGIN])),
  inBlocks(inWorld([SIDE + MARGIN, SIDE + MARGIN])),
];
