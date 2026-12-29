import { StrongholdKind } from "#/strongholds.ts";
import { Team } from "#/team.ts";

import type { FlatPlace } from "../game-map.ts";
import type { Bases } from "../kit/bases.ts";
import type { Rect } from "../kit/lines.ts";
import { apartFrom, carsOf, type Outskirts } from "../kit/outskirts.ts";
import type { Street } from "../kit/streets.ts";
import { Heading } from "../layout.ts";

/** Where everything lies, in metres. The city stands between the steppe in the west and the frozen Volga in the east. */

export const CITY_LEVEL = 44;
export const ICE_LEVEL = 36;

export const BASES: Bases = [
  { depot: [190, 320], field: [78, 320], level: 44 },
  { depot: [838, 320], field: [946, 320], level: 42 },
];

const straight = (...places: readonly FlatPlace[]): readonly FlatPlace[] => places;

/** In the city. The three long ones run beside the river. */
export const STREETS: readonly Street[] = [
  { places: straight([450, 72], [450, 572]), width: 12 },
  { places: straight([574, 151], [574, 418]), width: 12, hasTrams: true },
  { places: straight([574, 454], [574, 566]), width: 12, hasTrams: true },
  { places: straight([638, 151], [638, 566]), width: 12 },
  { places: straight([450, 157], [660, 157]), width: 12 },
  { places: straight([450, 236], [660, 236]), width: 12 },
  { places: straight([404, 276], [664, 276]), width: 12 },
  { places: straight([404, 364], [664, 364]), width: 12 },
  { places: straight([450, 406], [656, 406]), width: 10 },
  { places: straight([404, 464], [656, 464]), width: 12 },
  { places: straight([450, 524], [650, 524]), width: 12 },
];

/** Out of mud and snow: from the depots into the city. */
export const ROADS: readonly Street[] = [
  { places: straight([206, 320], [330, 320], [372, 314], [392, 284], [404, 276]), width: 8 },
  { places: straight([330, 320], [372, 330], [392, 358], [404, 364]), width: 8 },
  { places: straight([372, 262], [372, 566]), width: 6 },
  { places: straight([372, 462], [404, 464]), width: 8 },
  { places: straight([336, 316], [310, 250], [330, 210], [352, 192]), width: 6 },
];
export const ICE_ROAD: readonly FlatPlace[] = [
  [822, 320],
  [790, 316],
  [752, 326],
  [716, 316],
  [690, 322],
  [662, 340],
  [644, 364],
];

export const TRACKS: readonly (readonly FlatPlace[])[] = [408.25, 413.25, 418.25].map((x) => [
  [x, 40],
  [x, 604],
]);

export const RAVINE: readonly FlatPlace[] = [
  [386, 440],
  [440, 442],
  [500, 432],
  [574, 436],
  [630, 440],
  [710, 434],
];
export const VOLGA: readonly FlatPlace[] = [
  [750, -80],
  [738, 90],
  [746, 320],
  [734, 480],
  [752, 740],
];
/** From its middle to the foot of its banks. */
export const VOLGA_HALF = 44;

/** Mamayev Kurgan. */
export const KURGAN: FlatPlace = [350, 176];

export const TRENCHES: readonly (readonly FlatPlace[])[] = [
  [
    [308, 158],
    [322, 146],
    [338, 144],
    [352, 138],
    [368, 146],
    [382, 160],
    [386, 178],
    [378, 194],
  ],
  [
    [334, 170],
    [344, 160],
    [358, 162],
    [366, 174],
    [362, 188],
    [350, 194],
  ],
  [
    [366, 174],
    [378, 172],
    [386, 178],
  ],
  // Before the river, where the last of the city was held.
  [
    [656, 176],
    [654, 190],
  ],
  [
    [652, 246],
    [656, 256],
    [652, 266],
  ],
  [
    [652, 374],
    [656, 386],
    [652, 398],
  ],
  // In the steppe.
  [
    [296, 268],
    [302, 282],
    [296, 296],
    [302, 308],
  ],
  [
    [302, 332],
    [296, 344],
    [302, 360],
    [296, 376],
    [302, 392],
  ],
];

/** Blocks of houses between the streets, from the north to the south. */
export const QUARTERS = {
  workers: [
    [457, 164, 50, 65],
    [515, 164, 52, 65],
  ],
  centre: [
    [457, 243, 50, 26],
    [515, 243, 52, 26],
    [581, 243, 50, 26],
    [612, 284, 19, 32],
    [581, 322, 50, 35],
    [457, 371, 50, 29],
    [515, 371, 52, 29],
    [581, 371, 50, 29],
  ],
  south: [
    [457, 471, 50, 46],
    [581, 471, 50, 46],
    [457, 531, 50, 30],
    [515, 531, 52, 30],
    [581, 531, 50, 30],
  ],
} as const satisfies Record<string, readonly Rect[]>;

export const FACTORY = {
  hall: [464, 86, 84, 48],
  forge: [566, 86, 48, 24],
  store: [620, 86, 24, 48],
  chimneys: [
    [557, 94],
    [557, 108],
    [557, 122],
  ],
} as const;

export const STATION: Rect = [428, 296, 16, 48];
export const FOUNTAIN: FlatPlace = [512, 308];
export const STORE: Rect = [581, 284, 28, 24];
export const PAVLOV: Rect = [588, 166, 36, 13];
export const MILL: Rect = [646, 194, 18, 26];
export const ELEVATOR: Rect = [532, 484, 18, 14];

export const HOTSPOTS: readonly FlatPlace[] = [
  [512, 326],
  [426, 398],
  [606, 204],
  [436, 320],
  [598, 297],
  [482, 196],
  [541, 196],
  [506, 110],
  [590, 98],
  [655, 230],
  [350, 176],
  [541, 478],
  [482, 494],
  [606, 494],
  [516, 434],
  [676, 368],
  [560, 340],
  [380, 420],
];
/** The goods yard, the fountain and the square before Pavlov's house. */
export const ZONES: readonly FlatPlace[] = [
  [426, 398],
  [512, 326],
  [606, 204],
];

export const TANK_POSTS: readonly FlatPlace[] = [
  [450, 276],
  [574, 276],
  [450, 364],
  [574, 364],
  [512, 344],
  [450, 236],
  [574, 236],
  [638, 276],
  [638, 364],
  [574, 464],
  [450, 464],
  [340, 320],
  [690, 322],
];

export const OUTSKIRTS: Outskirts = {
  strongholds: [
    { kind: StrongholdKind.hospital, at: [414, 160] },
    { kind: StrongholdKind.armoury, at: [638, 112] },
    { kind: StrongholdKind.radioMast, at: [502, 48] },
    { kind: StrongholdKind.armsDealer, at: [526, 584] },
  ],
  supplies: apartFrom(ZONES, HOTSPOTS),
  cars: [
    ...carsOf(Team.axis, Heading.east, [
      [344, 297],
      [335, 284],
      [329, 460],
      [413, 174],
    ]),
    ...carsOf(Team.comintern, Heading.west, [
      [683, 322],
      [671, 258],
      [680, 408],
      [638, 126],
    ]),
  ],
};
