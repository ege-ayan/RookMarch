import { bandOn, onWing } from "../solid/bands.ts";
import { redSideStar, redTopStar, roundTopStar, sideCross, topCross } from "../solid/insignia.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, ribs, tube, wing } from "../solid/shapes.ts";
import {
  atTip,
  BLACK,
  canopyOf,
  cowling,
  exhausts,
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

const DRAB = { top: "#6b6a44", belly: "#a1a498", dark: "#4f5031", nose: "#c9443a" } as const;

/** From the middle of the Lightning to each of its engines, in voxels. */
const BOOM = 19;

const RIGHT_BOOM = ribs(
  [
    { z: -40, x: BOOM, half: 2.8, y: [-3, 2.8], cut: 1.6 },
    { z: -33, x: BOOM, half: 3.4, y: [-5.2, 3.2], cut: 1.6 },
    { z: -12, x: BOOM, half: 3.4, y: [-4.4, 3.2], cut: 1.4 },
    { z: 10, x: BOOM, half: 2.8, y: [-2.6, 2.8], cut: 1.2 },
    { z: 44, x: BOOM, half: 1.3, y: [-1, 2.2], cut: 0.5 },
  ],
  DRAB.top,
  DRAB.belly,
);
const LIGHTNING_WING = wing(
  [
    { x: 3, z: [-13, 11], y: -2, thick: 2.8 },
    { x: BOOM, z: [-11.4, 9.4], y: -1.2, thick: 2.3 },
    { x: 54, z: [-4, 4.4], y: 1.4, thick: 1 },
    { x: 61, z: [-1, 2.4], y: 1.9, thick: 0.6 },
  ],
  DRAB.top,
  DRAB.belly,
);

/** The P-38L has its landing light in the wing, where the older ones had it under it. */
const LIGHTNING_LIGHTS: PlaneLights = {
  landing: inFrontEdge(LIGHTNING_WING, 36),
  tip: atTip(LIGHTNING_WING),
  tail: [0, 1.4, 46.1],
};

/** The P-38: two engines, two tails, and the pilot between them behind a nose full of guns. */
export const LIGHTNING: PlaneModel = {
  airframe: [
    ...mirrored(RIGHT_BOOM),
    ...spinner(-40, 2.8, DRAB.nose, DRAB.nose, BOOM),
    ...spinner(-40, 2.8, DRAB.nose, DRAB.nose, -BOOM),
    // A radiator on both sides of each boom, and the round top of its compressor.
    ...[BOOM - 3.4, BOOM + 3.4].flatMap((x) => mirrored(tube([x, 0], [8, 18], [1.8, 1.2], DRAB.dark))),
    ...mirrored(box([BOOM - 1.6, 2.6, -8], [BOOM + 1.6, 4, -3], STEEL)),
    ...invasionStripes(RIGHT_BOOM, 24, 2).flatMap(mirrored),
    ribs(
      [
        { z: -38, half: 1, y: [-1.8, 0.4], cut: 0.5 },
        { z: -30, half: 3, y: [-4, 2], cut: 1.5 },
        { z: -13, half: 3.6, y: [-4.8, 3.2], cut: 1.6 },
        { z: 6, half: 3.4, y: [-4.4, 3.2], cut: 1.6 },
        { z: 19, half: 0.8, y: [-1.4, 0.6], cut: 0.3 },
      ],
      DRAB.top,
      DRAB.belly,
    ),
    ...[
      [-1, 0.2],
      [1, 0.2],
      [-1.6, -1.2],
      [1.6, -1.2],
    ].map(([x = 0, y = 0]) => tube([x, y], [-41, -33], 0.4, BLACK)),
    tube([0, -1.8], [-42.6, -33], 0.55, BLACK),
    ...mirrored(LIGHTNING_WING),
    ...onWing(LIGHTNING_WING, [41, 0], (at) => roundTopStar(at, 4)).flatMap(mirrored),
    // One tailplane joins both booms, with an oval fin at each end.
    wing(
      [
        { x: -BOOM - 5, z: [40, 44], y: 1.4, thick: 0.6 },
        { x: -BOOM, z: [38, 46], y: 1.4, thick: 1.1 },
        { x: BOOM, z: [38, 46], y: 1.4, thick: 1.1 },
        { x: BOOM + 5, z: [40, 44], y: 1.4, thick: 0.6 },
      ],
      DRAB.top,
      DRAB.belly,
    ),
    ...mirrored(
      fin(
        [
          { y: -7, x: BOOM, z: [42.4, 46.4] },
          { y: -4, x: BOOM, z: [39.4, 48.6] },
          { y: 6, x: BOOM, z: [38, 49.6] },
          { y: 10.6, x: BOOM, z: [42, 47.4] },
        ],
        DRAB.top,
      ),
    ),
    ...mirrored(
      fin(
        [
          { y: 6, x: BOOM, z: [37.9, 49.7] },
          { y: 10.8, x: BOOM, z: [41.8, 47.6] },
        ],
        DRAB.nose,
        1.1,
      ),
    ),
    ...panesOf(LIGHTNING_LIGHTS),
  ],
  canopy: canopyOf(
    [
      { z: -15, half: 1.8, y: [2.6, 3.2] },
      { z: -10, half: 2.5, y: [2.6, 7], cut: 1 },
      { z: 0, half: 2.5, y: [2.6, 7], cut: 1 },
      { z: 7, half: 1.6, y: [2.4, 3.6], cut: 0.4 },
    ],
    [-9.6, -1],
  ),
  propellers: [
    { at: [-BOOM, 0, -41], reach: 15 },
    { at: [BOOM, 0, -41], reach: 15 },
  ],
  muzzles: [
    [0, -1.8, -43],
    [-1, 0.2, -42],
    [1, 0.2, -42],
  ],
  lights: LIGHTNING_LIGHTS,
};

const SLATE = { top: "#566066", belly: "#9caaae", dark: "#3b4347" } as const;

const FOCKE_WULF_BODY = ribs(
  [
    { z: -26, half: 5.2, y: [-5.2, 5.2], cut: 2.4 },
    { z: -12, half: 4.6, y: [-5, 5.2], cut: 1.8 },
    { z: 6, half: 3.8, y: [-4, 5], cut: 1.6 },
    { z: 22, half: 2.4, y: [-2, 4.4], cut: 1 },
    { z: 42, half: 0.8, y: [0.6, 4], cut: 0.3 },
  ],
  SLATE.top,
  SLATE.belly,
);
const FOCKE_WULF_WING = wing(
  [
    { x: 3.6, z: [-15, 9.4], y: -3.8, thick: 2.8 },
    { x: 12, z: [-11.6, 9], y: -3.2, thick: 2.4 },
    { x: 48, z: [-6.6, 5.4], y: -0.6, thick: 1.2 },
    { x: 51.4, z: [-4.6, 4.4], y: -0.4, thick: 0.7 },
  ],
  SLATE.top,
  SLATE.belly,
);

/** Outside of its cannons. */
const FOCKE_WULF_LIGHTS: PlaneLights = {
  landing: inFrontEdge(FOCKE_WULF_WING, 32),
  tip: atTip(FOCKE_WULF_WING),
  tail: [0, 6, 46.1],
};

/** The Fw 190: a thick round nose that tapers to a thin tail, square wings, and four cannons in them. */
export const FOCKE_WULF: PlaneModel = {
  airframe: [
    ...cowling([-42, -26], 5.6, SLATE.top),
    tube([0, 0], [-39.6, -37.4], 5.7, YELLOW),
    ...spinner(-42, 3.4, BLACK, WHITE),
    FOCKE_WULF_BODY,
    // Soot of its exhausts along both sides.
    ...mirrored(
      ribs(
        [
          { z: -26.6, x: 4.7, half: 0.7, y: [-2.6, 2.6] },
          { z: -10, x: 4.1, half: 0.6, y: [-1.4, 1.4] },
        ],
        BLACK,
      ),
    ),
    ...mirrored(FOCKE_WULF_WING),
    ...mirrored(bandOn(FOCKE_WULF_WING, [15, 22], SLATE.dark)),
    ...mirrored(bandOn(FOCKE_WULF_WING, [41, 46], SLATE.dark)),
    ...[9, 25].flatMap((x) => mirrored(tube([x, -3 + (x - 9) * 0.07], [-19.6, -9], 0.6, BLACK))),
    bandOn(FOCKE_WULF_BODY, [22, 26], "#b0432f"),
    ...mirrored(
      wing(
        [
          { x: 0.8, z: [34, 43], y: 3, thick: 1 },
          { x: 18, z: [36, 42.4], y: 3, thick: 0.8 },
        ],
        SLATE.top,
        SLATE.belly,
      ),
    ),
    fin(
      [
        { y: 3.4, z: [28, 45] },
        { y: 6, z: [34, 46] },
        { y: 14.4, z: [39.4, 45.6] },
      ],
      SLATE.top,
    ),
    ...onWing(FOCKE_WULF_WING, [32, -0.6], (at) => topCross(at, 4)).flatMap(mirrored),
    ...sideCross([3.35, 0.8, 15], 2.8, 0).flatMap(mirrored),
    ...panesOf(FOCKE_WULF_LIGHTS),
  ],
  canopy: canopyOf(
    [
      { z: -13, half: 1.9, y: [4.8, 5.3] },
      { z: -8.6, half: 2.3, y: [4.8, 8.2], cut: 0.7 },
      { z: -1, half: 2.2, y: [4.8, 8.2], cut: 0.9 },
      { z: 10, half: 1.2, y: [4.4, 5.2], cut: 0.4 },
    ],
    [-8.4],
  ),
  propellers: [{ at: [0, 0, -43], reach: 16 }],
  muzzles: [-25, -9, 9, 25].map((x) => [x, -2.6, -20]),
  lights: FOCKE_WULF_LIGHTS,
};

const FOREST = { top: "#4d6446", belly: "#8fb0c0", dark: "#2f3f2d", nose: "#c0352b" } as const;

const LA_5_BODY = ribs(
  [
    { z: -25, half: 5, y: [-5.2, 5], cut: 2.4 },
    { z: -12, half: 4.3, y: [-5, 4.8], cut: 1.8 },
    { z: 6, half: 3.8, y: [-4.4, 4.8], cut: 1.7 },
    { z: 24, half: 2.5, y: [-2.4, 4.2], cut: 1.2 },
    { z: 42, half: 0.8, y: [0, 3.4], cut: 0.3 },
  ],
  FOREST.top,
  FOREST.belly,
);
const LA_5_WING = wing(
  [
    { x: 3.6, z: [-15, 10], y: -4, thick: 2.6 },
    { x: 14, z: [-11.6, 9.4], y: -3.2, thick: 2.2 },
    { x: 42, z: [-6, 5.4], y: -1, thick: 1.2 },
    { x: 49, z: [-1.4, 2.6], y: -0.5, thick: 0.6 },
  ],
  FOREST.top,
  FOREST.belly,
);

const LA_5_LIGHTS: PlaneLights = {
  landing: inFrontEdge(LA_5_WING, 28),
  tip: atTip(LA_5_WING),
  tail: [0, 7, 46.1],
};

/** The La-5: a red mouth around a round engine, a pipe along its back, and a white tail. */
export const LA_5: PlaneModel = {
  airframe: [
    ...cowling([-42, -25], 5.4, FOREST.top),
    tube([0, 0], [-42.1, -39.4], [4.7, 5.5], FOREST.nose),
    tube([0, 0], [-39.4, -34], 5.5, FOREST.nose),
    tube([0, 0], [-42.3, -41.8], 3.8, BLACK),
    ...spinner(-42, 2.8, FOREST.nose, WHITE),
    // The intake along the top of its engine.
    ribs(
      [
        { z: -39, half: 1.3, y: [5, 7], cut: 0.4 },
        { z: -20, half: 1.3, y: [4.4, 6.4], cut: 0.4 },
      ],
      FOREST.dark,
    ),
    box([-1, 5.4, -39.2], [1, 6.6, -38.9], BLACK),
    LA_5_BODY,
    ...exhausts([-25, -18], 5, -1.6),
    // Its back is as high as its canopy.
    ribs(
      [
        { z: 6, half: 2.3, y: [4, 8.1], cut: 1 },
        { z: 30, half: 1.4, y: [3.4, 4.8], cut: 0.5 },
      ],
      FOREST.top,
    ),
    ...mirrored(LA_5_WING),
    ...mirrored(bandOn(LA_5_WING, [8, 14], FOREST.dark)),
    ...mirrored(bandOn(LA_5_WING, [22, 26], FOREST.dark)),
    ...mirrored(
      wing(
        [
          { x: 0.8, z: [34, 43], y: 3, thick: 1 },
          { x: 14, z: [36, 42.4], y: 3, thick: 0.8 },
          { x: 17.4, z: [38, 41.4], y: 3, thick: 0.6 },
        ],
        FOREST.top,
        FOREST.belly,
      ),
    ),
    fin(
      [
        { y: 3, z: [29, 45] },
        { y: 9, z: [35, 46.6] },
        { y: 14.4, z: [39.4, 45.4] },
      ],
      WHITE,
    ),
    ...onWing(LA_5_WING, [34, -0.4], (at) => redTopStar(at, 4.2)).flatMap(mirrored),
    ...redSideStar([3.5, 0.6, 14], 2.4).flatMap(mirrored),
    ...redSideStar([0.55, 7.4, 41], 2.4).flatMap(mirrored),
    ...mirrored(tube([1.9, 4.8], [-36, -26], 0.5, BLACK)),
    ...panesOf(LA_5_LIGHTS),
  ],
  canopy: canopyOf(
    [
      { z: -7, half: 1.9, y: [4.3, 4.8] },
      { z: -3, half: 2.3, y: [4.3, 8.2], cut: 0.9 },
      { z: 6, half: 2.3, y: [4.3, 8.2], cut: 0.9 },
    ],
    [-2.8, 5.8],
  ),
  propellers: [{ at: [0, 0, -43], reach: 16 }],
  muzzles: [
    [-1.9, 4.8, -36],
    [1.9, 4.8, -36],
  ],
  lights: LA_5_LIGHTS,
};
