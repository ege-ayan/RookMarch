import type { ModelBox } from "../solid/box-model.ts";
import { mirrored } from "../solid/mirrored.ts";
import {
  airframe,
  BLACK,
  blades,
  FRAME,
  GLASS,
  GREEN,
  NOSE,
  OLIVE,
  onNose,
  type Paint,
  type PlaneModel,
  RUBBER,
  redSideStar,
  redWingStar,
  STEEL,
  sideCross,
  spinner,
  WHEELS,
  WHITE,
  wingCross,
  wingStar,
} from "./plane-parts.ts";

/** From the middle of the Lightning to each of its engines, in voxels. */
const BOOM = 17;

/** One of the two long tubes that carry an engine in front and the tail behind. */
const RIGHT_BOOM: readonly ModelBox[] = [
  { from: [BOOM - 3, -3.4, -NOSE], to: [BOOM + 3, 3.4, -16], color: OLIVE.top },
  { from: [BOOM - 2.6, -5, -40], to: [BOOM + 2.6, -3.4, -18], color: OLIVE.belly },
  { from: [BOOM - 2.6, -3, -16], to: [BOOM + 2.6, 2.6, 18], color: OLIVE.top },
  { from: [BOOM - 3.8, -2.4, 4], to: [BOOM + 3.8, 1.6, 14], color: OLIVE.dark },
  { from: [BOOM - 1.8, -2, 18], to: [BOOM + 1.8, 2, 46], color: OLIVE.top },
  { from: [BOOM - 0.6, 2, 37], to: [BOOM + 0.6, 11, 46], color: OLIVE.top },
  { from: [BOOM - 0.6, -6, 39], to: [BOOM + 0.6, -2, 46], color: OLIVE.top },
  { from: [BOOM - 0.5, -4, 46], to: [BOOM + 0.5, 10, 49], color: OLIVE.dark },
  { from: [BOOM + 2.9, 0, -30], to: [BOOM + 3.4, 1.4, -20], color: BLACK },
];

/** The P-38: two engines, two tails, and the pilot between them behind a nose full of guns. */
export const LIGHTNING: PlaneModel = {
  propellers: [
    { at: [-BOOM, 0, -NOSE], reach: 14 },
    { at: [BOOM, 0, -NOSE], reach: 14 },
  ],
  airframe: [
    ...RIGHT_BOOM.flatMap(mirrored),
    ...spinner(OLIVE.nose, BOOM),
    ...spinner(OLIVE.nose, -BOOM),
    { from: [-2.4, -2.4, -37], to: [2.4, 2.2, -32], color: OLIVE.top },
    { from: [-3.4, -4, -32], to: [3.4, 3.4, -14], color: OLIVE.top },
    { from: [-4, -4.6, -14], to: [4, 3.6, 8], color: OLIVE.top },
    { from: [-3, -3.6, 8], to: [3, 3, 17], color: OLIVE.top },
    { from: [-3.2, -5, -28], to: [3.2, -4, 6], color: OLIVE.belly },
    ...mirrored({ from: [0.8, -0.6, -42], to: [1.6, 0.2, -37], color: BLACK }),
    { from: [-0.6, -2, -43], to: [0.6, -0.8, -37], color: BLACK },
    { from: [-2.8, 3.4, -12], to: [2.8, 7, 5], color: GLASS },
    { from: [-3, 3.4, -8], to: [3, 7.2, -7.4], color: FRAME },
    { from: [-3, 3.4, 0], to: [3, 7.2, 0.6], color: FRAME },
    ...mirrored({ from: [4, -2.6, -11], to: [BOOM - 2.6, -0.6, 8], color: OLIVE.top }),
    ...mirrored({ from: [BOOM + 2.6, -2.4, -10], to: [36, -0.8, 7], color: OLIVE.top }),
    ...mirrored({ from: [36, -2, -8.6], to: [51, -0.8, 5], color: OLIVE.top }),
    ...mirrored({ from: [BOOM + 3, -2.8, -9], to: [48, -2.4, 5], color: OLIVE.belly }),
    ...mirrored({ from: [22, -2, 7], to: [46, -1.2, 9], color: OLIVE.dark }),
    { from: [-BOOM, 0.2, 38], to: [BOOM, 1.4, 45], color: OLIVE.top },
    { from: [-BOOM + 2, 0.3, 45], to: [BOOM - 2, 1.3, 47.6], color: OLIVE.dark },
    ...wingStar(40, -0.8, -1),
    ...wingStar(-40, -0.8, -1),
  ],
  blades: blades(4, 14),
  wheels: [
    ...mirrored({ from: [BOOM - 0.5, -10, 2], to: [BOOM + 0.5, -3, 3], color: STEEL }),
    ...mirrored({ from: [BOOM - 1, -13, -1], to: [BOOM + 1, -7, 6], color: RUBBER }),
    { from: [-0.5, -10, -24], to: [0.5, -4, -23], color: STEEL },
    { from: [-0.9, -13, -27], to: [0.9, -8, -21], color: RUBBER },
  ],
};

const DARK_GREY: Paint = { top: "#566066", dark: "#3f484c", belly: "#9aa7ab", nose: "#d8b23c" };

/** The Fw 190: a thick round engine and short, straight wings. */
export const FOCKE_WULF: PlaneModel = {
  propellers: onNose(16),
  airframe: [
    ...airframe(DARK_GREY, 4.2),
    ...spinner(BLACK),
    // The cowling of its radial engine.
    { from: [-5.6, -4.4, -42], to: [5.6, 4.4, -24], color: DARK_GREY.top },
    { from: [-4.4, -5.6, -42], to: [4.4, 5.6, -24], color: DARK_GREY.top },
    { from: [-5.7, -5.7, -30], to: [5.7, -2, -25], color: DARK_GREY.nose },
    { from: [-4.6, -4.6, -42.6], to: [4.6, 4.6, -42], color: BLACK },
    { from: [-2.6, 5, -8], to: [2.6, 7.8, 5], color: GLASS },
    { from: [-2.8, 5, -4.4], to: [2.8, 8, -3.8], color: FRAME },
    { from: [-2.2, 5, 5], to: [2.2, 7, 11], color: DARK_GREY.top },
    { from: [-1.8, 4.4, 11], to: [1.8, 5.8, 20], color: DARK_GREY.top },
    ...mirrored({ from: [6.4, -3, -16], to: [7.2, -2.2, -11], color: BLACK }),
    { from: [-3.9, -4.5, 26], to: [3.9, 4.5, 28.6], color: "#a8452f" },
    ...wingCross(35, -1.6, -1),
    ...wingCross(-35, -1.6, -1),
    ...sideCross(3.8, 0.4, 19).flatMap(mirrored),
  ],
  blades: blades(4, 16),
  wheels: WHEELS,
};

const COLD_GREEN: Paint = { ...GREEN, top: "#5d7068", dark: "#46565a", nose: "#b5342b" };

/** The La-5: a radial engine with a red mouth on an airframe of wood. */
export const LA_5: PlaneModel = {
  propellers: onNose(16),
  airframe: [
    ...airframe(COLD_GREEN, 4.4),
    ...spinner(COLD_GREEN.nose),
    { from: [-5.6, -4.4, -42], to: [5.6, 4.4, -22], color: COLD_GREEN.top },
    { from: [-4.4, -5.6, -42], to: [4.4, 5.6, -22], color: COLD_GREEN.top },
    { from: [-5.7, -4.5, -42.2], to: [5.7, 4.5, -38], color: COLD_GREEN.nose },
    { from: [-4.5, -5.7, -42.2], to: [4.5, 5.7, -38], color: COLD_GREEN.nose },
    { from: [-4.6, -4.6, -42.6], to: [4.6, 4.6, -42.2], color: BLACK },
    // The intake over its engine.
    { from: [-1.4, 5.6, -37], to: [1.4, 7, -20], color: COLD_GREEN.dark },
    { from: [-2.6, 5, -5], to: [2.6, 8, 8], color: GLASS },
    { from: [-2.8, 5, -1.6], to: [2.8, 8.2, -1], color: FRAME },
    { from: [-2.8, 5, 4], to: [2.8, 8.2, 4.6], color: FRAME },
    { from: [-2.2, 4.4, 8], to: [2.2, 6.6, 22], color: COLD_GREEN.top },
    ...mirrored({ from: [6.4, -3, -16], to: [7.2, -2.2, -11], color: BLACK }),
    ...mirrored({ from: [12, -1.8, -10.6], to: [20, -1.7, 8.6], color: COLD_GREEN.dark }),
    { from: [-0.8, 9, 36], to: [0.8, 15.2, 44.2], color: WHITE },
    ...redWingStar(36, -1.6, -1),
    ...redWingStar(-36, -1.6, -1),
    ...redSideStar(3.8, 0.6, 20).flatMap(mirrored),
  ],
  blades: blades(4, 16),
  wheels: WHEELS,
};
