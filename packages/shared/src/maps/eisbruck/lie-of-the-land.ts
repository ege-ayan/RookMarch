import type { FlatPlace } from "../game-map.ts";
import { BLOCKS, padAt } from "../layout.ts";
import { type Ditch, dugOut, levelled, type Pad, rolling } from "../terrain.ts";

/** The level of the town and that of the ice below its quays, in blocks. */
export const TOWN_LEVEL = 40;
export const ICE_LEVEL = 34;
const DEPTH = TOWN_LEVEL - ICE_LEVEL;

/** The town and the fields, the forest, the roads out to the depots and the airfields, and those themselves. */
const PADS: readonly Pad[] = [
  padAt(TOWN_LEVEL, [136, 112], [376, 260], 32),
  padAt(TOWN_LEVEL, [136, 68], [376, 112], 28),
  padAt(TOWN_LEVEL, [20, 156], [140, 170], 24),
  padAt(TOWN_LEVEL, [372, 150], [492, 164], 24),
  padAt(TOWN_LEVEL, [78, 204], [140, 232], 24),
  padAt(TOWN_LEVEL, [372, 204], [434, 232], 24),
  padAt(TOWN_LEVEL, [12, 84], [44, 232], 24),
  padAt(TOWN_LEVEL, [468, 84], [500, 232], 24),
];

/** The middle of the river and how far its banks are from there, from north to south. In metres. */
const RIVER: readonly { z: number; middle: number; half: number }[] = [
  { z: -40, middle: 234, half: 18 },
  { z: 56, middle: 246, half: 14 },
  { z: 82, middle: 261, half: 12 },
  { z: 100, middle: 252, half: 12 },
  { z: 114, middle: 255, half: 20 },
  { z: 122, middle: 256, half: 28 },
  { z: 198, middle: 256, half: 28 },
  { z: 208, middle: 256, half: 33 },
  { z: 232, middle: 257, half: 33 },
  { z: 248, middle: 262, half: 25 },
  { z: 280, middle: 270, half: 18 },
  { z: 360, middle: 280, half: 18 },
];

/** Between these the banks are walls of stone, in metres. */
export const QUAYS = { from: 123, to: 197 } as const;
/** From where to where boats are pulled up through a gap in the quay, and how far the slope reaches out. */
export const SLIPS = {
  west: [
    [133, 139],
    [183, 189],
  ],
  east: [
    [131, 137],
    [181, 187],
  ],
  reach: 8,
} as const satisfies { west: readonly FlatPlace[]; east: readonly FlatPlace[]; reach: number };

/** In the middle of the river, in metres. It slopes down to the ice in the north and in the south. */
export const ISLAND = { x: 256, z: 160, halfWidth: 14, halfLength: 26, slope: 9 } as const;

/** Trenches along the edge of the forest, over the river. */
const TRENCHES: readonly Ditch[] = [
  {
    places: [
      [212, 78],
      [222, 84],
      [218, 94],
      [226, 102],
      [221, 112],
    ],
    ramps: [
      [209, 78],
      [215, 78],
      [216, 93],
      [223, 93],
      [219, 112],
      [226, 112],
    ],
    depth: 4,
  },
  {
    places: [
      [302, 78],
      [292, 84],
      [295, 94],
      [287, 102],
      [291, 112],
    ],
    ramps: [
      [299, 78],
      [305, 78],
      [291, 93],
      [298, 93],
      [286, 112],
      [293, 112],
    ],
    depth: 4,
  },
];

/** Where the wind has heaped up snow, from north to south: the crest, and how far it goes. In metres. */
const DRIFTS: readonly { x: number; from: number; to: number }[] = [
  { x: 164, from: 209, to: 226 },
  { x: 190, from: 220, to: 231 },
  { x: 348, from: 209, to: 226 },
  { x: 322, from: 220, to: 231 },
];
const DRIFT = { height: 4, crest: 1, slope: 9 } as const;

/** Where the forest floor is level for what stands there: a place and how far around it, in metres. */
const LEVELLED: readonly (readonly [x: number, z: number, reach: number])[] = [
  [148, 94, 8],
  [364, 94, 8],
  [195, 99, 14],
  [312, 97, 10],
  [168, 84, 5],
  [344, 84, 5],
  [180, 106, 7],
  [332, 104, 7],
  [231, 97, 8],
  [282, 98, 8],
];

/** The railway lies on a bank of earth, in metres and in blocks. */
export const RAILWAY = { from: 234.5, to: 245, height: 2 } as const;

/** No bank is further than this from the line through the island, in metres. */
const WIDEST = 46;
/** Between these lies the town, in metres from the north. */
const FOREST_END = 118;
const FIELDS_START = 201;

export function ground(blockX: number, blockZ: number): number {
  const [x, z] = [blockX / BLOCKS, blockZ / BLOCKS];
  const land = levelled(PADS, blockX, blockZ);
  const level = isInFight(x, z) ? land + reliefAt(x, z) : land;
  if (Math.abs(x - ISLAND.x) > WIDEST) {
    return Math.floor(level);
  }
  const height = Math.floor(level - (level - ICE_LEVEL) * bedAt(x, z));
  return Math.max(height, islandAt(x, z));
}

export function isInFight(x: number, z: number): boolean {
  return x > 130 && x < 382 && z > 62 && z < 262;
}

/** Whether the river runs there, its frozen banks not included. */
export function isOnIce(x: number, z: number): boolean {
  return bedAt(x, z) === 1 && islandAt(x, z) === 0;
}

/** Hillocks and trenches in the forest, drifts in the fields, and the bank under the railway. */
function reliefAt(x: number, z: number): number {
  if (z < FOREST_END) {
    return hillocksAt(x, z) - Math.max(...TRENCHES.map((trench) => dugOut(trench, x, z)));
  }
  return z > RAILWAY.from - 1 ? railwayAt(z) : fieldAt(x, z);
}

function hillocksAt(x: number, z: number): number {
  const wild = Math.min(1, Math.max(0, (FOREST_END - z) / 14));
  const nearest = Math.min(...LEVELLED.map(([atX, atZ, reach]) => Math.hypot(x - atX, z - atZ) - reach));
  return rolling(x * BLOCKS, z * BLOCKS + 300, 26) * 6 * wild * Math.min(1, Math.max(0, nearest / 7));
}

function railwayAt(z: number): number {
  return Math.min(RAILWAY.height, Math.max(0, Math.min(z - RAILWAY.from + 1, RAILWAY.to + 1 - z) * BLOCKS));
}

function fieldAt(x: number, z: number): number {
  if (z < FIELDS_START) {
    return 0;
  }
  const fromRiver = Math.min(1, Math.max(0, (Math.abs(x - ISLAND.x) - 34) / 12));
  return rolling(x * BLOCKS, z * BLOCKS, 18) * 1.3 * fromRiver + driftAt(x, z);
}

function driftAt(x: number, z: number): number {
  let height = 0;
  for (const { x: crest, from, to } of DRIFTS) {
    const aside = Math.max(0, Math.abs(x - crest) - DRIFT.crest);
    const beyond = Math.max(0, from - z, z - to);
    height = Math.max(height, DRIFT.height * (1 - Math.hypot(aside, beyond) / DRIFT.slope));
  }
  return height;
}

/** From 0 on dry land to 1 on the ice. */
function bedAt(x: number, z: number): number {
  const into = intoRiver(x, z);
  if (into <= 0) {
    return 0;
  }
  const reach = bankAt(x, z);
  // A whole block at a time, or the slope would begin with a step.
  return reach === 0 ? 1 : Math.min(1, (into + 0.5) / reach);
}

/** Metres from the nearer bank towards the middle. Less than 0 on land. */
function intoRiver(x: number, z: number): number {
  for (const [index, to] of RIVER.entries()) {
    const from = RIVER[index - 1];
    if (from !== undefined && z < to.z) {
      const share = Math.max(0, (z - from.z) / (to.z - from.z));
      const middle = from.middle + (to.middle - from.middle) * share;
      return from.half + (to.half - from.half) * share - Math.abs(x - middle);
    }
  }
  return Number.NEGATIVE_INFINITY;
}

/** Over how many metres the land slopes down to the ice. */
function bankAt(x: number, z: number): number {
  if (z > QUAYS.from && z < QUAYS.to) {
    const slips = x < ISLAND.x ? SLIPS.west : SLIPS.east;
    return slips.some(([from, to]) => z >= from && z < to) ? SLIPS.reach : 0;
  }
  if (z <= QUAYS.from) {
    return 4 + rolling(x * BLOCKS, z * BLOCKS, 20) * 5;
  }
  // Six blocks over less, and no tank would get up.
  return z > 209 && z < 233 ? 20 : 7;
}

/** The height of the island, and nothing beside it. */
function islandAt(x: number, z: number): number {
  const { halfWidth, halfLength, slope } = ISLAND;
  const beyond = Math.max(0, Math.abs(z - ISLAND.z) - halfLength);
  const isBeside = Math.abs(x - ISLAND.x) >= halfWidth - beyond * 0.7;
  return isBeside || beyond >= slope ? 0 : TOWN_LEVEL - Math.floor((beyond / slope) * DEPTH);
}
