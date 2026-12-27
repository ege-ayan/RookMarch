import type { FlatPlace } from "../game-map.ts";
import { BLOCKS, padAt } from "../layout.ts";
import { type Ditch, dugOut, levelled, type Pad } from "../terrain.ts";
import { CORNER, LEVEL, SIDE } from "./village.ts";

/** Everything here is in metres from the corner of the village but for heights, which are in blocks. */

/** Beyond the walls the dead have so much room to come from. */
export const MARGIN = 12;

const PADS: readonly Pad[] = [
  padAt(
    LEVEL,
    [CORNER.x - MARGIN - 2, CORNER.z - MARGIN - 2],
    [CORNER.x + SIDE + MARGIN + 2, CORNER.z + SIDE + MARGIN + 2],
    40,
  ),
];

/** The mill stream crosses the village from west to east. */
export const STREAM = { depth: 2, halfWidth: 2 } as const;
/** Beyond the mill it goes on as a dry ditch, where nobody gets to. */
const STREAM_ENDS = [-40, SIDE + 40] as const;

/** Where the wheel hangs, the stream comes up to the wall of the mill. */
const WHEEL_PIT = { from: 59, to: 69, south: 43 } as const;

export function streamAt(east: number): number {
  return 39 + Math.sin(east / 9) * 0.7;
}

/** How deep the stream has cut into the land: two blocks where the water is, one along its banks. */
export function streamDepth(east: number, south: number): number {
  if (east < STREAM_ENDS[0] || east > STREAM_ENDS[1]) {
    return 0;
  }
  const isAtWheel = east >= WHEEL_PIT.from && east < WHEEL_PIT.to && south > streamAt(east) && south < WHEEL_PIT.south;
  const away = isAtWheel ? 0 : Math.abs(south - streamAt(east));
  if (away < STREAM.halfWidth) {
    return STREAM.depth;
  }
  return away < STREAM.halfWidth + 1 ? 1 : 0;
}

/** The flak hill: level on its top, and nowhere steeper than anybody can walk. */
export const HILL = { middle: [75, 15], top: 5, foot: 17, height: 10 } as const;

function hillAt(east: number, south: number): number {
  const { middle, top, foot, height } = HILL;
  const away = Math.hypot(east - middle[0], south - middle[1]);
  return Math.round(height * Math.min(1, Math.max(0, (foot - away) / (foot - top))));
}

/** Leads into the gap in the southern wall. */
const SUNKEN_LANE: Ditch = {
  places: [
    [81, 98],
    [84, 106],
    [80, 116],
    [88, 130],
  ],
  ramps: [[81, 98]],
  depth: 3,
};

const Stairs = { none: 0, first: 1, last: 2 } as const;
type Stairs = (typeof Stairs)[keyof typeof Stairs];

type Passage = {
  from: FlatPlace;
  to: FlatPlace;
  /** The end that its stairs climb to, a block for every two. */
  stairs: Stairs;
};

/** How deep the cellars lie below the village, and how high they are, in blocks. */
export const CELLAR = { depth: 8, height: 4 } as const;

/** Smugglers dug it from the farm under the street and the stream to the crypt. North-western corners first. */
export const CELLARS: readonly Passage[] = [
  { from: [3, 77], to: [5, 85], stairs: Stairs.last },
  { from: [3, 27], to: [5, 77], stairs: Stairs.none },
  { from: [3, 19], to: [5, 27], stairs: Stairs.first },
  { from: [5, 66], to: [13, 68], stairs: Stairs.last },
];

/** How deep the floor of a cellar or of the stairs to it lies there, in blocks, and whether the sky is above. */
export function cellarAt(east: number, south: number): { depth: number; isOpen: boolean } | null {
  for (const { from, to, stairs } of CELLARS) {
    if (east >= from[0] && east < to[0] && south >= from[1] && south < to[1]) {
      return {
        depth: stairs === Stairs.none ? CELLAR.depth : stepAt({ from, to, stairs }, east, south),
        isOpen: stairs !== Stairs.none,
      };
    }
  }
  return null;
}

function stepAt({ from, to, stairs }: Passage, east: number, south: number): number {
  const isAlongEast = to[0] - from[0] > to[1] - from[1];
  const [along, length] = isAlongEast ? [east - from[0], to[0] - from[0]] : [south - from[1], to[1] - from[1]];
  const left = stairs === Stairs.last ? length - along : along;
  return Math.min(CELLAR.depth, Math.floor(left) + 1);
}

export function ground(x: number, z: number): number {
  const [east, south] = [x / BLOCKS - CORNER.x, z / BLOCKS - CORNER.z];
  const land = Math.floor(levelled(PADS, x, z));
  const cellar = cellarAt(east, south);
  if (cellar !== null) {
    return LEVEL - cellar.depth;
  }
  return land + hillAt(east, south) - streamDepth(east, south) - dugOut(SUNKEN_LANE, east, south);
}
