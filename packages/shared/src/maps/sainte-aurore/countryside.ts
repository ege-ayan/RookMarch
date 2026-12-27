import { WORLD_BLOCKS } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { type Cover, layGround, paveArea, paveWay } from "../groundwork.ts";
import { Front } from "../kit/plot.ts";
import { Prop, placeProp } from "../kit/props.ts";
import { BLOCKS, inBlocks } from "../layout.ts";
import { growFruitTree, growHedge, growTree } from "../plants.ts";
import { scatter, woodland } from "../terrain.ts";
import { LANE } from "./lie-of-the-land.ts";

type Way = { places: readonly FlatPlace[]; width: number; cover: Cover };

const cobbles: Cover = (x, z) => (scatter(x >> 1, z >> 1) % 9 === 0 ? Material.gravel : Material.stone);
const gravel: Cover = (x, z) => (scatter(x >> 2, z >> 2) % 7 === 0 ? Material.soil : Material.gravel);
const mud: Cover = (x, z) => (scatter(x >> 2, z >> 1) % 4 === 0 ? Material.soil : Material.mud);
const earth: Cover = (x, z) => (scatter(x >> 2, z >> 2) % 5 === 0 ? Material.grass : Material.soil);
const stubble: Cover = (_, z) => ((z >> 2) % 3 === 0 ? Material.soil : Material.hay);
const furrows: Cover = (x) => (x % 4 < 2 ? Material.soil : Material.mud);
const strip: Cover = (x, z) => (scatter(x >> 3, z >> 2) % 5 === 0 ? Material.soil : Material.grass);

/** In metres. No two pieces of the main street lie in one line, so that nobody sees along all of it. */
const WAYS: readonly Way[] = [
  { places: LANE, width: 3, cover: earth },
  // The tank road, with a bend around the rise in the middle.
  {
    places: [
      [60, 220],
      [204, 220],
      [216, 236],
      [296, 236],
      [308, 220],
      [452, 220],
    ],
    width: 8,
    cover: mud,
  },
  {
    places: [
      [28, 168],
      [140, 168],
      [212, 168],
    ],
    width: 7,
    cover: gravel,
  },
  {
    places: [
      [300, 138],
      [372, 138],
      [484, 138],
    ],
    width: 7,
    cover: gravel,
  },
  {
    places: [
      [212, 100],
      [212, 238],
    ],
    width: 8,
    cover: cobbles,
  },
  {
    places: [
      [300, 98],
      [300, 238],
    ],
    width: 8,
    cover: cobbles,
  },
  {
    places: [
      [212, 153],
      [300, 153],
    ],
    width: 8,
    cover: cobbles,
  },
  // The lanes behind the houses, and the one past the graveyard.
  {
    places: [
      [180, 100],
      [180, 220],
    ],
    width: 4,
    cover: earth,
  },
  {
    places: [
      [332, 100],
      [332, 220],
    ],
    width: 4,
    cover: earth,
  },
  {
    places: [
      [180, 125],
      [198, 125],
      [214, 128],
    ],
    width: 4,
    cover: earth,
  },
  {
    places: [
      [214, 129],
      [238, 129],
      [300, 129],
      [332, 119],
    ],
    width: 4,
    cover: gravel,
  },
  {
    places: [
      [88, 220],
      [80, 168],
    ],
    width: 6,
    cover: mud,
  },
  {
    places: [
      [424, 220],
      [432, 138],
    ],
    width: 6,
    cover: mud,
  },
];

/** North-western and south-eastern corners, in metres. */
const AREAS: readonly { from: FlatPlace; to: FlatPlace; cover: Cover }[] = [
  { from: [231, 137], to: [282, 173], cover: cobbles },
  { from: [130, 200], to: [166, 214], cover: stubble },
  { from: [170, 226], to: [206, 248], cover: furrows },
  { from: [218, 202], to: [254, 216], cover: stubble },
  { from: [310, 226], to: [342, 248], cover: stubble },
  { from: [346, 200], to: [380, 214], cover: furrows },
  { from: [72, 208], to: [104, 234], cover: mud },
  { from: [408, 208], to: [440, 234], cover: mud },
  { from: [14, 88], to: [40, 230], cover: strip },
  { from: [472, 88], to: [498, 230], cover: strip },
];

/** Both ends, in metres. The gaps between them are gates. */
const HEDGES: readonly (readonly [FlatPlace, FlatPlace])[] = [
  // Around the fight, open where the roads leave it.
  [
    [126, 78],
    [250, 78],
  ],
  [
    [262, 78],
    [386, 78],
  ],
  [
    [126, 78],
    [126, 96],
  ],
  [
    [126, 106],
    [126, 160],
  ],
  [
    [126, 176],
    [126, 212],
  ],
  [
    [126, 228],
    [126, 250],
  ],
  [
    [386, 78],
    [386, 96],
  ],
  [
    [386, 106],
    [386, 130],
  ],
  [
    [386, 146],
    [386, 212],
  ],
  [
    [386, 228],
    [386, 250],
  ],
  [
    [126, 250],
    [250, 250],
  ],
  [
    [262, 250],
    [388, 250],
  ],
  // Between the village and the southern fields.
  [
    [130, 199],
    [144, 199],
  ],
  [
    [164, 199],
    [176, 199],
  ],
  [
    [185, 193],
    [206, 193],
  ],
  [
    [218, 193],
    [234, 193],
  ],
  [
    [240, 193],
    [270, 193],
  ],
  [
    [276, 193],
    [294, 193],
  ],
  [
    [306, 193],
    [327, 193],
  ],
  [
    [337, 199],
    [348, 199],
  ],
  [
    [356, 199],
    [382, 199],
  ],
  // From field to field: the road passes through the gaps, and there is a second one for people.
  [
    [168, 200],
    [168, 206],
  ],
  [
    [168, 211],
    [168, 215],
  ],
  [
    [168, 225],
    [168, 238],
  ],
  [
    [168, 243],
    [168, 249],
  ],
  [
    [212, 241],
    [212, 249],
  ],
  [
    [236, 197],
    [236, 210],
  ],
  [
    [236, 215],
    [236, 230],
  ],
  [
    [276, 197],
    [276, 212],
  ],
  [
    [276, 217],
    [276, 230],
  ],
  [
    [256, 242],
    [256, 250],
  ],
  [
    [300, 241],
    [300, 249],
  ],
  [
    [344, 200],
    [344, 206],
  ],
  [
    [344, 211],
    [344, 215],
  ],
  [
    [344, 225],
    [344, 236],
  ],
  [
    [344, 241],
    [344, 249],
  ],
  // In front of where the teams start.
  [
    [142, 82],
    [142, 93],
  ],
  [
    [370, 82],
    [370, 93],
  ],
  [
    [146, 232],
    [146, 243],
  ],
  [
    [366, 232],
    [366, 243],
  ],
  // Around the orchards.
  [
    [176, 80],
    [176, 91],
  ],
  [
    [232, 80],
    [232, 88],
  ],
  [
    [280, 80],
    [280, 88],
  ],
  [
    [336, 80],
    [336, 90],
  ],
  [
    [172, 108],
    [172, 120],
  ],
  [
    [340, 106],
    [340, 120],
  ],
];

/** Corners of orchards, in metres. */
const ORCHARDS: readonly (readonly [FlatPlace, FlatPlace])[] = [
  [
    [180, 82],
    [230, 91],
  ],
  [
    [284, 82],
    [334, 90],
  ],
  [
    [132, 106],
    [154, 116],
  ],
  [
    [362, 146],
    [382, 160],
  ],
  [
    [310, 200],
    [340, 212],
  ],
  [
    [174, 200],
    [206, 212],
  ],
];

export function layLand(world: VoxelWorld): void {
  layGround(world, { surface: Material.grass, below: Material.soil });
  for (const { from, to, cover } of AREAS) {
    paveArea(world, inBlocks(from), inBlocks(to), cover);
  }
  for (const { places, width, cover } of WAYS) {
    paveWay(world, places.map(inBlocks), width * BLOCKS, cover);
  }
}

export function growPlants(world: VoxelWorld): void {
  growWoods(world);
  for (const [from, to] of HEDGES) {
    growHedge(world, inBlocks(from), inBlocks(to));
  }
  for (const [from, to] of ORCHARDS) {
    for (let z = from[1]; z <= to[1]; z += 5) {
      for (let x = from[0] + (z % 2) * 2; x <= to[0]; x += 6) {
        growFruitTree(world, x * BLOCKS, z * BLOCKS);
      }
    }
  }
}

/** Trees stand outside the fight only, away from the roads and airfields. */
function growWoods(world: VoxelWorld): void {
  const spacing = 13;
  for (let z = spacing; z < WORLD_BLOCKS.z - spacing; z += spacing) {
    for (let x = spacing; x < WORLD_BLOCKS.x - spacing; x += spacing) {
      const [treeX, treeZ] = [x + (scatter(x, z) % 7), z + (scatter(z, x) % 7)];
      const isDense = woodland(treeX, treeZ) > 0.5 || scatter(treeX, treeZ) % 9 === 0;
      if (isDense && isWild(treeX / BLOCKS, treeZ / BLOCKS)) {
        growTree(world, treeX, treeZ);
      }
    }
  }
}

function isWild(x: number, z: number): boolean {
  const isInFight = x > 118 && x < 394 && z > 70 && z < 258;
  const isOnAirfield = (x < 56 || x > 456) && z > 74 && z < 242;
  const isOnRoad = x > 40 && x < 472 && z > 126 && z < 244;
  return !(isInFight || isOnAirfield || isOnRoad);
}

/** Plane trees on the square, in metres. Their trunks are cover, and pilots see less through their crowns. */
const SQUARE_TREES: readonly FlatPlace[] = [
  [243, 150],
  [250, 161],
  [263, 150],
  [270, 161],
];

/** Garden walls: both ends, in metres. */
const WALLS: readonly (readonly [FlatPlace, FlatPlace])[] = [
  [
    [241, 102],
    [254, 102],
  ],
  [
    [259, 102],
    [274, 102],
  ],
  [
    [274, 102],
    [274, 110],
  ],
  [
    [241, 102],
    [241, 109],
  ],
  [
    [184, 123],
    [193, 123],
  ],
  [
    [195, 145],
    [195, 149],
  ],
  [
    [184, 164],
    [193, 164],
  ],
  [
    [230, 116],
    [230, 125],
  ],
  [
    [230, 188],
    [246, 188],
  ],
  [
    [280, 118],
    [280, 126],
  ],
  [
    [262, 189],
    [276, 189],
  ],
  [
    [316, 118],
    [328, 118],
  ],
  [
    [316, 142],
    [328, 142],
  ],
  [
    [315, 160],
    [315, 170],
  ],
  [
    [164, 172],
    [176, 172],
  ],
  [
    [336, 134],
    [349, 134],
  ],
];

/** Where a street lamp stands, in metres. */
const LAMPS: readonly FlatPlace[] = [
  [207, 150],
  [217, 158],
  [207, 122],
  [217, 172],
  [232, 139],
  [280, 139],
  [232, 171],
  [280, 171],
  [295, 158],
  [305, 132],
  [295, 116],
  [305, 170],
  [190, 163],
  [322, 143],
];

type Placed = readonly [prop: Prop, x: number, z: number, front?: Front];

/** In metres. */
const PROPS: readonly Placed[] = [
  // The square.
  [Prop.well, 256, 155],
  [Prop.stall, 240, 142],
  [Prop.stall, 247, 142],
  [Prop.stall, 268, 166, Front.south],
  [Prop.cart, 262, 143],
  [Prop.crates, 238, 163],
  [Prop.sandbags, 246, 166, Front.north],
  [Prop.sandbags, 267, 148, Front.south],
  [Prop.crates, 276, 153],
  [Prop.lorry, 250, 171],
  // The Rue du Moulin and the Rue de la Gare.
  [Prop.wreck, 213, 118, Front.east],
  [Prop.sandbags, 210, 142, Front.south],
  [Prop.cart, 214, 182, Front.east],
  [Prop.crates, 210, 196],
  [Prop.wreck, 299, 188, Front.west],
  [Prop.sandbags, 302, 164, Front.north],
  [Prop.cart, 298, 124, Front.west],
  [Prop.crates, 302, 106],
  // The western street, and the eastern one.
  [Prop.lorry, 174, 170],
  [Prop.sandbags, 164, 166, Front.east],
  [Prop.crates, 188, 166],
  [Prop.woodpile, 201, 171],
  [Prop.lorry, 338, 136, Front.south],
  [Prop.sandbags, 346, 140, Front.west],
  [Prop.crates, 324, 140],
  [Prop.woodpile, 310, 135],
  // The lanes behind the houses.
  [Prop.trough, 178, 112, Front.east],
  [Prop.woodpile, 182, 144, Front.east],
  [Prop.crates, 178, 158],
  [Prop.drums, 182, 190],
  [Prop.trough, 334, 128, Front.east],
  [Prop.woodpile, 330, 150, Front.east],
  [Prop.crates, 334, 170],
  [Prop.drums, 330, 192],
  [Prop.crates, 196, 124],
  [Prop.cart, 230, 128],
  [Prop.rubble, 277, 127],
  [Prop.crates, 316, 124],
  // Farmyards.
  [Prop.cart, 164, 186],
  [Prop.well, 168, 178],
  [Prop.hayBale, 166, 192],
  [Prop.trough, 146, 178],
  [Prop.cart, 346, 120],
  [Prop.well, 342, 128],
  [Prop.hayBale, 346, 114],
  [Prop.trough, 366, 128],
  [Prop.crates, 150, 128],
  [Prop.drums, 170, 132],
  [Prop.crates, 352, 170],
  [Prop.drums, 342, 172],
  [Prop.woodpile, 164, 146],
  [Prop.hayBale, 152, 150],
  [Prop.crates, 160, 154],
  [Prop.woodpile, 360, 166],
  [Prop.hayBale, 366, 180],
  [Prop.crates, 356, 188],
  // The southern fields.
  [Prop.hayBale, 142, 206],
  [Prop.hayBale, 148, 230],
  [Prop.hayBale, 158, 240],
  [Prop.cart, 138, 226],
  [Prop.hayBale, 184, 216],
  [Prop.wreck, 192, 224],
  [Prop.hayBale, 180, 236],
  [Prop.crates, 198, 242],
  [Prop.hayBale, 224, 206],
  [Prop.hayBale, 230, 226],
  [Prop.hayBale, 244, 206],
  [Prop.crates, 248, 226],
  [Prop.wreck, 262, 240],
  [Prop.hayBale, 266, 206],
  [Prop.cart, 264, 220],
  [Prop.hayBale, 286, 206],
  [Prop.hayBale, 284, 226],
  [Prop.crates, 290, 246],
  [Prop.wreck, 322, 218, Front.south],
  [Prop.hayBale, 316, 232],
  [Prop.hayBale, 334, 240],
  [Prop.hayBale, 356, 208],
  [Prop.cart, 366, 226],
  [Prop.hayBale, 354, 232],
  [Prop.hayBale, 370, 242],
  // Between the lane and the village.
  [Prop.hayBale, 146, 90],
  [Prop.hayBale, 164, 86],
  [Prop.crates, 206, 90],
  [Prop.woodpile, 244, 88],
  [Prop.hayBale, 256, 84],
  [Prop.woodpile, 268, 89],
  [Prop.hayBale, 308, 104],
  [Prop.hayBale, 348, 88],
  [Prop.hayBale, 368, 90],
  [Prop.crates, 274, 104],
  [Prop.crates, 232, 106],
  // Depots and airfields.
  [Prop.crates, 76, 210],
  [Prop.drums, 82, 232],
  [Prop.lorry, 98, 232],
  [Prop.crates, 436, 210],
  [Prop.drums, 430, 232],
  [Prop.lorry, 414, 232],
  [Prop.tent, 48, 140],
  [Prop.tent, 48, 150],
  [Prop.lorry, 50, 180, Front.east],
  [Prop.drums, 46, 190],
  [Prop.tent, 464, 150],
  [Prop.tent, 464, 160],
  [Prop.lorry, 462, 120, Front.east],
  [Prop.drums, 466, 112],
];

export function placeProps(world: VoxelWorld): void {
  for (const [prop, x, z, front = Front.north] of PROPS) {
    placeProp(world, { prop, x: x * BLOCKS, z: z * BLOCKS, front });
  }
  layGraves(world);
  for (const [x, z] of SQUARE_TREES) {
    growTree(world, x * BLOCKS, z * BLOCKS);
  }
  for (const [from, to] of WALLS) {
    buildWall(world, inBlocks(from), inBlocks(to));
  }
  for (const [x, z] of LAMPS) {
    raiseLamp(world, inBlocks([x, z]));
  }
}

/** To crouch behind. One end or the other has crumbled a little. */
function buildWall(world: VoxelWorld, from: FlatPlace, to: FlatPlace): void {
  for (let z = from[1]; z <= to[1]; z += 1) {
    for (let x = from[0]; x <= to[0]; x += 1) {
      const low = world.groundAt(x, z);
      const height = scatter(x >> 2, z >> 2) % 5 === 0 ? 1 : 2;
      world.fill({ from: [x, low, z], to: [x + 1, low + height, z + 1] }, Material.stone);
    }
  }
}

function raiseLamp(world: VoxelWorld, [x, z]: FlatPlace): void {
  const low = world.groundAt(x, z);
  world.fill({ from: [x, low, z], to: [x + 1, low + 7, z + 1] }, Material.metal);
  world.fill({ from: [x, low + 7, z], to: [x + 1, low + 8, z + 1] }, Material.plaster);
  world.fill({ from: [x, low + 8, z], to: [x + 1, low + 9, z + 1] }, Material.metal);
}

/** Low stones in rows between the church and the lane. */
function layGraves(world: VoxelWorld): void {
  for (let z = 103; z <= 109; z += 3) {
    for (let x = 244; x <= 270; x += 3) {
      if (scatter(x, z) % 5 !== 0) {
        const [blockX, blockZ] = inBlocks([x, z]);
        const low = world.groundAt(blockX, blockZ);
        const height = 2 + (scatter(z, x) % 2);
        world.fill({ from: [blockX, low, blockZ], to: [blockX + 2, low + height, blockZ + 1] }, Material.stone);
      }
    }
  }
}
