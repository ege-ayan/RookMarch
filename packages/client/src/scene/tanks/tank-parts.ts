import type { Position } from "@rookmarch/shared/movement/collision";

import type { Solid } from "../solid/box-model.ts";
import type { Model } from "../solid/fleet.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, tube } from "../solid/shapes.ts";
import { type Paint, STEEL } from "./paints.ts";
import type { Gear } from "./running-gear.ts";

export const TANK_VOXEL_METRES = 0.1;

/**
 * The parts of a tank that move on their own. The hull is measured from the middle of its underside,
 * the turret from its ring, the gun from its mount and the machine gun from the gunner's shoulder.
 */
export type TankPart = "hull" | "turret" | "gun" | "machineGun";

/** `gear` is what it rolls on, which the hull rests on with its springs. `panes` in the hull can be seen through. */
export type TankModel = Model<TankPart> & {
  gear: Gear;
  panes?: readonly Solid[];
  /** Where the glass of its headlamps is. */
  lamps: readonly Position[];
};

export const WOOD = "#6b4a2b";
export const CANVAS = "#8a7f5c";
export const GLASS = "#1a2226";

/** The glass of a headlamp. */
export const LAMP = "#d8cfa4";

type Span = readonly [from: number, to: number];

/** A drum of fuel that lies along the side of a hull. */
export function fuelDrum(x: number, y: number, [from, to]: Span, radius: number, paint: Paint): Solid[] {
  return [
    tube([x, y], [from, to], radius, paint.light),
    ...[from + 1, (from + to) / 2, to - 1].map((z) => tube([x, y], [z - 0.3, z + 0.3], radius + 0.2, paint.dark)),
  ];
}

/** Two rings at the end of a gun that catch the gas of a shot. `muzzle` is the length of the gun. */
export function muzzleBrake(muzzle: number, radius: number, color: string): Solid[] {
  const wide = radius * 0.6;
  return [
    tube([0, 0], [-muzzle, -muzzle + wide], [radius * 0.85, radius], color),
    tube([0, 0], [-muzzle + wide, -muzzle + wide * 3.4], radius * 0.55, STEEL),
    tube([0, 0], [-muzzle + wide * 1.9, -muzzle + wide * 2.9], [radius * 0.85, radius], color),
  ];
}

/** A pair of headlamps, whose glass is at this place on the right and on the left. `length` is how far back they go. */
export function headlamps([x, y, z]: Position, length: number, paint: Paint): Solid[] {
  const housing = tube([x, y], [z + 0.3, z + length], [1.1, 0.7], paint.dark);
  return [...mirrored(housing), ...mirrored(tube([x, y], [z, z + 0.3], 0.95, LAMP))];
}

/** Where the glass of both is. */
export function pairOf([x, y, z]: Position): readonly Position[] {
  return [
    [-x, y, z],
    [x, y, z],
  ];
}

export function antenna(x: number, y: number, z: number): Solid {
  return box([x, y, z], [x + 0.3, y + 16, z + 0.3], STEEL);
}

export const MACHINE_GUN: readonly Solid[] = [
  { from: [-0.5, -2.4, -5], to: [0.5, -1.4, 0.5], color: STEEL },
  { from: [-0.25, -2.1, -11], to: [0.25, -1.6, -5], color: STEEL },
  { from: [0.5, -2.8, -3.6], to: [2.2, -1.4, -1.6], color: "#4d5230" },
  { from: [-0.3, -5, -3], to: [0.3, -2.4, -2.4], color: STEEL },
];
