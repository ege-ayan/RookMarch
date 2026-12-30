import { bandOn, onWing } from "../solid/bands.ts";
import type { Solid } from "../solid/box-model.ts";
import { redSideStar, redTopStar, roundSideStar, roundTopStar, sideCross, topCross } from "../solid/insignia.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, ribs, tiers, tube, wheel, wing } from "../solid/shapes.ts";
import {
  atTip,
  BLACK,
  canopyOf,
  cowling,
  exhausts,
  fin,
  inFrontEdge,
  type PlaneLights,
  type PlaneModel,
  panesOf,
  RUBBER,
  STEEL,
  spinner,
  WHITE,
  YELLOW,
} from "./plane-parts.ts";

const NAVY = { top: "#3f5c78", belly: "#c3c8c4", dark: "#2c4258" } as const;

const DAUNTLESS_WING = wing(
  [
    { x: 3.6, z: [-15, 12], y: -4.4, thick: 3 },
    { x: 14, z: [-14.4, 11], y: -4.2, thick: 2.7 },
    { x: 48, z: [-7, 6], y: -0.2, thick: 1.3 },
    { x: 56, z: [-3.4, 4], y: 0.7, thick: 0.8 },
    { x: 59, z: [0, 2.4], y: 1, thick: 0.5 },
  ],
  NAVY.top,
  NAVY.belly,
);

/** The two brakes that open behind each wing, full of holes. */
const BRAKES: readonly Solid[] = [
  ...[
    { y: -1.6, lift: 1.8 },
    { y: -5, lift: -1.8 },
  ].map(({ y, lift }) =>
    wing(
      [
        { x: 5, z: [10, 17], y: y + lift, thick: 0.6 },
        { x: 28, z: [8.4, 14.6], y: y + lift + 2.4, thick: 0.6 },
      ],
      "#b03a2c",
    ),
  ),
  ...[7, 11, 15, 19, 23].flatMap((x) =>
    [11.4, 14].map((z) =>
      box(
        [x, 0.5 + (x - 5) * 0.1, z - (x - 5) * 0.09],
        [x + 1.7, 0.8 + (x - 5) * 0.1, z + 1.5 - (x - 5) * 0.09],
        BLACK,
      ),
    ),
  ),
].flatMap(mirrored);

const DAUNTLESS_LIGHTS: PlaneLights = {
  landing: inFrontEdge(DAUNTLESS_WING, 40),
  tip: atTip(DAUNTLESS_WING),
  tail: [0, 6, 49.9],
};

/** The SBD: blue over white like the sea, a long glasshouse for two, and red brakes full of holes. */
export const DAUNTLESS: PlaneModel = {
  airframe: [
    ...cowling([-40, -27], 5.8, NAVY.top),
    ...spinner(-40, 1.8, STEEL),
    ribs(
      [
        { z: -27, half: 5.2, y: [-5.4, 5.2], cut: 2.4 },
        { z: -10, half: 4.6, y: [-5.6, 5], cut: 1.8 },
        { z: 14, half: 3.8, y: [-4, 4.8], cut: 1.6 },
        { z: 40, half: 1.2, y: [-0.6, 3.6], cut: 0.5 },
        { z: 48, half: 0.5, y: [0.6, 3] },
      ],
      NAVY.top,
      NAVY.belly,
    ),
    ...exhausts([-27, -23], 5.2, -3),
    // Two machine guns look back.
    ...mirrored(tube([0.8, 7.8], [16, 26], 0.4, BLACK)),
    ...mirrored(DAUNTLESS_WING),
    ...BRAKES,
    ...mirrored(
      wing(
        [
          { x: 0.8, z: [35, 46], y: 3, thick: 1.1 },
          { x: 19, z: [38, 45], y: 3, thick: 0.8 },
          { x: 23, z: [40.4, 44], y: 3, thick: 0.6 },
        ],
        NAVY.top,
        NAVY.belly,
      ),
    ),
    fin(
      [
        { y: 3, z: [27, 48] },
        { y: 6, z: [36, 49.6] },
        { y: 13, z: [40, 49] },
        { y: 15.4, z: [43, 47] },
      ],
      NAVY.top,
    ),
    fin(
      [
        { y: 4, z: [48.6, 50] },
        { y: 13, z: [47.6, 49.2] },
      ],
      WHITE,
      1.1,
    ),
    ...mirrored(tube([1.4, 5.2], [-36, -26], 0.45, BLACK)),
    ...onWing(DAUNTLESS_WING, [42, 0], (at) => roundTopStar(at, 5)).flatMap(mirrored),
    ...roundSideStar([3.6, 0.4, 19], 3).flatMap(mirrored),
    ...panesOf(DAUNTLESS_LIGHTS),
  ],
  canopy: canopyOf(
    [
      { z: -15, half: 2, y: [4.6, 5] },
      { z: -11, half: 2.7, y: [4.6, 8.6], cut: 0.9 },
      { z: 12, half: 2.7, y: [4.4, 8.4], cut: 0.9 },
      { z: 17, half: 2, y: [4, 6], cut: 0.7 },
    ],
    [-10.8, -6, -1, 4, 8.6, 11.8],
  ),
  propellers: [{ at: [0, 0, -41], reach: 16 }],
  muzzles: [
    [-1.4, 5.2, -41],
    [1.4, 5.2, -41],
  ],
  lights: DAUNTLESS_LIGHTS,
};

const MOSS = { top: "#59623c", belly: "#95a6a8", dark: "#3a432a", nose: YELLOW } as const;

/** Each wing first falls and then rises. */
const GULL_WING = wing(
  [
    { x: 3.4, z: [-13, 11], y: -3.4, thick: 3.2 },
    { x: 17, z: [-12.4, 10.4], y: -8.4, thick: 3 },
    { x: 48, z: [-7.6, 7], y: -1.6, thick: 1.6 },
    { x: 58, z: [-5.4, 5.6], y: 0.6, thick: 1 },
  ],
  MOSS.top,
  MOSS.belly,
);
const STUKA_BODY = ribs(
  [
    { z: -40, half: 3, y: [-4, 3], cut: 1.2 },
    { z: -34, half: 3.8, y: [-7.6, 3.8], cut: 1.2 },
    { z: -22, half: 4, y: [-6.6, 4.4], cut: 1.2 },
    { z: -10, half: 4.2, y: [-5, 4.8], cut: 1.2 },
    { z: 14, half: 3.6, y: [-4, 4.6], cut: 1.2 },
    { z: 47, half: 1, y: [-0.6, 3.4], cut: 0.3 },
  ],
  MOSS.top,
  MOSS.belly,
);

/** A wheel that never goes in, in a boot of tin, with the siren on its leg. */
const BOOT: readonly Solid[] = [
  tiers(
    [
      { y: -18.6, x: 17, half: 1.8, z: [-10, 0], cut: 1.2 },
      { y: -15, x: 17, half: 2.4, z: [-12.4, 3.6], cut: 1.6 },
      { y: -11.6, x: 17, half: 2.3, z: [-11.4, 1.6], cut: 1.4 },
      { y: -9, x: 17, half: 1.7, z: [-9.4, -2], cut: 1 },
    ],
    MOSS.top,
  ),
  wheel([16, -17.6, -5], 3.2, 2, RUBBER),
  tube([14.2, -11], [-15, -10], [0.5, 0.9], STEEL),
  box([13.9, -13, -14.4], [14.5, -9, -13.8], BLACK),
];

/** Outside of its machine guns. */
const STUKA_LIGHTS: PlaneLights = {
  landing: inFrontEdge(GULL_WING, 38),
  tip: atTip(GULL_WING),
  tail: [0, 7, 50.3],
};

/** The Ju 87: bent wings, wheels in boots, an upright tail, and a howl before it strikes. */
export const STUKA: PlaneModel = {
  airframe: [
    STUKA_BODY,
    bandOn(STUKA_BODY, [-40, -36], MOSS.nose),
    ...spinner(-40, 3, MOSS.nose, WHITE),
    box([-2.6, -7, -34.9], [2.6, -3.8, -34.1], BLACK),
    ...exhausts([-33, -20], 4.4, 1.2),
    tube([0, 8], [15, 25], 0.4, BLACK),
    ...mirrored(GULL_WING),
    ...mirrored(bandOn(GULL_WING, [23, 30], MOSS.dark)),
    ...mirrored(bandOn(GULL_WING, [45, 51], MOSS.dark)),
    // Its flaps hang free behind the wings.
    ...mirrored(
      wing(
        [
          { x: 17.6, z: [11, 14.4], y: -9.4, thick: 0.7 },
          { x: 56, z: [6.6, 9], y: -0.6, thick: 0.6 },
        ],
        MOSS.dark,
      ),
    ),
    ...BOOT.flatMap(mirrored),
    ...mirrored(
      wing(
        [
          { x: 0.8, z: [35, 47], y: 3.4, thick: 1.2 },
          { x: 21, z: [36.4, 46.4], y: 3.4, thick: 0.9 },
        ],
        MOSS.top,
        MOSS.belly,
      ),
    ),
    // Struts under the tail.
    ...mirrored(
      wing(
        [
          { x: 1, z: [40, 41], y: -0.4, thick: 0.6 },
          { x: 12, z: [40, 41], y: 3, thick: 0.6 },
        ],
        STEEL,
      ),
    ),
    fin(
      [
        { y: 3, z: [33, 50.4] },
        { y: 14.4, z: [38, 50] },
        { y: 16, z: [40, 48.6] },
      ],
      MOSS.top,
    ),
    bandOn(STUKA_BODY, [27, 31], YELLOW),
    ...mirrored(tube([26, -6.2], [-14.6, -9], 0.45, BLACK)),
    ...onWing(GULL_WING, [40, -0.4], (at) => topCross(at, 3.2)).flatMap(mirrored),
    ...sideCross([3.35, 0.4, 21], 2.8, 0).flatMap(mirrored),
    ...panesOf(STUKA_LIGHTS),
  ],
  canopy: canopyOf(
    [
      { z: -13, half: 2, y: [4.2, 4.6] },
      { z: -9, half: 2.7, y: [4.2, 9.4], cut: 0.5 },
      { z: 10, half: 2.7, y: [4.2, 9], cut: 0.5 },
      { z: 18, half: 1.8, y: [4, 5.6], cut: 0.5 },
    ],
    [-8.8, -4, 1, 5.6, 9.8],
  ),
  propellers: [{ at: [0, 0, -41], reach: 17 }],
  muzzles: [
    [-26, -6.2, -15],
    [26, -6.2, -15],
  ],
  lights: STUKA_LIGHTS,
};

const EARTH = { top: "#5d6b3c", belly: "#8fb0c0", dark: "#33402a", brown: "#7a5a3a", nose: "#b5342b" } as const;

const IL_2_WING = wing(
  [
    { x: 4, z: [-14, 12], y: -4.4, thick: 3.4 },
    { x: 19, z: [-13.6, 11.4], y: -4.2, thick: 3 },
    { x: 54, z: [-6, 7], y: -0.8, thick: 1.4 },
    { x: 60, z: [-3, 5], y: -0.2, thick: 0.8 },
  ],
  EARTH.top,
  EARTH.belly,
);
const IL_2_BODY = ribs(
  [
    { z: -40, half: 3.2, y: [-3.6, 3.2], cut: 1.6 },
    { z: -33, half: 4.8, y: [-6, 4.8], cut: 2 },
    { z: -12, half: 5.2, y: [-6.4, 5.6], cut: 2 },
    { z: 14, half: 4.2, y: [-4.8, 5], cut: 1.7 },
    { z: 44, half: 1.2, y: [-0.6, 3.6], cut: 0.5 },
  ],
  EARTH.top,
  EARTH.belly,
);

/** Outside of its cannons and rockets. */
const IL_2_LIGHTS: PlaneLights = {
  landing: inFrontEdge(IL_2_WING, 44),
  tip: atTip(IL_2_WING),
  tail: [0, 8, 48.8],
};

/** The Il-2: a tub of armour with broad wings, wheels in fat pods, and two cannons as long as a man. */
export const IL_2: PlaneModel = {
  airframe: [
    IL_2_BODY,
    ...spinner(-40, 3.2, EARTH.nose),
    bandOn(IL_2_BODY, [-30, -20], EARTH.brown),
    bandOn(IL_2_BODY, [15, 22], EARTH.brown),
    bandOn(IL_2_BODY, [30, 35], EARTH.dark),
    // The intake over its armoured engine.
    ribs(
      [
        { z: -27, x: 2, half: 1.4, y: [4.4, 7.4], cut: 0.5 },
        { z: -14, x: 2, half: 1.4, y: [4.4, 6.8], cut: 0.5 },
      ],
      EARTH.dark,
    ),
    box([1, 5.4, -27.2], [3, 7, -26.9], BLACK),
    ...exhausts([-34, -21], 5.2, 1.8),
    // The heavy machine gun of its second man.
    tube([0, 8.2], [8, 21], 0.6, BLACK),
    ...mirrored(IL_2_WING),
    ...mirrored(bandOn(IL_2_WING, [23, 32], EARTH.brown)),
    ...mirrored(bandOn(IL_2_WING, [48, 54], EARTH.dark)),
    // Its wheels stay half outside, in front of the wings.
    ...mirrored(
      ribs(
        [
          { z: -22, x: 16.6, half: 1.4, y: [-7.4, -4.4], cut: 0.8 },
          { z: -15, x: 16.6, half: 3, y: [-9.6, -3], cut: 1.4 },
          { z: 0, x: 16.6, half: 3, y: [-9.6, -3.4], cut: 1.4 },
          { z: 11, x: 16.6, half: 1, y: [-6, -4], cut: 0.4 },
        ],
        EARTH.top,
        EARTH.belly,
      ),
    ),
    ...mirrored(wheel([15.8, -9, -7], 2.6, 1.6, RUBBER)),
    ...mirrored(tube([23.4, -4], [-29, -12], 0.75, BLACK)),
    ...mirrored(tube([23.4, -4], [-31, -29], [1.1, 0.8], STEEL)),
    // Rockets on rails under its wings.
    ...[30, 34, 38].flatMap((x) => mirrored(tube([x, -5], [-11, 0], [0.4, 0.9], STEEL))),
    ...mirrored(
      wing(
        [
          { x: 0.8, z: [34, 45.6], y: 3.4, thick: 1.2 },
          { x: 20, z: [37, 44.6], y: 3.4, thick: 0.9 },
          { x: 24, z: [39.6, 43], y: 3.4, thick: 0.6 },
        ],
        EARTH.top,
        EARTH.belly,
      ),
    ),
    fin(
      [
        { y: 3, z: [31, 47.6] },
        { y: 9, z: [36, 49] },
        { y: 15, z: [40, 47.6] },
      ],
      EARTH.top,
    ),
    ...onWing(IL_2_WING, [41, 0.4], (at) => redTopStar(at, 5)).flatMap(mirrored),
    ...redSideStar([3.7, 0.4, 25.6], 2.6).flatMap(mirrored),
    ...redSideStar([0.55, 9, 43], 2.8).flatMap(mirrored),
    ...panesOf(IL_2_LIGHTS),
  ],
  canopy: canopyOf(
    [
      { z: -13, half: 2, y: [5, 5.5] },
      { z: -8.6, half: 2.8, y: [5, 9.8], cut: 0.7 },
      { z: 4, half: 2.8, y: [4.8, 9.6], cut: 0.7 },
      { z: 9, half: 2.4, y: [4.8, 7.4], cut: 0.7 },
    ],
    [-8.4, -3, 1, 3.8],
  ),
  propellers: [{ at: [0, 0, -41], reach: 17 }],
  muzzles: [
    [-23.4, -4, -32],
    [23.4, -4, -32],
  ],
  lights: IL_2_LIGHTS,
};
