import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { Front, plotOf } from "../kit/plot.ts";
import { buildBarge, buildGateTower, raiseIceRidge } from "../kit/winter.ts";
import { BLOCKS, inBlocks } from "../layout.ts";
import { rolling, scatter } from "../terrain.ts";
import { ICE_LEVEL, ISLAND, isOnIce, QUAYS, RAILWAY, SLIPS, TOWN_LEVEL } from "./lie-of-the-land.ts";

/** Ice as deep as any shell digs, with snow blown over it in long patches. */
export function freezeRiver(world: VoxelWorld): void {
  for (let z = 0; z < 640; z += 1) {
    for (let x = 430; x < 600; x += 1) {
      if (isOnIce(x / BLOCKS, z / BLOCKS)) {
        const isBlownOver = rolling(x + 900, z >> 1, 13) * 0.8 + (scatter(x, z) % 100) * 0.001 > 0.47;
        world.fill({ from: [x, ICE_LEVEL - 2, z], to: [x + 1, ICE_LEVEL, z + 1] }, Material.ice);
        if (isBlownOver) {
          world.fill({ from: [x, ICE_LEVEL - 1, z], to: [x + 1, ICE_LEVEL, z + 1] }, Material.snow);
        }
      }
    }
  }
}

const WEST_QUAY = 228;
const EAST_QUAY = 284;

/** From one bank to the island, and from there to the other: not in one line, so that nobody sees along both. */
const SPANS = { west: { from: [226, 148], to: [244, 156] }, east: { from: [268, 164], to: [286, 172] } } as const;

/** Where ladders lead up from the ice, in metres from the north. */
const LADDERS = {
  west: [127.25, 144.25, 170.25, 194.25],
  east: [125.25, 149.25, 175.25, 192.25],
  island: [140.25, 178.25],
} as const;

type Wall = {
  x: number;
  from: number;
  to: number;
  way: -1 | 1;
  gaps: readonly FlatPlace[];
  ladders: readonly number[];
};

const QUAY_WALLS: readonly Wall[] = [
  {
    x: WEST_QUAY,
    from: QUAYS.from,
    to: QUAYS.to,
    way: 1,
    gaps: [...SLIPS.west, [148, 156]],
    ladders: LADDERS.west,
  },
  {
    x: EAST_QUAY,
    from: QUAYS.from,
    to: QUAYS.to,
    way: -1,
    gaps: [...SLIPS.east, [164, 172]],
    ladders: LADDERS.east,
  },
  { x: ISLAND.x - ISLAND.halfWidth, from: 134, to: 186, way: -1, gaps: [[148, 156]], ladders: LADDERS.island },
  { x: ISLAND.x + ISLAND.halfWidth, from: 134, to: 186, way: 1, gaps: [[164, 172]], ladders: LADDERS.island },
];

export function buildRiver(world: VoxelWorld): void {
  for (const wall of QUAY_WALLS) {
    raiseQuay(world, wall);
  }
  for (const { from, to } of [SPANS.west, SPANS.east]) {
    layStoneSpan(world, inBlocks(from), inBlocks(to));
  }
  buildGateTower(world, 248 * BLOCKS, 156.5 * BLOCKS);
  buildBarge(plotOf(world, [252, 196, 7, 24], Front.north));
  layRailBridge(world);
  layFootbridge(world);
  for (const [from, to] of RIDGES) {
    raiseIceRidge(world, inBlocks(from), inBlocks(to));
  }
}

/** Stone down to the ice, and a parapet to kneel behind. It is open where ladders, boats and bridges need it. */
function raiseQuay(world: VoxelWorld, { x, from, to, way, gaps, ladders }: Wall): void {
  const [edge, start, end] = [x * BLOCKS, from * BLOCKS, to * BLOCKS];
  // The wall is the last column of the land.
  const inner = way === 1 ? edge - 1 : edge;
  world.fill({ from: [inner, ICE_LEVEL - 2, start], to: [inner + 1, TOWN_LEVEL, end] }, Material.stone);
  for (let z = start; z < end; z += 1) {
    const metres = z / BLOCKS;
    const isOpen =
      gaps.some(([first, last]) => metres >= first && metres < last) ||
      ladders.some((ladder) => Math.abs(ladder - metres - 0.25) < 0.8);
    if (!isOpen) {
      const height = scatter(z >> 2, x) % 9 === 0 ? 1 : 2;
      world.fill({ from: [inner, TOWN_LEVEL, z], to: [inner + 1, TOWN_LEVEL + height, z + 1] }, Material.stone);
    }
  }
  for (const ladder of ladders) {
    const outside = way === 1 ? edge : edge - 1;
    world.addLadder({
      x: outside,
      z: Math.floor(ladder * BLOCKS),
      wall: [way === 1 ? -1 : 1, 0],
      bottom: ICE_LEVEL,
      top: TOWN_LEVEL,
    });
  }
}

/** A deck of concrete that tanks cross, half a metre over the streets, with room below to walk. */
function layStoneSpan(world: VoxelWorld, [west, north]: FlatPlace, [east, south]: FlatPlace): void {
  const deck = TOWN_LEVEL + 1;
  const cobbled = (x: number, z: number): Material =>
    scatter(x >> 1, z >> 1) % 4 === 0 ? Material.snow : Material.stone;
  world.fill({ from: [west, deck - 2, north], to: [east, deck, south] }, Material.concrete);
  for (let z = north + 1; z < south - 1; z += 1) {
    for (let x = west; x < east; x += 1) {
      world.fill({ from: [x, deck - 1, z], to: [x + 1, deck, z + 1] }, cobbled(x, z));
    }
  }
  const [first, last] = [west + 4, east - 4];
  for (const z of [north, south - 1]) {
    world.fill({ from: [first, deck, z], to: [last, deck + 2, z + 1] }, Material.stone);
    for (let x = first + 5; x < last; x += 12) {
      world.fill({ from: [x, deck + 2, z], to: [x + 1, deck + 5, z + 1] }, Material.metal);
      world.fill({ from: [x, deck + 5, z], to: [x + 1, deck + 6, z + 1] }, Material.lamp);
    }
  }
  const middle = Math.floor((west + east) / 2);
  for (const z of [north, south - 4]) {
    world.fill({ from: [middle - 2, ICE_LEVEL - 2, z], to: [middle + 2, deck - 2, z + 4] }, Material.core);
  }
}

/** In metres. Its middle has been blown up, and what is left of it leads down to the ice on both sides. */
const RAIL_BRIDGE = { west: 224, westEnd: 243, eastEnd: 273, east: 292, slide: 9 } as const;

function layRailBridge(world: VoxelWorld): void {
  const { west, westEnd, eastEnd, east, slide } = RAIL_BRIDGE;
  const [north, south] = [(RAILWAY.from + 1) * BLOCKS, (RAILWAY.to - 1) * BLOCKS];
  const deck = TOWN_LEVEL + RAILWAY.height;
  for (let x = west * BLOCKS; x < east * BLOCKS; x += 1) {
    const beyond = Math.max(0, Math.min(x - westEnd * BLOCKS, eastEnd * BLOCKS - 1 - x));
    if (beyond < slide * BLOCKS) {
      const top = deck - Math.floor(beyond / 2);
      const isWhole = beyond === 0;
      layTies(world, x, [north, south], top);
      raiseTruss(world, x, [north, south], { top, height: isWhole ? 7 : 7 - Math.ceil(beyond / 3) });
    }
  }
  for (const x of [westEnd - 1, eastEnd - 1]) {
    world.fill({ from: [x * BLOCKS, ICE_LEVEL - 2, north], to: [(x + 2) * BLOCKS, deck - 2, south] }, Material.core);
  }
}

function layTies(world: VoxelWorld, x: number, [north, south]: FlatPlace, top: number): void {
  world.fill({ from: [x, top - 2, north], to: [x + 1, top - 1, south] }, Material.rust);
  world.fill({ from: [x, top - 1, north], to: [x + 1, top, south] }, x % 3 === 0 ? Material.rust : Material.wood);
  for (const rail of [north + 4, north + 7, south - 8, south - 5]) {
    world.fill({ from: [x, top - 1, rail], to: [x + 1, top, rail + 1] }, Material.metal);
  }
}

/** Girders on both sides: a rail below and one above, with crossed bars in between. */
function raiseTruss(
  world: VoxelWorld,
  x: number,
  [north, south]: FlatPlace,
  { top, height }: { top: number; height: number },
): void {
  const along = x % 12;
  const bar = Math.min(along, 12 - along);
  for (const z of [north, south - 1]) {
    for (const up of [0, bar, bar + 1, 6]) {
      if (up < height) {
        world.fill({ from: [x, top + up, z], to: [x + 1, top + up + 1, z + 1] }, Material.rust);
      }
    }
  }
}

/** Planks for one man at a time, over the narrows in the forest. */
function layFootbridge(world: VoxelWorld): void {
  const [z, west, east] = [90 * BLOCKS, 242 * BLOCKS, 272 * BLOCKS];
  const level = Math.max(world.groundAt(west, z), world.groundAt(east, z), TOWN_LEVEL + 1);
  for (let x = west; x < east; x += 1) {
    if (world.groundAt(x, z) < level) {
      world.fill({ from: [x, level - 1, z], to: [x + 1, level, z + 4] }, Material.wood);
      if (x % 8 === 0) {
        for (const side of [z - 1, z + 4]) {
          world.fill({ from: [x, ICE_LEVEL - 2, side], to: [x + 1, level + 2, side + 1] }, Material.wood);
        }
      }
    }
  }
}

/** Both ends, in metres. Cover for whoever crosses the ice. */
const RIDGES: readonly (readonly [FlatPlace, FlatPlace])[] = [
  [
    [232, 125],
    [241, 130],
  ],
  [
    [271, 129],
    [280, 124],
  ],
  [
    [236, 142],
    [237, 147],
  ],
  [
    [275, 142],
    [276, 150],
  ],
  [
    [235, 160],
    [236, 172],
  ],
  [
    [276, 175],
    [277, 180],
  ],
  [
    [234, 192],
    [242, 197],
  ],
  [
    [270, 197],
    [279, 191],
  ],
  [
    [240, 206],
    [243, 217],
  ],
  [
    [268, 206],
    [271, 216],
  ],
  [
    [250, 116],
    [262, 119],
  ],
  [
    [248, 103],
    [256, 107],
  ],
  [
    [256, 76],
    [262, 80],
  ],
];
