import type { FlatPlace } from "../game-map.ts";
import { BLOCKS, inBlocks } from "../layout.ts";
import { type Ditch, dugOut, levelled, type Pad } from "../terrain.ts";

/** The level of the factory, in blocks. */
const LEVEL = 40;

/** The factory and the streets around it, the boulevard out to the depots, the depots, and the airfields. */
const PADS: readonly Pad[] = [
  padOf([138, 40], [374, 280], 40),
  padOf([56, 104], [140, 120], 24),
  padOf([372, 104], [456, 120], 24),
  padOf([20, 154], [140, 166], 24),
  padOf([372, 154], [492, 166], 24),
  padOf([86, 98], [126, 128], 24),
  padOf([386, 98], [426, 128], 24),
  padOf([12, 84], [44, 232], 24),
  padOf([468, 84], [500, 232], 24),
];

/** Both run from beside the hall across the tracks. */
const TRENCHES: readonly Ditch[] = [
  {
    places: [
      [178, 183],
      [192, 182],
      [197, 192],
      [194, 206],
      [199, 220],
      [194, 233],
    ],
    ramps: [
      [178, 183],
      [195, 188],
      [195, 206],
      [194, 233],
    ],
    depth: 4,
  },
  {
    places: [
      [334, 183],
      [320, 182],
      [315, 192],
      [318, 206],
      [313, 220],
      [318, 233],
    ],
    ramps: [
      [334, 183],
      [317, 188],
      [317, 206],
      [318, 233],
    ],
    depth: 4,
  },
];

/** What shells have dug: the middle of each, and how far it reaches, in metres. */
const CRATERS: readonly (readonly [x: number, z: number, reach: number])[] = [
  [168, 124, 4],
  [190, 121, 3],
  [222, 127, 4],
  [247, 129, 3],
  [268, 128, 4],
  [290, 126, 3],
  [322, 121, 3],
  [345, 124, 4],
  [172, 99, 3],
  [226, 101, 3],
  [288, 100, 4],
  [340, 99, 3],
  [164, 172, 4],
  [348, 173, 4],
  [172, 206, 4],
  [226, 206, 3],
  [286, 206, 3],
  [340, 206, 4],
  [186, 224, 4],
  [226, 238, 4],
  [258, 243, 3],
  [288, 238, 4],
  [326, 225, 4],
];
const CRATER_DEPTH = 3;

function padOf(from: FlatPlace, to: FlatPlace, blend: number): Pad {
  return { from: inBlocks(from), to: inBlocks(to), level: LEVEL, blend: blend * BLOCKS };
}

export function ground(blockX: number, blockZ: number): number {
  const [x, z] = [blockX / BLOCKS, blockZ / BLOCKS];
  const level = Math.floor(levelled(PADS, blockX, blockZ));
  return isInFight(x, z) ? level - Math.max(craterAt(x, z), ...TRENCHES.map((trench) => dugOut(trench, x, z))) : level;
}

export function isInFight(x: number, z: number): boolean {
  return x > 138 && x < 374 && z > 70 && z < 252;
}

function craterAt(x: number, z: number): number {
  for (const [middleX, middleZ, reach] of CRATERS) {
    const away = ((x - middleX) ** 2 + (z - middleZ) ** 2) / reach ** 2;
    if (away < 1) {
      return Math.round(CRATER_DEPTH * (1 - away));
    }
  }
  return 0;
}
