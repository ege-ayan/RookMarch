import { StrongholdKind } from "#/strongholds.ts";
import { Team } from "#/team.ts";

import type { FlatPlace } from "../game-map.ts";
import type { Bases } from "../kit/bases.ts";
import type { Rect } from "../kit/lines.ts";
import { apartFrom, carsOf, type Outskirts } from "../kit/outskirts.ts";
import type { Street } from "../kit/streets.ts";
import { Heading } from "../layout.ts";

/** Where everything lies, in metres: a walled town between two ranges of hills, with an oasis before it. */

export const LEVEL = 43;

export const BASES: Bases = [
  { depot: [192, 322], field: [76, 330], level: 43 },
  { depot: [832, 322], field: [948, 320], level: 43 },
];

export const WADI: readonly FlatPlace[] = [
  [388, -60],
  [396, 110],
  [424, 190],
  [414, 290],
  [396, 366],
  [420, 470],
  [398, 560],
  [410, 700],
];
export const WADI_LEVEL = 37;
export const POOLS: readonly (readonly [x: number, z: number, reach: number])[] = [
  [404, 420, 7],
  [414, 448, 5],
  [398, 388, 4],
];

/** Of the town, in the middle of which the market lies. */
export const TOWN: Rect = [446, 236, 132, 120];
export const SQUARE: Rect = [496, 300, 32, 34];

const line = (...places: readonly FlatPlace[]): readonly FlatPlace[] => places;

export const STREETS: readonly Street[] = [
  { places: line([440, 317], [584, 317]), width: 8 },
  { places: line([512, 230], [512, 362]), width: 7 },
  { places: line([470, 262], [556, 262]), width: 5 },
];
export const ROADS: readonly Street[] = [
  { places: line([210, 322], [330, 326], [392, 318], [440, 317]), width: 8 },
  { places: line([584, 317], [640, 322], [720, 318], [814, 322]), width: 8 },
  // Around the town, for tanks.
  { places: line([330, 326], [372, 356], [430, 376], [512, 378], [594, 374], [640, 322]), width: 8 },
  { places: line([330, 326], [366, 240], [430, 216], [512, 214], [590, 218], [622, 250], [640, 322]), width: 8 },
  { places: line([512, 362], [512, 378], [540, 450], [600, 470]), width: 7 },
  { places: line([512, 230], [512, 214], [508, 170], [520, 128]), width: 7 },
];

/** Of the railway that brings phosphate from the mine to the sea. */
export const TRACK: readonly FlatPlace[] = [
  [280, 190],
  [420, 186],
  [540, 160],
  [600, 158],
  [740, 176],
];

export const FORT: Rect = [630, 190, 48, 44];
export const MINE: FlatPlace = [540, 128];
export const THEATRE: FlatPlace = [624, 456];
export const TEMPLE: Rect = [580, 416, 22, 14];
export const AQUEDUCT: readonly FlatPlace[] = [
  [604, 254],
  [604, 412],
];

export const HILLS: readonly { places: readonly FlatPlace[]; reach: number; rise: number }[] = [
  {
    places: line([250, 70], [360, 60], [470, 72], [560, 66], [680, 90], [790, 60]),
    reach: 74,
    rise: 30,
  },
  { places: line([240, 590], [340, 560], [450, 566], [560, 590]), reach: 70, rise: 26 },
  { places: line([680, 570], [780, 540], [900, 580]), reach: 74, rise: 28 },
  { places: line([680, 420], [704, 386]), reach: 48, rise: 14 },
  { places: line([330, 446], [306, 416]), reach: 46, rise: 13 },
];

export const TRENCHES: readonly (readonly FlatPlace[])[] = [
  line([336, 432], [330, 420], [336, 408], [328, 396]),
  line([684, 366], [678, 378], [684, 392], [676, 404]),
  line([360, 280], [356, 292], [362, 304]),
  line([664, 280], [660, 292], [666, 304]),
  line([452, 384], [464, 388], [476, 384], [488, 388]),
  line([540, 388], [552, 384], [564, 390], [574, 386]),
];

export const HOTSPOTS: readonly FlatPlace[] = [
  [512, 324],
  [392, 432],
  [650, 212],
  [541, 317],
  [476, 317],
  [512, 276],
  [512, 244],
  [402, 330],
  [512, 384],
  [590, 440],
  [624, 458],
  [524, 140],
  [478, 206],
  [600, 206],
  [330, 414],
  [690, 398],
  [440, 400],
  [610, 336],
];
/** The oasis, the market and the fort. */
export const ZONES: readonly FlatPlace[] = [
  [392, 432],
  [512, 324],
  [650, 212],
];
export const TANK_POSTS: readonly FlatPlace[] = [
  [330, 326],
  [372, 356],
  [430, 376],
  [512, 378],
  [594, 374],
  [640, 322],
  [430, 216],
  [512, 214],
  [590, 218],
  [540, 450],
  [700, 319],
];

export const OUTSKIRTS: Outskirts = {
  strongholds: [
    { kind: StrongholdKind.armoury, at: [454, 208] },
    { kind: StrongholdKind.hospital, at: [542, 144] },
    { kind: StrongholdKind.armsDealer, at: [550, 480] },
  ],
  supplies: apartFrom(ZONES, HOTSPOTS),
  cars: [
    ...carsOf(Team.allies, Heading.east, [
      [343, 318],
      [351, 213],
      [333, 455],
      [454, 222],
    ]),
    ...carsOf(Team.axis, Heading.west, [
      [671, 318],
      [681, 220],
      [679, 472],
      [542, 158],
    ]),
  ],
};
