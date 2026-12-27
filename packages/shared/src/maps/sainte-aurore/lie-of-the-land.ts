import type { FlatPlace } from "../game-map.ts";
import { BLOCKS, padAt } from "../layout.ts";
import { type Ditch, dugOut, levelled, type Pad } from "../terrain.ts";

/** The level of the village, in blocks. */
export const LEVEL = 40;

/** Where the fight is, the two roads that lead out to the depots, the depots, and the airfields. */
const PADS: readonly Pad[] = [
  padAt(LEVEL, [124, 76], [388, 252], 44),
  padAt(LEVEL, [20, 162], [130, 174], 24),
  padAt(LEVEL, [382, 132], [492, 144], 24),
  padAt(LEVEL, [70, 206], [130, 234], 24),
  padAt(LEVEL, [382, 206], [442, 234], 24),
  padAt(LEVEL, [12, 84], [44, 232], 24),
  padAt(LEVEL, [468, 84], [500, 232], 24),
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
const SUNKEN_LANE: Ditch = {
  places: LANE,
  ramps: [
    [160, 98],
    [198, 98],
    [228, 98],
    [256, 98],
    [284, 98],
    [314, 98],
    [352, 98],
  ],
  depth: 4,
};

/** The rise in the southern fields that hides the depots from each other. */
const RISE = { middle: [256, 226], reach: [44, 22], blocks: 6 } as const;

export function ground(x: number, z: number): number {
  const height = levelled(PADS, x, z) + riseAt(x / BLOCKS, z / BLOCKS);
  return Math.floor(height) - dugOut(SUNKEN_LANE, x / BLOCKS, z / BLOCKS);
}

function riseAt(x: number, z: number): number {
  const { middle, reach, blocks } = RISE;
  const away = Math.hypot((x - middle[0]) / reach[0], (z - middle[1]) / reach[1]);
  return away >= 1 ? 0 : blocks * (1 - away ** 2) ** 2;
}
