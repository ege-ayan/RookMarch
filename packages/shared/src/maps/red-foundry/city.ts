import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { type Cover, layGround, paveArea, paveWay } from "../groundwork.ts";
import { buildHouse, State } from "../kit/house.ts";
import { buildFlats } from "../kit/industry.ts";
import { Front, type Lot, plotOf } from "../kit/plot.ts";
import { BLOCKS, inBlocks } from "../layout.ts";
import { growTree } from "../plants.ts";
import { rolling, scatter, woodland } from "../terrain.ts";

const { north, east, south, west } = Front;

const asphalt: Cover = (x, z) => (scatter(x >> 2, z >> 1) % 8 === 0 ? Material.rubble : Material.stone);
/** Patches with ragged edges: trodden earth, ash, and what is left of the pavement. */
const cinders: Cover = (x, z) => {
  const patch = rolling(x, z + 900, 26) * 0.6 + rolling(x + 300, z, 9) * 0.25 + (scatter(x, z) % 100) * 0.0015;
  if (patch < 0.36) {
    return Material.mud;
  }
  if (patch < 0.52) {
    return Material.soil;
  }
  return patch < 0.66 ? Material.gravel : Material.rubble;
};
const ballast: Cover = (x, z) => (scatter(x >> 1, z >> 1) % 6 === 0 ? Material.soil : Material.gravel);
const trodden: Cover = (x, z) => (scatter(x >> 3, z >> 2) % 5 === 0 ? Material.soil : Material.grass);
const mud: Cover = (x, z) => (scatter(x >> 2, z >> 1) % 4 === 0 ? Material.soil : Material.mud);

/** In metres. It bends between two trams, so that no tank sees from one end to the other. */
export const BOULEVARD: readonly FlatPlace[] = [
  [66, 112],
  [148, 112],
  [222, 110],
  [240, 118],
  [272, 118],
  [290, 110],
  [364, 112],
  [446, 112],
];

/** Where each track lies, in metres from the north. They run from one end of the yard to the other. */
export const TRACKS = [194, 202, 210] as const;

export function layLand(world: VoxelWorld): void {
  layGround(world, { surface: Material.grass, below: Material.soil });
  paveArea(world, inBlocks([130, 36]), inBlocks([382, 284]), cinders);
  paveArea(world, inBlocks([140, 189]), inBlocks([372, 215]), ballast);
  paveArea(world, inBlocks([90, 100]), inBlocks([122, 126]), mud);
  paveArea(world, inBlocks([390, 100]), inBlocks([422, 126]), mud);
  for (const x of [14, 472]) {
    paveArea(world, inBlocks([x, 88]), inBlocks([x + 26, 230]), trodden);
  }
  for (const x of [28, 364]) {
    paveWay(world, [inBlocks([x, 160]), inBlocks([x + 120, 160])], 7 * BLOCKS, mud);
  }
  paveWay(world, BOULEVARD.map(inBlocks), 10 * BLOCKS, asphalt);
  for (const track of TRACKS) {
    paveArea(world, inBlocks([142, track - 1.5]), inBlocks([370, track + 1.5]), (x, z) => {
      const across = z - (track - 1.5) * BLOCKS;
      if (across === 1 || across === 4) {
        return Material.metal;
      }
      return x % 3 === 0 ? Material.wood : Material.gravel;
    });
  }
}

/** House 41 rakes the boulevard, but it has no front to hide behind. */
export const HOUSE_41: Lot = [238, 89, 36, 13];

export function buildCity(world: VoxelWorld): void {
  buildFlats(plotOf(world, HOUSE_41, south), { storeys: 4, walls: Material.sootyBrick, isTornOpen: true });
  for (const [lot, walls] of [
    [[180, 84, 32, 13], Material.concrete],
    [[300, 84, 32, 13], Material.brick],
  ] as const) {
    buildFlats(plotOf(world, lot, south), { storeys: 3, walls, isTornOpen: false });
  }
  for (const [lot, front] of RUINS) {
    const isWest = lot[0] < 256;
    const walls = isWest ? Material.stone : Material.brick;
    buildHouse(plotOf(world, lot, front), {
      storeys: 2,
      walls,
      trim: isWest ? Material.concrete : Material.plaster,
      roof: Material.slate,
      state: State.ruined,
    });
  }
  for (const [from, to] of WALLS) {
    raiseBrokenWall(world, inBlocks(from), inBlocks(to));
  }
}

/** In metres. What is beyond the fight can be seen from it, and gives nothing to whoever goes there. */
const RUINS: readonly (readonly [Lot, Front])[] = [
  [[218, 86, 11, 11], south],
  [[283, 86, 11, 11], south],
  [[166, 78, 11, 12], east],
  [[335, 78, 11, 12], west],
  [[156, 122, 12, 10], north],
  [[344, 122, 12, 10], north],
  [[152, 184, 11, 10], east],
  [[349, 184, 11, 10], west],
  [[170, 220, 12, 11], north],
  [[330, 220, 12, 11], north],
  [[212, 222, 11, 11], north],
  [[289, 222, 11, 11], north],
  [[176, 238, 12, 10], north],
  [[324, 238, 12, 10], north],
  [[150, 52, 14, 11], south],
  [[176, 48, 12, 12], south],
  [[202, 53, 14, 11], south],
  [[234, 49, 12, 12], south],
  [[266, 52, 14, 11], south],
  [[296, 48, 12, 12], south],
  [[322, 53, 14, 11], south],
  [[350, 50, 12, 12], south],
];

/** Both ends, in metres. Walls of yards that nobody owns any more, higher than a man in some places. */
const WALLS: readonly (readonly [FlatPlace, FlatPlace])[] = [
  // Around the fight, open where the roads and the tracks leave it.
  [
    [140, 72],
    [248, 72],
  ],
  [
    [264, 72],
    [372, 72],
  ],
  [
    [140, 72],
    [140, 104],
  ],
  [
    [140, 120],
    [140, 154],
  ],
  [
    [140, 166],
    [140, 190],
  ],
  [
    [140, 214],
    [140, 250],
  ],
  [
    [372, 72],
    [372, 104],
  ],
  [
    [372, 120],
    [372, 154],
  ],
  [
    [372, 166],
    [372, 190],
  ],
  [
    [372, 214],
    [372, 250],
  ],
  [
    [140, 250],
    [372, 250],
  ],
  // In front of where the teams start.
  [
    [165, 92],
    [165, 103],
  ],
  [
    [347, 92],
    [347, 103],
  ],
  [
    [167, 152],
    [167, 168],
  ],
  [
    [345, 152],
    [345, 168],
  ],
  [
    [167, 214],
    [167, 232],
  ],
  [
    [345, 214],
    [345, 232],
  ],
  // Between the boulevard and the hall.
  [
    [206, 124],
    [214, 124],
  ],
  [
    [234, 130],
    [246, 130],
  ],
  [
    [266, 131],
    [278, 131],
  ],
  [
    [298, 124],
    [306, 124],
  ],
  // South of the tracks.
  [
    [214, 217],
    [226, 217],
  ],
  [
    [286, 217],
    [298, 217],
  ],
  [
    [206, 240],
    [218, 240],
  ],
  [
    [294, 240],
    [306, 240],
  ],
];

function raiseBrokenWall(world: VoxelWorld, from: FlatPlace, to: FlatPlace): void {
  for (let z = from[1]; z <= to[1]; z += 1) {
    for (let x = from[0]; x <= to[0]; x += 1) {
      const low = world.groundAt(x, z);
      // Either whole or gone: bots get stuck on what is just too high to step over.
      const height = [4, 6, 5, 5, 0, 4, 0][scatter(x >> 3, z >> 3) % 7] ?? 0;
      const ragged = height > 4 ? height - (scatter(x >> 1, z >> 1) % 2) : height;
      world.fill({ from: [x, low, z], to: [x + 1, low + ragged, z + 1] }, Material.brick);
    }
  }
}

/** Bare gardens and thin woods outside of the city. */
export function growPlants(world: VoxelWorld): void {
  const spacing = 17;
  for (let z = spacing; z < 640 - spacing; z += spacing) {
    for (let x = spacing; x < 1024 - spacing; x += spacing) {
      const [treeX, treeZ] = [x + (scatter(x, z) % 9), z + (scatter(z, x) % 9)];
      if (woodland(treeX, treeZ) > 0.56 && isWild(treeX / BLOCKS, treeZ / BLOCKS)) {
        growTree(world, treeX, treeZ);
      }
    }
  }
}

function isWild(x: number, z: number): boolean {
  const isInCity = x > 130 && x < 382 && z > 36 && z < 284;
  const isOnAirfield = (x < 56 || x > 456) && z > 74 && z < 242;
  const isOnRoad = z > 90 && z < 176;
  return !(isInCity || isOnAirfield || isOnRoad);
}
