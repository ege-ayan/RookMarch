import { StrongholdKind } from "#/strongholds.ts";
import { Team } from "#/team.ts";

import type { FlatPlace } from "../game-map.ts";
import type { Bases } from "../kit/bases.ts";
import type { Rect } from "../kit/lines.ts";
import { apartFrom, carsOf, type Outskirts } from "../kit/outskirts.ts";
import { Heading } from "../layout.ts";

/** Where everything lies, in metres: a town on a slope between a river in the west and a wooded hill in the east. */

export const LEVEL = 47;
/** On top of the hill, in blocks like all levels. */
export const SUMMIT = 80;

export const BASES: Bases = [
  { depot: [186, 334], field: [74, 320], level: 45 },
  { depot: [846, 334], field: [952, 320], level: 45 },
];

/** With how high the road lies at each place. */
type Road = { places: readonly (readonly [x: number, z: number, level: number])[]; width: number };
const road = (width: number, ...places: Road["places"]): Road => ({ places, width });

export const STREETS: readonly Road[] = [
  road(10, [440, 330, LEVEL], [600, 330, LEVEL]),
  road(9, [512, 212, LEVEL], [512, 440, LEVEL]),
  road(8, [462, 274, LEVEL], [574, 274, LEVEL]),
  road(8, [462, 384, LEVEL], [574, 384, LEVEL]),
];
export const ROADS: readonly Road[] = [
  road(8, [204, 334, 45], [330, 336, 45], [404, 330, 46], [440, 330, LEVEL]),
  road(8, [600, 330, LEVEL], [690, 336, 47], [828, 334, 45]),
  // South of the town, past the station.
  road(
    7,
    [330, 336, 45],
    [350, 400, 45],
    [402, 442, 45],
    [512, 440, LEVEL],
    [620, 440, 46],
    [690, 400, 46],
    [690, 336, 47],
  ),
  // To the abbey, and over the northern bridge.
  road(7, [512, 212, LEVEL], [508, 150, LEVEL], [452, 140, 48], [380, 170, 46], [330, 250, 45], [330, 336, 45]),
  // Up the hill, around its southern side.
  road(7, [600, 330, LEVEL], [650, 306, 52], [694, 276, 60], [700, 234, 67], [672, 200, 74], [640, 206, SUMMIT]),
];

export const RIVER = {
  upper: [
    [474, -60],
    [462, 60],
    [454, 140],
    [440, 192],
  ],
  lower: [
    [440, 192],
    [426, 260],
    [424, 340],
    [440, 430],
    [466, 520],
    [448, 700],
  ],
} as const satisfies Record<string, readonly FlatPlace[]>;
export const RIVER_LEVEL = { upper: 44, lower: 38 } as const;
export const FALL: FlatPlace = [440, 192];

export const TRACKS: readonly (readonly FlatPlace[])[] = [388.25, 393.25].map((x) => [
  [x, -4],
  [x, 644],
]);
export const RAIL_LEVEL = 46;

export const HILL: FlatPlace = [640, 206];
export const CHURCH: { nave: Rect; tower: FlatPlace } = { nave: [530, 290, 29, 12], tower: [524, 293] };
export const ABBEY: Rect = [474, 158, 60, 52];
export const STATION: Rect = [368, 412, 14, 26];

export const QUARTERS: readonly Rect[] = [
  [464, 280, 42, 44],
  [464, 337, 42, 42],
  [518, 337, 56, 42],
  [518, 236, 56, 33],
  [464, 236, 42, 33],
  [518, 390, 56, 24],
  [464, 390, 42, 24],
  [580, 280, 24, 42],
  [580, 337, 24, 42],
];

/** Fields behind banks and hedges, from the west to the east. */
export const FIELDS: readonly Rect[] = [
  [300, 452, 44, 40],
  [348, 456, 36, 44],
  [300, 496, 44, 42],
  [348, 504, 36, 44],
  [404, 456, 32, 40],
  [472, 456, 44, 42],
  [520, 456, 46, 38],
  [478, 502, 40, 44],
  [522, 498, 48, 46],
  [574, 454, 44, 46],
  [622, 456, 46, 40],
  [574, 504, 44, 42],
  [622, 500, 50, 46],
  [626, 352, 52, 40],
  [628, 396, 48, 34],
  [282, 260, 40, 52],
  [340, 262, 42, 56],
  [284, 350, 40, 46],
  [360, 344, 24, 50],
  [676, 458, 44, 44],
  [708, 350, 46, 44],
];

export const TRENCHES: readonly (readonly FlatPlace[])[] = [
  [
    [604, 226],
    [608, 236],
    [618, 238],
    [626, 246],
    [638, 244],
    [648, 250],
  ],
  [
    [600, 186],
    [602, 198],
    [598, 208],
  ],
  [
    [656, 176],
    [664, 184],
    [662, 192],
  ],
  [
    [352, 286],
    [358, 298],
    [352, 310],
  ],
  [
    [454, 420],
    [466, 424],
    [478, 420],
  ],
];

export const HOTSPOTS: readonly FlatPlace[] = [
  [512, 322],
  [402, 418],
  [632, 212],
  [545, 296],
  [485, 304],
  [546, 358],
  [485, 356],
  [504, 184],
  [446, 214],
  [404, 330],
  [592, 330],
  [560, 440],
  [496, 476],
  [598, 478],
  [652, 372],
  [362, 290],
  [616, 246],
  [545, 252],
];
/** The station, the square before the church, and the chapel on the hill. */
export const ZONES: readonly FlatPlace[] = [
  [402, 418],
  [512, 322],
  [632, 212],
];
export const TANK_POSTS: readonly FlatPlace[] = [
  [330, 336],
  [404, 330],
  [462, 330],
  [512, 340],
  [570, 330],
  [650, 306],
  [402, 442],
  [512, 440],
  [620, 440],
  [512, 212],
  [690, 336],
];

export const OUTSKIRTS: Outskirts = {
  strongholds: [
    { kind: StrongholdKind.hospital, at: [486, 72] },
    { kind: StrongholdKind.radioMast, at: [558, 96] },
    { kind: StrongholdKind.armoury, at: [502, 520] },
    { kind: StrongholdKind.armsDealer, at: [550, 576] },
  ],
  supplies: apartFrom(ZONES, HOTSPOTS),
  cars: [
    ...carsOf(Team.allies, Heading.east, [
      [353, 340],
      [334, 206],
      [345, 418],
      [488, 86],
    ]),
    ...carsOf(Team.axis, Heading.west, [
      [676, 330],
      [699, 254],
      [693, 420],
      [536, 576],
    ]),
  ],
};
