import type { ModelBox } from "../solid/box-model.ts";
import { mirrored } from "../solid/mirrored.ts";
import {
  airframe,
  BLACK,
  blades,
  FRAME,
  GLASS,
  GREEN,
  GREY,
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
  wingCross,
  wingStar,
} from "./plane-parts.ts";

const NAVY: Paint = { top: "#45586a", dark: "#33424f", belly: "#aeb8bb", nose: "#45586a" };
const FOREST: Paint = { top: "#55603f", dark: "#3f4830", belly: "#93a5a8", nose: "#d8b23c" };

/** The panes of a long canopy over two seats, with a frame every so often. */
function greenhouse(from: number, to: number, height: number): ModelBox[] {
  const frames = Array.from({ length: Math.floor((to - from) / 5) + 1 }, (_, index): ModelBox => {
    const z = from + index * 5;
    return { from: [-3, 4.6, z], to: [3, 5.2 + height, z + 0.6], color: FRAME };
  });
  return [{ from: [-2.8, 4.6, from], to: [2.8, 5 + height, to], color: GLASS }, ...frames];
}

/** The SBD: blue as the sea, with brakes full of holes behind its wings. */
export const DAUNTLESS: PlaneModel = {
  propellers: onNose(16),
  airframe: [
    ...airframe(NAVY, 4.6),
    ...spinner(BLACK),
    { from: [-5.6, -4.2, -42], to: [5.6, 4.2, -26], color: NAVY.top },
    { from: [-4.2, -5.6, -42], to: [4.2, 5.4, -26], color: NAVY.top },
    { from: [-4.6, -4.6, -42.6], to: [4.6, 4.6, -42], color: BLACK },
    ...greenhouse(-11, 14, 3),
    { from: [-2.2, 4.4, 14], to: [2.2, 6, 26], color: NAVY.top },
    ...mirrored({ from: [8, -3.4, 9], to: [28, -2, 13], color: "#7c3a2c" }),
    ...mirrored({ from: [30, -3, 6.6], to: [46, -1.8, 9.4], color: NAVY.dark }),
    ...[0, 1, 2, 3, 4, 5].flatMap((hole) =>
      mirrored({ from: [10 + hole * 3, -1.98, 10.4], to: [11.4 + hole * 3, -1.9, 11.8], color: BLACK }),
    ),
    ...wingStar(36, -1.6, -1),
    ...wingStar(-36, -1.6, -1),
  ],
  blades: blades(4, 16),
  wheels: WHEELS,
};

/** Each wing first falls and then rises, in steps from the fuselage out. */
const GULL_WING: readonly ModelBox[] = [
  { from: [4, -4.6, -11], to: [9, -2.2, 9], color: FOREST.top },
  { from: [9, -5.8, -11], to: [14, -3.4, 9], color: FOREST.top },
  { from: [14, -6.8, -11], to: [21, -4.6, 9], color: FOREST.top },
  { from: [21, -6, -10], to: [30, -4, 8], color: FOREST.top },
  { from: [30, -5, -9], to: [41, -3.2, 7], color: FOREST.top },
  { from: [41, -4.2, -7.6], to: [54, -2.6, 5.6], color: FOREST.top },
  { from: [14, -6.4, 9], to: [30, -5.2, 12], color: FOREST.dark },
  { from: [30, -4.8, 7], to: [52, -3.6, 9.6], color: FOREST.dark },
  { from: [25, -5.4, -13], to: [25.8, -4.6, -10], color: BLACK },
  // The wheels never go in. Each has a boot of tin.
  { from: [15, -9, -9], to: [19.6, -6.6, 2], color: FOREST.dark },
  { from: [15, -12, -10.6], to: [19.6, -8, 3], color: FOREST.top },
  { from: [16.3, -13, -7], to: [18.3, -11, -1], color: RUBBER },
];

/** The Ju 87: bent wings, wheels in boots, and a howl before it strikes. */
export const STUKA: PlaneModel = {
  propellers: onNose(16),
  airframe: [
    { from: [-3.4, -3.4, -44], to: [3.4, 3.4, -40], color: FOREST.nose },
    ...spinner(FOREST.nose),
    { from: [-4.2, -4.4, -40], to: [4.2, 4.4, -14], color: FOREST.top },
    { from: [-3.6, -8, -40], to: [3.6, -4.4, -24], color: FOREST.top },
    { from: [-3, -7.6, -40.4], to: [3, -4.8, -40], color: BLACK },
    { from: [-4.4, -5, -14], to: [4.4, 4.6, 14], color: FOREST.top },
    { from: [-4, -5.4, -24], to: [4, -4.6, 14], color: FOREST.belly },
    { from: [-3.6, -4, 14], to: [3.6, 4.2, 28], color: FOREST.top },
    { from: [-2.6, -2.6, 28], to: [2.6, 3.4, 47], color: FOREST.top },
    ...mirrored({ from: [3.8, 0.6, -35], to: [4.8, 2, -20], color: BLACK }),
    ...greenhouse(-11, 15, 3.6),
    ...GULL_WING.flatMap(mirrored),
    ...mirrored({ from: [2, 1.4, 36], to: [19, 2.8, 45], color: FOREST.top }),
    ...mirrored({ from: [2, 1.5, 45], to: [18, 2.7, 48], color: FOREST.dark }),
    // Struts under the tail.
    ...mirrored({ from: [2, -1.6, 40], to: [10, -0.8, 41], color: STEEL }),
    { from: [-0.8, 3, 35], to: [0.8, 13, 45], color: FOREST.top },
    { from: [-0.7, 0, 45], to: [0.7, 14, 50], color: FOREST.dark },
    { from: [-3.7, -4.1, 22], to: [3.7, 4.3, 25], color: GREY.nose },
    ...wingCross(36, -3.2, -1),
    ...wingCross(-36, -3.2, -1),
    ...sideCross(3.6, 0.2, 18).flatMap(mirrored),
  ],
  blades: blades(4, 16),
  wheels: [
    { from: [-0.5, -11, 40], to: [0.5, -2, 41], color: STEEL },
    { from: [-0.8, -13, 39], to: [0.8, -10, 42], color: RUBBER },
  ],
};

const BROWN = "#6d5a40";

/** The Il-2: a flying tank whose whole nose is armour, with a gunner who looks back. */
export const IL_2: PlaneModel = {
  propellers: onNose(16),
  airframe: [
    ...airframe(GREEN, 4.8),
    ...spinner(GREEN.nose),
    // Its engine lies in a tub of steel, with the intake on top.
    { from: [-4.6, -6, -39], to: [4.6, -4.2, -12], color: GREEN.belly },
    { from: [-3.6, 4.6, -38], to: [3.6, 6, -12], color: GREEN.top },
    { from: [-1.6, 6, -30], to: [1.6, 7.4, -16], color: GREEN.dark },
    { from: [-1.2, 6.2, -30.4], to: [1.2, 7.2, -30], color: BLACK },
    ...greenhouse(-11, 9, 3.6),
    // The gun of its second man.
    { from: [-0.3, 7.4, 9], to: [0.3, 8, 17], color: BLACK },
    { from: [-2.2, 4.4, 14], to: [2.2, 5.8, 26], color: GREEN.top },
    // Wheels that stay half outside, and cannons as long as a man.
    ...mirrored({ from: [13, -7, -14], to: [18, -3.4, 7], color: GREEN.top }),
    ...mirrored({ from: [13, -7.4, -13], to: [18, -7, 6], color: GREEN.belly }),
    ...mirrored({ from: [21, -3.2, -20], to: [21.8, -2.4, -11], color: BLACK }),
    ...mirrored({ from: [31, -4.6, -8], to: [32, -3.6, 1], color: STEEL }),
    ...mirrored({ from: [34, -4.6, -8], to: [35, -3.6, 1], color: STEEL }),
    // Brown patches over the green.
    ...mirrored({ from: [9, -1.8, -10.6], to: [16, -1.7, 8.6], color: BROWN }),
    ...mirrored({ from: [43, -1.6, -6], to: [50, -1.5, 4], color: BROWN }),
    { from: [-3.9, -1.6, 14], to: [3.9, 4.5, 17], color: BROWN },
    { from: [-2.7, -1, 34], to: [2.7, 3.7, 39], color: BROWN },
    ...redWingStar(36, -1.6, -1),
    ...redWingStar(-36, -1.6, -1),
    ...redSideStar(3.8, 0.6, 22).flatMap(mirrored),
  ],
  blades: blades(4, 16),
  wheels: WHEELS,
};
