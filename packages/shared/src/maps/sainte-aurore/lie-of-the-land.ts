import type { FlatPlace } from "../game-map.ts";
import { wayTo } from "../groundwork.ts";
import { levelled, type Pad } from "../terrain.ts";

/** Everything on this map is laid out in metres, and built in blocks of half a metre. */
export const BLOCKS = 2;

/** The level of the village, in blocks. */
export const LEVEL = 40;

/** Where the fight is, the two roads that lead out to the depots, the depots, and the airfields. */
const PADS: readonly Pad[] = [
  padOf([124, 76], [388, 252], 44),
  padOf([20, 162], [130, 174], 24),
  padOf([382, 132], [492, 144], 24),
  padOf([70, 206], [130, 234], 24),
  padOf([382, 206], [442, 234], 24),
  padOf([12, 84], [44, 232], 24),
  padOf([468, 84], [500, 232], 24),
];

/** The lane winds from orchard to orchard, sunk by centuries of carts and rain. */
export const LANE: readonly FlatPlace[] = [
  [134, 100],
  [160, 97],
  [186, 101],
  [212, 95],
  [240, 99],
  [272, 95],
  [300, 99],
  [326, 95],
  [352, 100],
  [378, 97],
];
/** Along the lane, in metres: where its banks have slid and are easy to walk up. */
const RAMPS = [160, 198, 228, 256, 284, 314, 352] as const;
const LANE_DEPTH = 4;

/** The rise in the southern fields that hides the depots from each other. */
const RISE = { middle: [256, 226], reach: [44, 22], blocks: 6 } as const;

function padOf(from: FlatPlace, to: FlatPlace, blend: number): Pad {
  return { from: inBlocks(from), to: inBlocks(to), level: LEVEL, blend: blend * BLOCKS };
}

export function inBlocks([x, z]: FlatPlace): FlatPlace {
  return [x * BLOCKS, z * BLOCKS];
}

export function ground(x: number, z: number): number {
  const height = levelled(PADS, x, z) + riseAt(x / BLOCKS, z / BLOCKS);
  return Math.floor(height) - laneDepth(x / BLOCKS, z / BLOCKS);
}

function riseAt(x: number, z: number): number {
  const { middle, reach, blocks } = RISE;
  const away = Math.hypot((x - middle[0]) / reach[0], (z - middle[1]) / reach[1]);
  return away >= 1 ? 0 : blocks * (1 - away ** 2) ** 2;
}

function laneDepth(x: number, z: number): number {
  const [first, last] = [LANE[0], LANE.at(-1)];
  if (first === undefined || last === undefined || z < 88 || z > 108 || x < first[0] - 6 || x > last[0] + 6) {
    return 0;
  }
  const away = wayToLane(x, z);
  const toRamp = Math.min(...RAMPS.map((ramp) => Math.abs(ramp - x)));
  const bank = toRamp < 4 ? 4 : 1;
  return Math.round(LANE_DEPTH * Math.min(1, Math.max(0, (1.6 + bank - away) / bank)));
}

function wayToLane(x: number, z: number): number {
  let least = Number.POSITIVE_INFINITY;
  for (const [index, to] of LANE.entries()) {
    const from = LANE[index - 1];
    if (from !== undefined) {
      least = Math.min(least, wayTo([from, to], x, z));
    }
  }
  return least;
}
