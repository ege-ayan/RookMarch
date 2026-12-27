import { WORLD_BLOCKS } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { raiseLampPost } from "../buildings.ts";
import type { FlatPlace } from "../game-map.ts";
import { type Cover, layGround, paveArea, paveWay } from "../groundwork.ts";
import { Front, plotOf } from "../kit/plot.ts";
import { buildLookout, buildSawmill, digLogBunker } from "../kit/winter.ts";
import { BLOCKS, inBlocks } from "../layout.ts";
import { growBareTree, growFestiveFir, growPine, growSapling } from "../plants.ts";
import { rolling, scatter, wayTo } from "../terrain.ts";
import { ICE_LEVEL, isInFight, RAILWAY } from "./lie-of-the-land.ts";

/** Snow that was cleared or trodden down, with what lies below it showing through in patches. */
function trodden(below: Material, other: Material, share: number): Cover {
  return (x, z) => {
    const patch = rolling(x + 40, z + 80, 9) * 0.8 + (scatter(x, z) % 100) * 0.002;
    if (patch > share) {
      return Material.snow;
    }
    return scatter(x >> 1, z >> 1) % 5 === 0 ? other : below;
  };
}

const street = trodden(Material.stone, Material.gravel, 0.62);
const market = trodden(Material.stone, Material.gravel, 0.5);
const lane = trodden(Material.gravel, Material.mud, 0.48);
const wheelTracks = trodden(Material.mud, Material.gravel, 0.56);
const strip = trodden(Material.gravel, Material.soil, 0.42);
const ballast = trodden(Material.gravel, Material.gravel, 0.6);

type Way = { places: readonly FlatPlace[]; width: number; cover: Cover };

/** How tanks get from depot to depot over the ice. In metres. */
const ICE_ROAD: readonly FlatPlace[] = [
  [90, 216],
  [142, 214],
  [176, 215],
  [204, 213],
  [226, 219],
  [246, 226],
  [266, 226],
  [286, 219],
  [308, 213],
  [336, 215],
  [370, 214],
  [422, 216],
];

const WAYS: readonly Way[] = [
  { places: ICE_ROAD, width: 7, cover: wheelTracks },
  {
    places: [
      [28, 163],
      [120, 163],
      [170, 164],
      [184, 152],
      [227, 152],
    ],
    width: 8,
    cover: street,
  },
  {
    places: [
      [285, 168],
      [328, 168],
      [342, 156],
      [392, 157],
      [484, 157],
    ],
    width: 8,
    cover: street,
  },
  {
    places: [
      [223, 118],
      [223, 202],
    ],
    width: 8,
    cover: street,
  },
  {
    places: [
      [289, 118],
      [289, 202],
    ],
    width: 8,
    cover: street,
  },
  {
    places: [
      [179, 112],
      [179, 212],
    ],
    width: 5,
    cover: lane,
  },
  {
    places: [
      [333, 108],
      [333, 212],
    ],
    width: 5,
    cover: lane,
  },
  {
    places: [
      [146, 100],
      [146, 214],
    ],
    width: 5,
    cover: lane,
  },
  {
    places: [
      [366, 100],
      [366, 214],
    ],
    width: 5,
    cover: lane,
  },
  // Out to the depots, and through the forest.
  {
    places: [
      [92, 216],
      [84, 163],
    ],
    width: 6,
    cover: wheelTracks,
  },
  {
    places: [
      [420, 216],
      [428, 157],
    ],
    width: 6,
    cover: wheelTracks,
  },
  {
    places: [
      [148, 96],
      [180, 90],
      [206, 90],
      [240, 91],
    ],
    width: 3,
    cover: lane,
  },
  {
    places: [
      [274, 91],
      [300, 88],
      [330, 94],
      [364, 96],
    ],
    width: 3,
    cover: lane,
  },
];

const AREAS: readonly { from: FlatPlace; to: FlatPlace; cover: Cover }[] = [
  { from: [186, 134], to: [208, 149], cover: market },
  { from: [304, 171], to: [326, 187], cover: market },
  { from: [242, 134], to: [270, 186], cover: market },
  { from: [82, 206], to: [104, 230], cover: wheelTracks },
  { from: [408, 206], to: [430, 230], cover: wheelTracks },
  { from: [14, 88], to: [40, 230], cover: strip },
  { from: [472, 88], to: [498, 230], cover: strip },
];

export function layLand(world: VoxelWorld): void {
  layGround(world, { surface: Material.snow, below: Material.soil });
  for (const { from, to, cover } of AREAS) {
    paveArea(world, inBlocks(from), inBlocks(to), cover);
  }
  for (const { places, width, cover } of WAYS) {
    paveWay(world, places.map(inBlocks), width * BLOCKS, cover);
  }
}

/** The middle of each track, in metres from the north. They end where the bridge has fallen. */
export const TRACKS = [237.25, 242.25] as const;

export function layTracks(world: VoxelWorld): void {
  for (const [from, to] of [
    [118, 224],
    [292, 394],
  ] as const) {
    paveArea(world, inBlocks([from, RAILWAY.from]), inBlocks([to, RAILWAY.to]), ballast);
    for (const track of TRACKS) {
      const start = Math.round((track - 1.5) * BLOCKS);
      paveArea(world, [from * BLOCKS, start], [to * BLOCKS, start + 6], (x, z) => {
        if (z - start === 1 || z - start === 4) {
          return Material.metal;
        }
        return x % 3 === 0 ? Material.wood : ballast(x, z);
      });
    }
  }
}

/** What stands in the forest besides trees. */
export function buildForest(world: VoxelWorld): void {
  buildSawmill(plotOf(world, [184, 93, 21, 11], Front.south));
  buildLookout(plotOf(world, [166, 82, 5, 5], Front.north));
  buildLookout(plotOf(world, [341, 81, 5, 5], Front.north));
  digLogBunker(plotOf(world, [228, 93, 6, 7], Front.east));
  digLogBunker(plotOf(world, [279, 94, 6, 7], Front.west));
  growWood(world);
}

/** Where no tree of the forest stands: corners in metres, north-western ones first. */
const CLEARINGS: readonly (readonly [FlatPlace, FlatPlace])[] = [
  // Where the teams start, and what was built.
  [
    [140, 86],
    [156, 103],
  ],
  [
    [356, 86],
    [372, 103],
  ],
  [
    [181, 90],
    [208, 108],
  ],
  [
    [163, 79],
    [174, 90],
  ],
  [
    [338, 78],
    [349, 89],
  ],
  [
    [173, 99],
    [188, 114],
  ],
  [
    [324, 97],
    [340, 112],
  ],
  [
    [303, 89],
    [321, 105],
  ],
  [
    [224, 90],
    [240, 103],
  ],
  [
    [273, 91],
    [289, 104],
  ],
];

/** Lines that stay open to walk and to shoot along. In metres. */
const RIDES: readonly (readonly [FlatPlace, FlatPlace])[] = [
  [
    [148, 96],
    [240, 91],
  ],
  [
    [274, 91],
    [364, 96],
  ],
  [
    [212, 76],
    [221, 114],
  ],
  [
    [302, 76],
    [289, 114],
  ],
];

/** Pines so close that nobody sees far, with bushes of young ones in between. */
function growWood(world: VoxelWorld): void {
  const spacing = 12;
  for (let row = 0; row * spacing < 88; row += 1) {
    for (let x = 272 + (row % 2) * 6; x < 752; x += spacing) {
      const [treeX, treeZ] = [x + (scatter(x, row) % 6), 142 + row * spacing + (scatter(row, x) % 6)];
      if (isInWood(world, treeX, treeZ)) {
        if (scatter(treeX, treeZ) % 4 === 0) {
          growSapling(world, treeX, treeZ);
        } else {
          growPine(world, treeX, treeZ);
        }
      }
    }
  }
}

function isInWood(world: VoxelWorld, blockX: number, blockZ: number): boolean {
  const [x, z] = [blockX / BLOCKS, blockZ / BLOCKS];
  const isClear =
    CLEARINGS.some(([from, to]) => x > from[0] && x < to[0] && z > from[1] && z < to[1]) ||
    RIDES.some((ends) => wayTo(ends, x, z) < 3);
  return !isClear && world.groundAt(blockX, blockZ) > ICE_LEVEL + 3;
}

/** Above this only young trees grow, in blocks. */
const HIGHEST_WOOD = 46;

/** Woods around the fight, away from the roads and the airfields. */
export function growWoods(world: VoxelWorld): void {
  const spacing = 14;
  for (let z = spacing; z < WORLD_BLOCKS.z - spacing; z += spacing) {
    for (let x = spacing; x < WORLD_BLOCKS.x - spacing; x += spacing) {
      const [treeX, treeZ] = [x + (scatter(x, z) % 8), z + (scatter(z, x) % 8)];
      if (isWild(treeX / BLOCKS, treeZ / BLOCKS) && world.groundAt(treeX, treeZ) > ICE_LEVEL + 3) {
        // Whole trees on the hills would reach into another layer of chunks.
        const grow = world.groundAt(treeX, treeZ) > HIGHEST_WOOD ? growSapling : growPine;
        grow(world, treeX, treeZ);
      }
    }
  }
}

function isWild(x: number, z: number): boolean {
  const isOnAirfield = (x < 58 || x > 454) && z > 74 && z < 242;
  const isOnRoad = z > 148 && z < 172;
  const isAtDepot = z > 200 && z < 248 && x > 74 && x < 438;
  const isThick =
    rolling(x * BLOCKS + 5000, z * BLOCKS + 3000, 110) > 0.42 || scatter(Math.floor(x), Math.floor(z)) % 7 === 0;
  return isThick && !(isInFight(x, z) || isOnAirfield || isOnRoad || isAtDepot);
}

/** Bare trees along the quays, in gardens and in the fields. In metres. */
const BARE_TREES: readonly FlatPlace[] = [
  [160, 131],
  [161, 145],
  [158, 183],
  [352, 189],
  [351, 175],
  [354, 137],
  [198, 172],
  [200, 182],
  [190, 116],
  [204, 117],
  [314, 148],
  [312, 138],
  [322, 204],
  [308, 203],
  [245, 140],
  [267, 180],
  [156, 206],
  [186, 206],
  [356, 206],
  [326, 207],
  [172, 230],
  [340, 230],
  [150, 230],
  [362, 230],
];

/** Lamps on posts, in metres. */
const LAMPS: readonly FlatPlace[] = [
  [174, 170],
  [188, 147],
  [206, 148],
  [226, 160],
  [219, 122],
  [219, 198],
  [182, 170],
  [148, 159],
  [338, 150],
  [324, 173],
  [306, 172],
  [286, 160],
  [293, 198],
  [293, 122],
  [330, 150],
  [364, 161],
  [244, 158],
  [268, 162],
  [170, 246],
  [322, 246],
];

export function growTown(world: VoxelWorld): void {
  growFestiveFir(world, 197 * BLOCKS, 141 * BLOCKS);
  for (const [x, z] of BARE_TREES) {
    growBareTree(world, x * BLOCKS, z * BLOCKS);
  }
  for (const place of LAMPS) {
    const [x, z] = inBlocks(place);
    raiseLampPost(world, { x, z }, world.groundAt(x, z));
  }
  for (const [from, to] of WALLS) {
    raiseGardenWall(world, inBlocks(from), inBlocks(to));
  }
  layGraves(world);
}

/** Both ends of garden walls, in metres. The graveyard of the west answers the hop garden of the east. */
const WALLS: readonly (readonly [FlatPlace, FlatPlace])[] = [
  [
    [184, 112],
    [194, 112],
  ],
  [
    [200, 112],
    [214, 112],
  ],
  [
    [184, 112],
    [184, 119],
  ],
  [
    [214, 112],
    [214, 119],
  ],
  [
    [298, 208],
    [312, 208],
  ],
  [
    [318, 208],
    [328, 208],
  ],
  [
    [328, 201],
    [328, 208],
  ],
  [
    [298, 201],
    [298, 208],
  ],
  // Gardens between the houses.
  [
    [196, 171],
    [205, 171],
  ],
  [
    [196, 186],
    [204, 186],
  ],
  [
    [307, 149],
    [316, 149],
  ],
  [
    [308, 134],
    [316, 134],
  ],
  [
    [160, 119],
    [160, 128],
  ],
  [
    [352, 192],
    [352, 199],
  ],
  // Before the starts, and along the fields.
  [
    [138, 204],
    [142, 204],
  ],
  [
    [150, 204],
    [172, 204],
  ],
  [
    [340, 204],
    [362, 204],
  ],
  [
    [370, 204],
    [374, 204],
  ],
  [
    [156, 233],
    [170, 233],
  ],
  [
    [342, 233],
    [356, 233],
  ],
];

function raiseGardenWall(world: VoxelWorld, from: FlatPlace, to: FlatPlace): void {
  for (let z = from[1]; z <= to[1]; z += 1) {
    for (let x = from[0]; x <= to[0]; x += 1) {
      const low = world.groundAt(x, z);
      const height = scatter(x >> 2, z >> 2) % 6 === 0 ? 1 : 2;
      world.fill({ from: [x, low, z], to: [x + 1, low + height, z + 1] }, Material.stone);
    }
  }
}

function layGraves(world: VoxelWorld): void {
  for (let z = 114; z <= 118; z += 2) {
    for (let x = 187; x <= 212; x += 3) {
      if (scatter(x, z) % 4 !== 0 && Math.abs(x - 197) > 2) {
        const [blockX, blockZ] = inBlocks([x, z]);
        const low = world.groundAt(blockX, blockZ);
        world.fill(
          { from: [blockX, low, blockZ], to: [blockX + 2, low + 2 + (scatter(z, x) % 2), blockZ + 1] },
          Material.stone,
        );
      }
    }
  }
}
