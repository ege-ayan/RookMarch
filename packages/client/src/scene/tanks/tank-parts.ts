import type { ModelBox } from "../solid/box-model.ts";
import type { Model } from "../solid/fleet.ts";
import { mirrored } from "../solid/mirrored.ts";

export const TANK_VOXEL_METRES = 0.1;

/**
 * The parts of a tank that move on their own. The hull is measured from the middle of its underside,
 * the turret from its ring, the gun from its mount and the machine gun from the gunner's shoulder.
 */
export type TankPart = "hull" | "turret" | "gun" | "machineGun";

export type TankModel = Model<TankPart>;

type Paint = { body: string; dark: string; light: string; mark: string };

export const STEEL = "#33363a";
export const TRACK = "#2b2a28";
const RUBBER = "#1f1f1f";
export const WOOD = "#6b4a2b";
export const GLASS = "#1a2226";

export const OLIVE: Paint = { body: "#5d6239", dark: "#474c2b", light: "#6d7346", mark: "#e4e2d4" };
export const SAND: Paint = { body: "#8d8158", dark: "#5f5a3f", light: "#9d9167", mark: "#1b1b1b" };

/** Of the Red Army, whose stars are red. */
export const GREEN: Paint = { body: "#4a5b37", dark: "#36432a", light: "#596b43", mark: "#b5342b" };

/** The heavy tanks of the axis went to the west in plain grey. */
export const GREY: Paint = { body: "#5d6265", dark: "#43484b", light: "#6c7275", mark: "#e4e2d4" };

/** Tracks with a wheel at every place along them. */
export function runningGear(wheels: readonly number[], radius: number, paint: Paint): ModelBox[] {
  const shape: ModelBox[] = [
    { from: [9.6, 0, -22], to: [14, 1, 22], color: TRACK },
    { from: [9.6, 8.6, -25], to: [14, 9.6, 25], color: TRACK },
    { from: [9.6, 1, -25], to: [14, 3, -21], color: TRACK },
    { from: [9.6, 1, 21], to: [14, 3, 25], color: TRACK },
    { from: [9.6, 3, -28], to: [14, 8.6, -26], color: TRACK },
    { from: [9.6, 3, 26], to: [14, 8.6, 28], color: TRACK },
    { from: [10.4, 1, -24], to: [12.6, 8.6, 24], color: RUBBER },
    { from: [10.2, 3.4, -27], to: [13.6, 8.2, -22], color: paint.dark },
    { from: [10.2, 3.4, 22], to: [13.6, 8.2, 27], color: paint.dark },
  ];
  const wheelBoxes = wheels.flatMap((z): ModelBox[] => [
    { from: [12, 1, z - radius], to: [13.4, 1 + radius * 2, z + radius], color: paint.dark },
    { from: [13.4, 1 + radius * 0.5, z - radius * 0.5], to: [13.8, 1 + radius * 1.5, z + radius * 0.5], color: STEEL },
  ]);
  return [...shape, ...wheelBoxes].flatMap(mirrored);
}

/** A star as large as six voxels, standing on the right side at `x`. */
export function star(x: number, y: number, z: number, color: string): ModelBox[] {
  return [
    { from: [x, y + 1.6, z - 2.6], to: [x + 0.15, y + 2.8, z + 2.6], color },
    { from: [x, y, z - 1.4], to: [x + 0.15, y + 4.6, z + 1.4], color },
    { from: [x, y + 2.8, z - 0.6], to: [x + 0.15, y + 5.4, z + 0.6], color },
  ];
}

/** The black cross with white edges of the German army. */
export function cross(x: number, y: number, z: number): ModelBox[] {
  const white = "#e4e2d4";
  return [
    { from: [x, y + 1.5, z - 2.6], to: [x + 0.1, y + 3.7, z + 2.6], color: white },
    { from: [x, y, z - 1.1], to: [x + 0.1, y + 5.2, z + 1.1], color: white },
    { from: [x + 0.1, y + 2, z - 2.6], to: [x + 0.2, y + 3.2, z + 2.6], color: "#1b1b1b" },
    { from: [x + 0.1, y, z - 0.6], to: [x + 0.2, y + 5.2, z + 0.6], color: "#1b1b1b" },
  ];
}

export const MACHINE_GUN: readonly ModelBox[] = [
  { from: [-0.5, -2.4, -5], to: [0.5, -1.4, 0.5], color: STEEL },
  { from: [-0.25, -2.1, -11], to: [0.25, -1.6, -5], color: STEEL },
  { from: [0.5, -2.8, -3.6], to: [2.2, -1.4, -1.6], color: "#4d5230" },
  { from: [-0.3, -5, -3], to: [0.3, -2.4, -2.4], color: STEEL },
];
