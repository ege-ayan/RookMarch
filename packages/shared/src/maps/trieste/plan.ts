import { StrongholdKind } from "#/strongholds.ts";
import { Team } from "#/team.ts";

import type { FlatPlace } from "../game-map.ts";
import type { Bases } from "../kit/bases.ts";
import type { Rect } from "../kit/lines.ts";
import { apartFrom, carsOf, type Outskirts } from "../kit/outskirts.ts";
import type { Street } from "../kit/streets.ts";
import { Heading } from "../layout.ts";

/** Where everything lies, in metres: the sea in the south, a town around its canal, a castle, and stony hills in the north. */

export const LEVEL = 44;
export const SEA_LEVEL = 38;
/** On top of the hill with the castle, in blocks. */
export const SUMMIT = 74;

export const BASES: Bases = [
  { depot: [182, 322], field: [70, 320], level: LEVEL },
  { depot: [842, 322], field: [954, 320], level: LEVEL },
];

const line = (...places: readonly FlatPlace[]): readonly FlatPlace[] => places;

export const STREETS: readonly Street[] = [
  // The Corso, and the Riva along the sea.
  { places: line([330, 322], [694, 322]), width: 12, hasTrams: true },
  { places: line([310, 476], [710, 476]), width: 12, hasTrams: true },
  { places: line([330, 384], [650, 384]), width: 9 },
  { places: line([374, 262], [694, 262]), width: 9 },
  { places: line([440, 434], [580, 434]), width: 8 },
  { places: line([374, 262], [374, 384]), width: 8 },
  { places: line([440, 262], [440, 476]), width: 10 },
  { places: line([512, 262], [512, 384]), width: 9 },
  { places: line([580, 262], [580, 476]), width: 10 },
  { places: line([650, 262], [650, 476]), width: 9 },
  { places: line([330, 322], [330, 384]), width: 8 },
];

/** With how high the road lies at each place. */
type Road = { places: readonly (readonly [x: number, z: number, level: number])[]; width: number };
const road = (width: number, ...places: Road["places"]): Road => ({ places, width });

export const ROADS: readonly Road[] = [
  road(9, [200, 322, LEVEL], [330, 322, LEVEL]),
  road(9, [694, 322, LEVEL], [824, 322, LEVEL]),
  road(8, [330, 384, LEVEL], [294, 400, LEVEL], [292, 466, LEVEL], [310, 476, LEVEL]),
  road(8, [710, 476, LEVEL], [732, 462, LEVEL], [732, 322, LEVEL]),
  // Along the foot of the hills.
  road(7, [374, 262, LEVEL], [368, 206, 50], [420, 150, 58], [500, 134, 63], [560, 134, 69], [620, 150, SUMMIT]),
  // Up to the castle.
  road(7, [650, 262, LEVEL], [690, 240, 50], [696, 190, 59], [664, 150, 68], [620, 150, SUMMIT], [618, 166, SUMMIT]),
];

/** Far out: to the vineyards and over the hills. */
export const LANES: readonly (readonly FlatPlace[])[] = [
  line([420, 150], [340, 120], [230, 140], [130, 110], [60, 130]),
  line([664, 150], [740, 122], [830, 140], [920, 112], [980, 130]),
  line([500, 134], [506, 80], [480, 30], [490, -10]),
  line([250, 322], [240, 400], [236, 500]),
  line([780, 322], [790, 410], [796, 510]),
];

export const TRACKS: readonly (readonly FlatPlace[])[] = [0, 5].map((aside) =>
  line([-6, 460 + aside], [232, 460 + aside], [276, 446 + aside], [396, 446 + aside]),
);

/** The middle of the sea, so that its shore lies this far north of it. */
export const SEA = { places: line([-90, 664], [1114, 664]), half: 166 } as const;
export const QUAY = { places: line([420, 664], [600, 664]), half: 180 } as const;
export const SHORE = 484;
export const CANAL: readonly FlatPlace[] = [
  [512, 424],
  [512, 520],
];

export const MOLES: readonly { places: readonly FlatPlace[]; half: number }[] = [
  { places: line([350, 478], [350, 566]), half: 9 },
  { places: line([404, 478], [404, 552]), half: 6 },
  { places: line([560, 478], [560, 586]), half: 4 },
  { places: line([654, 478], [654, 560]), half: 11 },
  // What breaks the waves before the harbour.
  { places: line([392, 612], [506, 612]), half: 4 },
];
/** Rocks that reach out into the sea, with a white castle and with a lighthouse. */
export const HEADLANDS = [
  [232, 528],
  [800, 530],
] as const satisfies readonly FlatPlace[];

/** In the order west, east, and the one that went down. The bow lies at the end that its front looks to. */
export const SHIPS = {
  liberty: [361, 502, 10, 50],
  tramp: [566, 506, 10, 50],
  sunken: [440, 556, 50, 10],
} as const satisfies Record<string, Rect>;
export const CRANES: readonly FlatPlace[] = [
  [334, 484],
  [376, 484],
  [418, 484],
  [674, 484],
];

export const HILL: FlatPlace = [598, 192];
export const CASTLE: Rect = [594, 170, 42, 42];
export const OLD_CHURCH: { nave: Rect; tower: FlatPlace } = { nave: [558, 178, 29, 12], tower: [552, 181] };
export const THEATRE: FlatPlace = [548, 242];
export const CANAL_CHURCH: Rect = [500, 392, 24, 22];
export const TERMINUS: Rect = [400, 438, 28, 22];
export const TOWN_HALL: Rect = [595, 390, 40, 18];
/** Between the town hall and the sea. */
export const PIAZZA: Rect = [586, 409, 59, 60];
export const SQUARE: Rect = [492, 329, 41, 50];
export const VIADUCT: readonly FlatPlace[] = [
  [392, 196],
  [508, 196],
];

export const NEW_TOWN: readonly Rect[] = [
  [446, 390, 52, 39],
  [446, 439, 52, 30],
  [526, 390, 48, 39],
  [526, 439, 48, 30],
  [446, 329, 42, 50],
  [536, 329, 38, 50],
  [656, 390, 34, 80],
  [380, 329, 54, 50],
];
export const OLD_TOWN: readonly Rect[] = [
  [446, 268, 60, 47],
  [518, 268, 56, 47],
  [586, 268, 58, 47],
  [586, 329, 58, 50],
  [656, 268, 34, 47],
  [656, 329, 34, 50],
  [380, 268, 54, 47],
];

export const VINEYARDS: readonly Rect[] = [
  [246, 210, 90, 56],
  [430, 86, 60, 34],
  [716, 176, 90, 70],
  [150, 50, 100, 44],
  [780, 48, 120, 56],
  [540, 60, 90, 44],
  [250, 340, 34, 46],
];

export const TRENCHES: readonly (readonly FlatPlace[])[] = [
  line([524, 214], [532, 204], [530, 192], [538, 182]),
  line([640, 226], [652, 220], [656, 208], [664, 200]),
  line([346, 232], [354, 224], [352, 212]),
  line([714, 270], [720, 258], [714, 246]),
];

export const HOTSPOTS: readonly FlatPlace[] = [
  [512, 342],
  [424, 474],
  [614, 192],
  [616, 440],
  [350, 494],
  [560, 520],
  [654, 500],
  [512, 402],
  [414, 449],
  [340, 416],
  [476, 294],
  [546, 294],
  [466, 354],
  [614, 354],
  [548, 243],
  [408, 292],
  [672, 294],
  [574, 172],
  [470, 184],
];
/** The harbour with the station, the square on the Corso, and the yard of the castle. */
export const ZONES: readonly FlatPlace[] = [
  [424, 474],
  [512, 342],
  [614, 192],
];
export const TANK_POSTS: readonly FlatPlace[] = [
  [330, 322],
  [440, 322],
  [512, 322],
  [580, 322],
  [650, 322],
  [440, 384],
  [580, 384],
  [440, 474],
  [580, 474],
  [650, 474],
  [512, 262],
  [620, 152],
];

export const OUTSKIRTS: Outskirts = {
  strongholds: [
    { kind: StrongholdKind.hospital, at: [430, 152] },
    { kind: StrongholdKind.radioMast, at: [574, 80] },
    { kind: StrongholdKind.armsDealer, at: [454, 224] },
  ],
  supplies: apartFrom(ZONES, HOTSPOTS),
  cars: [
    ...carsOf(Team.allies, Heading.east, [
      [349, 338],
      [339, 225],
      [325, 434],
      [417, 146],
    ]),
    ...carsOf(Team.comintern, Heading.west, [
      [691, 334],
      [709, 238],
      [711, 432],
      [567, 56],
    ]),
  ],
};
