import type { ModelBox } from "../solid/box-model.ts";
import type { Model } from "../solid/fleet.ts";
import { mirrored } from "../solid/mirrored.ts";

export const PLANE_VOXEL_METRES = 0.1;

/** How far ahead of the middle the propeller turns, in voxels. */
export const NOSE = 44;

/**
 * The parts of an aircraft that are shown or move on their own. The wheels are out only on the ground, and
 * there alone the blades stand still.
 */
export type PlanePart = "airframe" | "blades" | "wheels";

/** Where the middle of a propeller is, in voxels, and how long its blades are. */
export type Propeller = { at: readonly [x: number, y: number, z: number]; reach: number };

export type PlaneModel = Model<PlanePart> & { propellers: readonly Propeller[] };

export type Paint = { top: string; dark: string; belly: string; nose: string };

export const BLACK = "#1f1f1e";
export const WHITE = "#e2dfd0";
export const GLASS = "#8fb0b5";
export const FRAME = "#3a3d36";
export const RUBBER = "#1f1f1f";
export const STEEL = "#7b7f80";

export const OLIVE: Paint = { top: "#666a42", dark: "#525634", belly: "#a3a69a", nose: "#b0402e" };
export const GREY: Paint = { top: "#717a78", dark: "#525c56", belly: "#a7b2b0", nose: "#d8b23c" };

/** Of the Red Air Force: green over the woods, and light blue from below. */
export const GREEN: Paint = { top: "#54684a", dark: "#3c4b36", belly: "#8fb0c0", nose: "#b5342b" };

/** One propeller on the nose. */
export function onNose(reach: number): readonly Propeller[] {
  return [{ at: [0, 0, -NOSE], reach }];
}

/** Fuselage, wings and tail, which the fighters of both sides have in common. */
export function airframe({ top, dark, belly, nose }: Paint, halfWidth: number): ModelBox[] {
  return [
    { from: [-3.4, -3.4, -NOSE], to: [3.4, 3.4, -40], color: nose },
    { from: [-halfWidth, -4.4, -40], to: [halfWidth, 1, -14], color: belly },
    { from: [-halfWidth + 0.4, 1, -40], to: [halfWidth - 0.4, 4.6, -14], color: top },
    { from: [-halfWidth - 0.4, -5.6, -14], to: [halfWidth + 0.4, 0.6, 12], color: belly },
    { from: [-halfWidth, 0.6, -14], to: [halfWidth, 5, 12], color: top },
    { from: [-3.8, -4, 12], to: [3.8, 4.4, 27], color: top },
    { from: [-3.4, -4.4, 12], to: [3.4, -2, 27], color: belly },
    { from: [-2.6, -2.4, 27], to: [2.6, 3.6, 46], color: top },
    ...[
      { from: [halfWidth, -3.6, -11], to: [28, -1.8, 9], color: top },
      { from: [halfWidth, -4, -10], to: [28, -3.6, 8], color: belly },
      { from: [28, -3.2, -8.6], to: [43, -1.6, 6.6], color: top },
      { from: [28, -3.6, -8], to: [43, -3.2, 6], color: belly },
      { from: [43, -2.8, -6], to: [50, -1.6, 4], color: top },
      // Flaps and ailerons.
      { from: [8, -3.3, 9], to: [26, -2.1, 11.6], color: dark },
      { from: [28, -2.9, 6.6], to: [44, -1.9, 8.8], color: dark },
      // The muzzles of its guns.
      { from: [20, -3, -13.4], to: [20.8, -2.2, -11], color: BLACK },
      { from: [23, -3, -13], to: [23.8, -2.2, -11], color: BLACK },
      { from: [2, 1.4, 35], to: [17, 2.6, 44], color: top },
      { from: [2, 1.5, 44], to: [16, 2.5, 47], color: dark },
      // Exhausts.
      { from: [halfWidth - 0.4, 1.2, -34], to: [halfWidth + 0.5, 2.4, -20], color: BLACK },
    ].flatMap((box): ModelBox[] => mirrored({ ...box, from: tripleOf(box.from), to: tripleOf(box.to) })),
    { from: [-0.8, 3, 33], to: [0.8, 9, 44], color: top },
    { from: [-0.7, 9, 36], to: [0.7, 15, 44], color: top },
    { from: [-0.7, 0, 44], to: [0.7, 14, 49], color: dark },
  ];
}

function tripleOf([x = 0, y = 0, z = 0]: readonly number[]): [number, number, number] {
  return [x, y, z];
}

/** Flat on top of the right wing, about eight voxels wide. */
export function wingStar(x: number, y: number, z: number): ModelBox[] {
  return [
    { from: [x - 4.4, y, z - 4.4], to: [x + 4.4, y + 0.1, z + 4.4], color: "#34405c" },
    { from: [x - 3.6, y + 0.1, z - 1], to: [x + 3.6, y + 0.2, z + 0.8], color: WHITE },
    { from: [x - 1, y + 0.1, z - 3.8], to: [x + 1, y + 0.2, z + 1.6], color: WHITE },
    { from: [x - 2.6, y + 0.1, z + 0.8], to: [x - 0.6, y + 0.2, z + 3.2], color: WHITE },
    { from: [x + 0.6, y + 0.1, z + 0.8], to: [x + 2.6, y + 0.2, z + 3.2], color: WHITE },
  ];
}

const RED = "#b5342b";

/** Red with a white edge, flat on top of a wing. */
export function redWingStar(x: number, y: number, z: number): ModelBox[] {
  const shape = (edge: number, over: number, color: string): ModelBox[] => [
    { from: [x - 4 - edge, y, z - 1.2 - edge], to: [x + 4 + edge, y + over, z + 0.8 + edge], color },
    { from: [x - 1.1 - edge, y, z - 4.2 - edge], to: [x + 1.1 + edge, y + over, z + 1.6], color },
    { from: [x - 3 - edge, y, z + 0.8], to: [x - 0.6 + edge, y + over, z + 3.6 + edge], color },
    { from: [x + 0.6 - edge, y, z + 0.8], to: [x + 3 + edge, y + over, z + 3.6 + edge], color },
  ];
  return [...shape(0.6, 0.1, WHITE), ...shape(0, 0.2, RED)];
}

/** The same standing on the right side of the fuselage at `x`. */
export function redSideStar(x: number, y: number, z: number): ModelBox[] {
  const shape = (edge: number, over: number, color: string): ModelBox[] => [
    { from: [x, y - 0.6 - edge, z - 3 - edge], to: [x + over, y + 0.9 + edge, z + 3 + edge], color },
    { from: [x, y - 1, z - 0.9 - edge], to: [x + over, y + 3.2 + edge, z + 0.9 + edge], color },
    { from: [x, y - 2.8 - edge, z - 2.3 - edge], to: [x + over, y - 0.6, z - 0.5 + edge], color },
    { from: [x, y - 2.8 - edge, z + 0.5 - edge], to: [x + over, y - 0.6, z + 2.3 + edge], color },
  ];
  return [...shape(0.5, 0.1, WHITE), ...shape(0, 0.2, RED)];
}

export function wingCross(x: number, y: number, z: number): ModelBox[] {
  return [
    { from: [x - 5, y, z - 1.8], to: [x + 5, y + 0.1, z + 1.8], color: WHITE },
    { from: [x - 1.8, y, z - 5], to: [x + 1.8, y + 0.1, z + 5], color: WHITE },
    { from: [x - 5, y + 0.1, z - 0.9], to: [x + 5, y + 0.2, z + 0.9], color: BLACK },
    { from: [x - 0.9, y + 0.1, z - 5], to: [x + 0.9, y + 0.2, z + 5], color: BLACK },
  ];
}

/** Standing on the right side of the fuselage at `x`. */
export function sideCross(x: number, y: number, z: number): ModelBox[] {
  return [
    { from: [x, y - 1.2, z - 3.2], to: [x + 0.1, y + 1.2, z + 3.2], color: WHITE },
    { from: [x, y - 3.2, z - 1.2], to: [x + 0.1, y + 3.2, z + 1.2], color: WHITE },
    { from: [x + 0.1, y - 0.6, z - 3.2], to: [x + 0.2, y + 0.6, z + 3.2], color: BLACK },
    { from: [x + 0.1, y - 3.2, z - 0.6], to: [x + 0.2, y + 3.2, z + 0.6], color: BLACK },
  ];
}

/** The black and white bands that the Allies wore from June 1944 on. */
export function invasionStripes(): ModelBox[] {
  return [WHITE, BLACK, WHITE, BLACK, WHITE].flatMap((color, index): ModelBox[] => [
    { from: [-3.9, -4.5, 15 + index * 2], to: [3.9, 4.5, 17 + index * 2], color },
    ...mirrored({ from: [12 + index * 2.4, -4.1, -11.1], to: [14.4 + index * 2.4, -1.7, 9.1], color }),
  ]);
}

/** The cone in front of a propeller, `x` to the right of the middle. */
export function spinner(color: string, x = 0): ModelBox[] {
  return [
    { from: [x - 2.6, -2.6, -NOSE - 3], to: [x + 2.6, 2.6, -NOSE], color },
    { from: [x - 1.5, -1.5, -NOSE - 6], to: [x + 1.5, 1.5, -NOSE - 3], color },
  ];
}

/** They turn about the middle of their propeller. */
export function blades(count: 2 | 4, reach: number): ModelBox[] {
  const upright: ModelBox = { from: [-1.1, -reach, -2.2], to: [1.1, reach, -1.6], color: BLACK };
  const level: ModelBox = { from: [-reach, -1.1, -2.2], to: [reach, 1.1, -1.6], color: BLACK };
  return count === 4 ? [upright, level] : [upright];
}

export const WHEELS: readonly ModelBox[] = [
  ...mirrored({ from: [15, -10, -9], to: [16, -3, -8], color: STEEL }),
  ...mirrored({ from: [14.4, -13, -12], to: [16.4, -7, -5], color: RUBBER }),
  { from: [-0.5, -11, 38], to: [0.5, -2, 39], color: STEEL },
  { from: [-0.8, -13, 37], to: [0.8, -10, 40], color: RUBBER },
];
