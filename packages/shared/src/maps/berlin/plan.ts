import { StrongholdKind } from "#/strongholds.ts";
import { Team } from "#/team.ts";

import type { FlatPlace } from "../game-map.ts";
import type { Bases } from "../kit/bases.ts";
import type { Rect } from "../kit/lines.ts";
import { apartFrom, carsOf, type Outskirts } from "../kit/outskirts.ts";
import type { Street } from "../kit/streets.ts";
import { Heading } from "../layout.ts";

/** Where everything lies, in metres. The park is in the west, the city in the east, and the Spree flows north of both. */

export const LEVEL = 43;

export const BASES: Bases = [
  { depot: [186, 404], field: [72, 360], level: LEVEL },
  { depot: [842, 404], field: [952, 360], level: LEVEL },
];

export const SPREE: readonly FlatPlace[] = [
  [-80, 150],
  [140, 128],
  [300, 168],
  [400, 158],
  [452, 172],
  [540, 208],
  [604, 212],
  [700, 196],
  [860, 200],
  [1100, 180],
];
export const SPREE_LEVEL = 37;
export const SPREE_HALF = 13;

const line = (...places: readonly FlatPlace[]): readonly FlatPlace[] => places;

/** The great axis through the park and the gate, and the streets of the city. */
export const STREETS: readonly Street[] = [
  { places: line([206, 404], [612, 404]), width: 18 },
  { places: line([622, 404], [822, 404]), width: 20 },
  { places: line([604, 238], [604, 566]), width: 12, hasTrams: true },
  { places: line([684, 226], [684, 566]), width: 12 },
  { places: line([752, 226], [752, 566]), width: 12, hasTrams: true },
  { places: line([598, 278], [760, 278]), width: 12 },
  { places: line([598, 336], [760, 336]), width: 12 },
  { places: line([598, 482], [760, 482]), width: 12 },
  { places: line([452, 484], [604, 484]), width: 12 },
  { places: line([452, 540], [604, 540]), width: 12 },
  { places: line([452, 410], [452, 560]), width: 12 },
  { places: line([452, 198], [452, 404]), width: 12 },
  { places: line([452, 70], [452, 146]), width: 12 },
  { places: line([604, 90], [604, 186]), width: 12 },
  { places: line([380, 122], [814, 122]), width: 12 },
  { places: line([452, 270], [604, 270]), width: 12 },
];
/** Paths of the park. */
export const PATHS: readonly Street[] = [
  { places: line([246, 260], [300, 320], [400, 404], [444, 470]), width: 5 },
  { places: line([246, 540], [320, 470], [400, 404], [446, 330]), width: 5 },
  { places: line([400, 250], [400, 540]), width: 6 },
  { places: line([240, 330], [446, 300]), width: 4 },
];

/** Of a tunnel that was never finished, and is full of water. */
export const DITCH: readonly FlatPlace[] = [
  [494, 286],
  [496, 320],
  [492, 384],
];

export const REICHSTAG: Rect = [546, 288, 44, 68];
export const OPERA: Rect = [462, 288, 20, 52];
export const MINISTRY: Rect = [462, 212, 54, 48];
export const GATE: Rect = [613, 384, 7, 40];
export const COLUMN: FlatPlace = [400, 404];
export const FLAK_TOWER: Rect = [316, 474, 30, 30];
export const CHANCELLERY: Rect = [618, 442, 54, 28];
export const TERMINUS: Rect = [470, 70, 64, 36];

export const QUARTERS: readonly Rect[] = [
  [616, 236, 60, 34],
  [616, 286, 60, 42],
  [616, 344, 60, 34],
  [692, 236, 52, 34],
  [692, 286, 52, 42],
  [692, 344, 52, 46],
  [692, 418, 52, 56],
  [692, 490, 52, 60],
  [616, 490, 60, 60],
  [760, 236, 46, 90],
  [760, 344, 46, 46],
  [760, 418, 46, 60],
  [760, 490, 46, 60],
  [460, 424, 60, 52],
  [532, 424, 62, 52],
  [460, 492, 62, 40],
  [534, 492, 62, 40],
  [460, 548, 62, 34],
  [534, 548, 62, 34],
  [380, 70, 62, 44],
  [380, 130, 64, 20],
  [462, 130, 62, 28],
  [546, 70, 50, 44],
  [534, 130, 62, 40],
  [612, 70, 70, 44],
  [612, 130, 70, 40],
  [690, 70, 56, 44],
  [754, 70, 56, 44],
  [690, 130, 56, 36],
  [764, 130, 46, 36],
];

export const TRENCHES: readonly (readonly FlatPlace[])[] = [
  line([360, 280], [364, 292], [358, 304], [364, 318]),
  line([356, 432], [362, 446], [356, 458], [362, 470]),
  line([420, 330], [426, 342], [420, 356], [426, 368]),
  line([520, 286], [526, 296], [522, 306]),
  line([522, 336], [526, 346], [520, 358]),
  line([530, 372], [544, 376], [558, 372], [572, 378]),
];

export const HOTSPOTS: readonly FlatPlace[] = [
  [512, 324],
  [408, 382],
  [648, 396],
  [566, 322],
  [472, 314],
  [530, 236],
  [452, 236],
  [452, 120],
  [604, 246],
  [512, 384],
  [644, 456],
  [334, 420],
  [360, 330],
  [646, 306],
  [490, 448],
  [562, 448],
  [718, 446],
  [420, 440],
];
/**
 * The park south of the column, the square before the parliament, and a courtyard behind it. The parliament stands in the
 * way of whoever comes from the east, so their zone is nearer to the middle than the one in the west.
 */
export const ZONES: readonly FlatPlace[] = [
  [420, 440],
  [512, 324],
  [646, 306],
];
export const TANK_POSTS: readonly FlatPlace[] = [
  [320, 404],
  [452, 404],
  [540, 404],
  [604, 404],
  [684, 404],
  [604, 336],
  [452, 270],
  [604, 278],
  [684, 336],
  [452, 484],
  [604, 482],
  [684, 482],
  [452, 122],
];

export const OUTSKIRTS: Outskirts = {
  strongholds: [
    { kind: StrongholdKind.radioMast, at: [518, 40] },
    { kind: StrongholdKind.armoury, at: [566, 600] },
  ],
  supplies: apartFrom(ZONES, HOTSPOTS),
  cars: [
    ...carsOf(Team.comintern, Heading.east, [
      [343, 340],
      [345, 434],
      [355, 238],
      [416, 544],
    ]),
    ...carsOf(Team.axis, Heading.west, [
      [683, 304],
      [675, 450],
      [687, 259],
      [566, 614],
    ]),
  ],
};
