import { bandOn, onWing } from "../solid/bands.ts";
import { redSideStar, redTopStar, roundSideStar, roundTopStar, sideCross, topCross } from "../solid/insignia.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, ribs, tube, wing } from "../solid/shapes.ts";
import {
  atTip,
  BLACK,
  canopyOf,
  exhausts,
  FRAME,
  fin,
  inFrontEdge,
  invasionStripes,
  type PlaneLights,
  type PlaneModel,
  panesOf,
  STEEL,
  spinner,
  WHITE,
  YELLOW,
} from "./plane-parts.ts";

const SILVER = { top: "#b4b9b7", belly: "#979d9c", dark: "#8b9190", nose: "#33589c" } as const;

const MUSTANG_BODY = ribs(
  [
    { z: -44, half: 3, y: [-3.2, 3], cut: 1.7 },
    { z: -36, half: 3.9, y: [-5, 4], cut: 1.8 },
    { z: -14, half: 4.2, y: [-5.6, 4.6], cut: 1.6 },
    { z: 4, half: 4.2, y: [-5, 4.8], cut: 1.6 },
    { z: 22, half: 3.1, y: [-3.2, 4.2], cut: 1.4 },
    { z: 40, half: 1.5, y: [-1, 3.6], cut: 0.7 },
    { z: 48, half: 0.6, y: [0.4, 3.2] },
  ],
  SILVER.top,
  SILVER.belly,
);
const MUSTANG_WING = wing(
  [
    { x: 3, z: [-17, 11], y: -3.8, thick: 2.8 },
    { x: 13, z: [-11.6, 10.4], y: -3.2, thick: 2.3 },
    { x: 53, z: [-5, 6], y: -0.6, thick: 1.1 },
    { x: 55, z: [-3.6, 5.4], y: -0.5, thick: 0.7 },
  ],
  SILVER.top,
  SILVER.belly,
);

/** The P-51D has its landing light in the well of its left wheel, where the older ones had it in the wing. */
const MUSTANG_LIGHTS: PlaneLights = {
  landing: [-10, -4.9, -9],
  tip: atTip(MUSTANG_WING),
  tail: [0, 6, 49.9],
};

/** The P-51: bare metal, a bubble over the pilot, square wing tips, and a scoop under its belly. */
export const MUSTANG: PlaneModel = {
  airframe: [
    MUSTANG_BODY,
    bandOn(MUSTANG_BODY, [-44, -33], SILVER.nose),
    ...spinner(-44, 3, SILVER.nose),
    // Paint without a gleam in front of the pilot.
    box([-2.4, 4.2, -33], [2.4, 4.75, -9], "#4b4d33"),
    ribs(
      [
        { z: -3, half: 2.6, y: [-9, -5], cut: 0.8 },
        { z: 8, half: 2.8, y: [-9.2, -4.4], cut: 0.8 },
        { z: 25, half: 1.6, y: [-4.6, -2.6], cut: 0.4 },
      ],
      SILVER.top,
      SILVER.belly,
    ),
    box([-2.2, -8.6, -3.2], [2.2, -5.6, -2.9], BLACK),
    ...exhausts([-34, -22], 4.2, 1.8),
    ...mirrored(MUSTANG_WING),
    ...invasionStripes(MUSTANG_WING, 15, 2.2).flatMap(mirrored),
    ...invasionStripes(MUSTANG_BODY, 23, 2.2),
    ...mirrored(
      wing(
        [
          { x: 1, z: [36.6, 47], y: 2.6, thick: 1.2 },
          { x: 19, z: [40, 46.4], y: 2.6, thick: 0.8 },
        ],
        SILVER.top,
        SILVER.belly,
      ),
    ),
    fin(
      [
        { y: 3, z: [27, 49.6] },
        { y: 5.6, z: [36.6, 50] },
        { y: 15, z: [41.4, 48.6] },
      ],
      SILVER.top,
    ),
    fin(
      [
        { y: 1, z: [45.4, 50.2] },
        { y: 15.2, z: [45.6, 48.9] },
      ],
      SILVER.nose,
      1.1,
    ),
    ...[29, 31.4, 33.8].flatMap((x) => mirrored(tube([x, -2.1], [-10.4, -7.6], 0.45, BLACK))),
    ...onWing(MUSTANG_WING, [42, 0], (at) => roundTopStar(at, 4)).flatMap(mirrored),
    ...roundSideStar([3.5, 0.6, 17.6], 2.4).flatMap(mirrored),
    ...panesOf(MUSTANG_LIGHTS),
  ],
  canopy: canopyOf(
    [
      { z: -10, half: 1.8, y: [4.2, 4.7] },
      { z: -5, half: 2.4, y: [4.2, 8], cut: 0.9 },
      { z: 2, half: 2.6, y: [4.2, 9], cut: 1.2 },
      { z: 13, half: 1.4, y: [4.2, 5.4], cut: 0.5 },
    ],
    [-4.6],
  ),
  propellers: [{ at: [0, 0, -45], reach: 17 }],
  muzzles: [-33.8, -31.4, -29, 29, 31.4, 33.8].map((x) => [x, -2.1, -11]),
  lights: MUSTANG_LIGHTS,
};

const LIGHT_GREY = { top: "#76807d", belly: "#aab4b2", dark: "#4c5650" } as const;

const MESSERSCHMITT_BODY = ribs(
  [
    { z: -41, half: 2.7, y: [-3, 2.7], cut: 1.4 },
    { z: -35, half: 3.2, y: [-5, 3.4], cut: 1.2 },
    { z: -14, half: 3.4, y: [-5, 4], cut: 1 },
    { z: 4, half: 3.2, y: [-4.4, 4.2], cut: 1 },
    { z: 24, half: 2.1, y: [-2.4, 3.6], cut: 0.8 },
    { z: 44, half: 0.7, y: [0, 3] },
  ],
  LIGHT_GREY.top,
  LIGHT_GREY.belly,
);
const MESSERSCHMITT_WING = wing(
  [
    { x: 2.6, z: [-12.4, 8.6], y: -3.8, thick: 2.2 },
    { x: 40, z: [-7.6, 4.4], y: -0.2, thick: 1.2 },
    { x: 46, z: [-5.6, 3], y: 0.3, thick: 0.9 },
    { x: 49, z: [-2.4, 0.8], y: 0.5, thick: 0.6 },
  ],
  LIGHT_GREY.top,
  LIGHT_GREY.belly,
);

/** Between the radiator and the slat of its left wing. */
const MESSERSCHMITT_LIGHTS: PlaneLights = {
  landing: inFrontEdge(MESSERSCHMITT_WING, 22),
  tip: atTip(MESSERSCHMITT_WING),
  tail: [0, 5, 46.5],
};

/** The Bf 109: small and narrow, with a yellow chin, a caged canopy and round wing tips. */
export const MESSERSCHMITT: PlaneModel = {
  airframe: [
    MESSERSCHMITT_BODY,
    ...spinner(-41, 2.7, BLACK, WHITE),
    // The cannon looks out of the middle of the spinner.
    tube([0, 0], [-48.4, -46.8], 0.5, BLACK),
    ribs(
      [
        { z: -40.6, half: 2.8, y: [-3.4, -1.2], cut: 0.8 },
        { z: -34, half: 3.3, y: [-6, -1.6], cut: 0.8 },
        { z: -22, half: 3.3, y: [-6, -2], cut: 0.8 },
        { z: -18, half: 3.2, y: [-5, -2.4], cut: 0.8 },
      ],
      YELLOW,
    ),
    ...exhausts([-34, -21], 3.6, 0.6),
    // The bulges over its machine guns, and the intake on the left.
    ...mirrored(tube([1.6, 3.2], [-26, -16], [0.6, 1.4], LIGHT_GREY.top)),
    tube([-4.4, 0.6], [-20, -14], 1.1, LIGHT_GREY.dark),
    ribs(
      [
        { z: 2.4, half: 2.1, y: [3.4, 7.2], cut: 0.4 },
        { z: 15, half: 1.5, y: [3, 4.4], cut: 0.4 },
      ],
      LIGHT_GREY.dark,
    ),
    ...mirrored(MESSERSCHMITT_WING),
    // Splinters of dark green on its wings.
    bandOn(MESSERSCHMITT_WING, [10, 17], LIGHT_GREY.dark),
    ...mirrored(bandOn(MESSERSCHMITT_WING, [38, 44], LIGHT_GREY.dark)),
    ...mirrored(bandOn(MESSERSCHMITT_WING, [21, 25], LIGHT_GREY.dark)),
    // A radiator under each wing.
    ...mirrored(box([8, -6, -2], [16, -4, 6], LIGHT_GREY.belly)),
    ...mirrored(
      wing(
        [
          { x: 0.8, z: [34, 42], y: 5, thick: 1 },
          { x: 15, z: [36.6, 41.4], y: 5, thick: 0.7 },
        ],
        LIGHT_GREY.top,
        LIGHT_GREY.belly,
      ),
    ),
    fin(
      [
        { y: 2.6, z: [32, 45] },
        { y: 9, z: [37, 46] },
        { y: 12, z: [40, 45] },
      ],
      LIGHT_GREY.top,
    ),
    fin(
      [
        { y: 0.6, z: [41.6, 46.4] },
        { y: 9, z: [42, 46.6] },
        { y: 12.2, z: [42, 45.2] },
      ],
      YELLOW,
      1.1,
    ),
    ...onWing(MESSERSCHMITT_WING, [32, -1], (at) => topCross(at, 4)).flatMap(mirrored),
    ...sideCross([2.85, 0.6, 14], 2.6, 0).flatMap(mirrored),
    bandOn(MESSERSCHMITT_BODY, [25, 28], YELLOW),
    ...panesOf(MESSERSCHMITT_LIGHTS),
  ],
  canopy: [
    ...canopyOf(
      [
        { z: -11, half: 1.7, y: [3.8, 4.1] },
        { z: -7.6, half: 2.1, y: [3.8, 7.4] },
        { z: 2.4, half: 2.1, y: [3.8, 7.4] },
      ],
      [-7.4, -3.4, 2.2],
    ),
    box([-2.2, 7.3, -7.6], [2.2, 7.7, 2.4], FRAME),
  ],
  propellers: [{ at: [0, 0, -42], reach: 15 }],
  muzzles: [
    [0, 0, -49],
    [-1.6, 4, -28],
    [0, 0, -49],
    [1.6, 4, -28],
  ],
  lights: MESSERSCHMITT_LIGHTS,
};

const MEADOW = { top: "#6a8a58", belly: "#93b8c8", dark: "#3f5638", nose: "#b5342b" } as const;

const YAK_BODY = ribs(
  [
    { z: -40, half: 2.8, y: [-3, 2.8], cut: 1.6 },
    { z: -34, half: 3.5, y: [-4.6, 3.6], cut: 1.7 },
    { z: -12, half: 3.8, y: [-5, 4.2], cut: 1.7 },
    { z: 6, half: 3.6, y: [-4.6, 4.4], cut: 1.7 },
    { z: 24, half: 2.4, y: [-2.6, 3.8], cut: 1.2 },
    { z: 42, half: 0.8, y: [0, 3.2], cut: 0.3 },
  ],
  MEADOW.top,
  MEADOW.belly,
);
const YAK_WING = wing(
  [
    { x: 3, z: [-15, 10.4], y: -4, thick: 2.4 },
    { x: 36, z: [-7.6, 6], y: -1.6, thick: 1.4 },
    { x: 45, z: [-4.4, 4.4], y: -1, thick: 1 },
    { x: 49, z: [-1, 2.4], y: -0.7, thick: 0.6 },
  ],
  MEADOW.top,
  MEADOW.belly,
);

const YAK_9_LIGHTS: PlaneLights = {
  landing: inFrontEdge(YAK_WING, 28),
  tip: atTip(YAK_WING),
  tail: [0, 7, 45.6],
};

/** The Yak-9: slender and smooth, green over light blue, with a red nose and its radiator under the pilot. */
export const YAK_9: PlaneModel = {
  airframe: [
    YAK_BODY,
    bandOn(YAK_BODY, [-40, -35], MEADOW.nose),
    ...spinner(-40, 2.8, MEADOW.nose),
    bandOn(YAK_BODY, [-24, -15], MEADOW.dark),
    bandOn(YAK_BODY, [16, 22], MEADOW.dark),
    ribs(
      [
        { z: -5, half: 2.2, y: [-7.6, -4.6], cut: 0.8 },
        { z: 5, half: 2.4, y: [-7.6, -4], cut: 0.8 },
        { z: 15, half: 1.6, y: [-4.8, -3], cut: 0.4 },
      ],
      MEADOW.belly,
    ),
    box([-1.8, -7.2, -5.2], [1.8, -5.2, -4.9], BLACK),
    ...exhausts([-33, -22], 3.9, 1.4),
    ...mirrored(YAK_WING),
    ...mirrored(bandOn(YAK_WING, [9, 18], MEADOW.dark)),
    ...mirrored(bandOn(YAK_WING, [40, 45], MEADOW.dark)),
    ...mirrored(
      wing(
        [
          { x: 0.8, z: [34, 43], y: 3, thick: 1 },
          { x: 14, z: [36.4, 42.4], y: 3, thick: 0.8 },
          { x: 17, z: [38.4, 41.6], y: 3, thick: 0.6 },
        ],
        MEADOW.top,
        MEADOW.belly,
      ),
    ),
    fin(
      [
        { y: 3, z: [30, 44.6] },
        { y: 9, z: [35, 46] },
        { y: 13, z: [38.6, 45] },
      ],
      MEADOW.top,
    ),
    fin(
      [
        { y: 9, z: [34.9, 46.1] },
        { y: 13.2, z: [38.4, 45.2] },
      ],
      WHITE,
      1,
    ),
    ...onWing(YAK_WING, [29, -0.6], (at) => redTopStar(at, 4)).flatMap(mirrored),
    ...redSideStar([3.3, 0.6, 12], 2.2).flatMap(mirrored),
    ...redSideStar([0.55, 6.6, 40.6], 2).flatMap(mirrored),
    tube([0, 0], [-47.4, -46], 0.5, STEEL),
    ...panesOf(YAK_9_LIGHTS),
  ],
  // Panes all the way back, where the 109 has none.
  canopy: canopyOf(
    [
      { z: -10, half: 1.8, y: [3.9, 4.3] },
      { z: -5, half: 2.3, y: [3.9, 7.8], cut: 0.9 },
      { z: 4, half: 2.3, y: [3.9, 7.8], cut: 0.9 },
      { z: 17, half: 1.4, y: [3.6, 4.6], cut: 0.4 },
    ],
    [-4.8, 3.8, 8],
  ),
  propellers: [{ at: [0, 0, -41], reach: 15 }],
  muzzles: [
    [0, 0, -48],
    [-1.4, 4, -27],
  ],
  lights: YAK_9_LIGHTS,
};
