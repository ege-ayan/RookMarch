import { StrongholdKind } from "#/strongholds.ts";
import { Team } from "#/team.ts";

import type { FlatPlace } from "../game-map.ts";
import type { Bases } from "../kit/bases.ts";
import type { Rect } from "../kit/lines.ts";
import { apartFrom, carsOf, type Outskirts } from "../kit/outskirts.ts";
import type { Street } from "../kit/streets.ts";
import { Heading } from "../layout.ts";

/** Where everything lies, in metres: villages and ripe fields between a railway on its bank and a small river. */

export const LEVEL = 44;
export const RAIL_LEVEL = 51;

export const BASES: Bases = [
  { depot: [182, 322], field: [70, 320], level: LEVEL },
  { depot: [842, 322], field: [954, 320], level: LEVEL },
];

const line = (...places: readonly FlatPlace[]): readonly FlatPlace[] => places;

/** Dust in July, and ruts that never dry in the hollows. */
export const ROADS: readonly Street[] = [
  { places: line([200, 322], [330, 326], [420, 320], [512, 318], [604, 322], [694, 318], [824, 322]), width: 9 },
  { places: line([512, 130], [512, 318], [508, 440], [512, 520]), width: 7 },
  { places: line([330, 326], [350, 420], [420, 446], [508, 440], [612, 446], [676, 416], [694, 318]), width: 7 },
  { places: line([330, 326], [352, 232], [420, 222], [512, 226], [600, 224], [676, 238], [694, 318]), width: 7 },
];

/** The railway from Belgorod to Kursk crosses the whole field on a bank as high as a house. */
export const RAILWAY: readonly FlatPlace[] = [
  [-60, 170],
  [280, 166],
  [512, 160],
  [760, 164],
  [1090, 158],
];
/** Where roads go under it. */
export const UNDERPASSES: readonly number[] = [396, 512, 636];

export const RIVER: readonly FlatPlace[] = [
  [-60, 560],
  [200, 548],
  [340, 510],
  [440, 496],
  [560, 506],
  [680, 520],
  [820, 548],
  [1080, 540],
];
export const RIVER_LEVEL = 38;

/** Dug across the way of the tanks, with a gap at each road. */
export const DITCHES: readonly (readonly FlatPlace[])[] = [
  line([444, 236], [450, 264], [444, 292], [450, 308]),
  line([450, 332], [444, 362], [452, 396], [446, 428]),
  line([580, 238], [574, 266], [580, 292], [576, 310]),
  line([576, 334], [582, 364], [574, 396], [580, 430]),
];

/** Of the collective farm in the middle, the villages, and what lies around them. */
export const FARM: Rect = [476, 268, 74, 92];
export const CHURCH: { nave: Rect; tower: FlatPlace } = { nave: [366, 352, 29, 12], tower: [360, 355] };
export const STATION: Rect = [560, 176, 30, 12];
export const BRICKWORKS: Rect = [610, 184, 48, 24];
export const WINDMILLS: readonly FlatPlace[] = [
  [406, 262],
  [626, 384],
];

/** From the villages to fields and hamlets far out. */
export const LANES: readonly (readonly FlatPlace[])[] = [
  line([396, 222], [396, 150], [372, 96], [290, 74], [180, 92], [60, 70]),
  line([512, 134], [530, 96], [640, 20], [660, -10]),
  line([636, 228], [636, 150], [716, 108], [820, 92], [960, 110]),
  line([352, 420], [300, 478], [180, 500], [60, 480]),
  line([676, 416], [728, 480], [850, 506], [970, 486]),
  line([510, 514], [500, 590], [430, 650]),
];

/** What the melting snow of many springs has washed out of the black earth. */
export const GULLIES: readonly (readonly FlatPlace[])[] = [
  line([150, 130], [176, 160], [240, 140], [300, 120]),
  line([250, 460], [262, 486], [250, 520], [262, 542]),
  line([770, 470], [756, 496], [768, 524], [760, 540]),
  line([700, 90], [742, 64], [800, 58], [846, 30]),
  line([860, 200], [890, 226], [880, 262]),
  line([120, 420], [150, 440], [160, 470]),
];

export const Crop = {
  wheat: "wheat",
  stubble: "stubble",
  sunflowers: "sunflowers",
  potatoes: "potatoes",
  clover: "clover",
} as const;
export type Crop = (typeof Crop)[keyof typeof Crop];

export const FIELDS: readonly { rect: Rect; crop: Crop }[] = [
  { rect: [356, 244, 40, 64], crop: Crop.wheat },
  { rect: [400, 276, 40, 34], crop: Crop.sunflowers },
  { rect: [396, 374, 44, 56], crop: Crop.wheat },
  { rect: [456, 366, 44, 62], crop: Crop.sunflowers },
  { rect: [520, 372, 48, 56], crop: Crop.wheat },
  { rect: [586, 336, 44, 30], crop: Crop.stubble },
  { rect: [588, 396, 60, 36], crop: Crop.sunflowers },
  { rect: [586, 240, 56, 66], crop: Crop.wheat },
  { rect: [646, 254, 40, 50], crop: Crop.potatoes },
  { rect: [456, 236, 48, 26], crop: Crop.stubble },
  { rect: [522, 234, 46, 28], crop: Crop.potatoes },
  { rect: [210, 200, 110, 90], crop: Crop.wheat },
  { rect: [214, 350, 100, 100], crop: Crop.stubble },
  { rect: [708, 210, 110, 84], crop: Crop.stubble },
  { rect: [712, 350, 100, 110], crop: Crop.wheat },
  { rect: [360, 40, 140, 100], crop: Crop.clover },
  { rect: [530, 34, 160, 104], crop: Crop.wheat },
  { rect: [380, 548, 110, 70], crop: Crop.wheat },
  { rect: [540, 552, 130, 66], crop: Crop.stubble },
  { rect: [110, 190, 84, 96], crop: Crop.sunflowers },
  { rect: [110, 356, 90, 54], crop: Crop.potatoes },
  { rect: [206, 20, 130, 40], crop: Crop.stubble },
  { rect: [40, 90, 96, 60], crop: Crop.wheat },
  { rect: [190, 180, 126, 16], crop: Crop.potatoes },
  { rect: [40, 500, 150, 34], crop: Crop.sunflowers },
  { rect: [60, 580, 150, 50], crop: Crop.wheat },
  { rect: [240, 566, 116, 60], crop: Crop.potatoes },
  { rect: [832, 380, 90, 80], crop: Crop.sunflowers },
  { rect: [830, 230, 40, 60], crop: Crop.potatoes },
  { rect: [740, 116, 130, 38], crop: Crop.sunflowers },
  { rect: [860, 16, 120, 70], crop: Crop.wheat },
  { rect: [890, 118, 100, 34], crop: Crop.stubble },
  { rect: [780, 572, 130, 56], crop: Crop.wheat },
  { rect: [860, 500, 120, 26], crop: Crop.stubble },
  { rect: [700, 568, 66, 60], crop: Crop.sunflowers },
];

export const TRENCHES: readonly (readonly FlatPlace[])[] = [
  line([426, 240], [432, 250], [426, 262], [432, 272]),
  line([424, 336], [430, 348], [424, 360]),
  line([600, 312], [594, 300], [600, 288]),
  line([598, 376], [604, 386], [598, 396]),
  line([468, 212], [480, 208], [492, 214], [502, 208]),
  line([524, 210], [536, 206], [548, 212]),
  line([462, 440], [474, 434], [486, 440], [498, 434]),
  line([340, 290], [346, 300], [340, 312]),
  line([684, 332], [678, 344], [684, 356]),
];

export const HOTSPOTS: readonly FlatPlace[] = [
  [512, 330],
  [402, 340],
  [622, 236],
  [490, 288],
  [536, 300],
  [512, 172],
  [580, 194],
  [634, 214],
  [396, 236],
  [612, 380],
  [486, 392],
  [544, 398],
  [418, 402],
  [506, 462],
  [540, 466],
  [420, 290],
  [614, 330],
  [676, 372],
];
/** The village with the church, the collective farm, and the fields below the station. */
export const ZONES: readonly FlatPlace[] = [
  [402, 340],
  [512, 330],
  [622, 236],
];
export const TANK_POSTS: readonly FlatPlace[] = [
  [330, 326],
  [420, 320],
  [512, 318],
  [604, 322],
  [694, 318],
  [420, 446],
  [508, 440],
  [612, 446],
  [420, 222],
  [512, 226],
  [600, 224],
];

export const OUTSKIRTS: Outskirts = {
  strongholds: [
    { kind: StrongholdKind.hospital, at: [430, 96] },
    { kind: StrongholdKind.radioMast, at: [542, 80] },
    { kind: StrongholdKind.armoury, at: [454, 536] },
    { kind: StrongholdKind.armsDealer, at: [558, 560] },
  ],
  supplies: apartFrom(ZONES, HOTSPOTS),
  cars: [
    ...carsOf(Team.axis, Heading.east, [
      [349, 326],
      [336, 238],
      [345, 424],
      [416, 96],
    ]),
    ...carsOf(Team.comintern, Heading.west, [
      [675, 322],
      [687, 228],
      [683, 416],
      [544, 560],
    ]),
  ],
};
