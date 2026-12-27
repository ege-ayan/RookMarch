import type { Solid } from "../solid/box-model.ts";
import type { Model } from "../solid/fleet.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, tube, wheel, wing } from "../solid/shapes.ts";

export const TANK_VOXEL_METRES = 0.1;

/**
 * The parts of a tank that move on their own. The hull is measured from the middle of its underside,
 * the turret from its ring, the gun from its mount and the machine gun from the gunner's shoulder.
 */
export type TankPart = "hull" | "turret" | "gun" | "machineGun";

export type TankModel = Model<TankPart>;

export type Paint = { body: string; dark: string; light: string };

export const STEEL = "#33363a";
export const TRACK = "#35322e";
const SHADE = "#191816";
export const RUBBER = "#232322";
export const WOOD = "#6b4a2b";
export const CANVAS = "#8a7f5c";
export const GLASS = "#1a2226";

/** American tanks are of a brown olive, German ones of the colour of sand or grey, and Soviet ones of a full green. */
export const OLIVE: Paint = { body: "#66613a", dark: "#4d492b", light: "#77714a" };
export const SAND: Paint = { body: "#a08e5c", dark: "#6f6343", light: "#b29f6b" };
export const GREY: Paint = { body: "#5a6166", dark: "#41474b", light: "#6b7378" };
export const GREEN: Paint = { body: "#43603a", dark: "#30462a", light: "#527046" };

type Span = readonly [from: number, to: number];

/** What a tank rolls on, given for its right side. `cut` is how steeply the track rises at both ends. */
type Gear = {
  x: Span;
  z: Span;
  top: number;
  cut: number;
  /** Where its road wheels are. Every second one of overlapping wheels lies further in. */
  wheels: readonly number[];
  radius: number;
  isOverlapping?: boolean;
  /** Where the track runs over small rollers. */
  rollers?: readonly number[];
  /** The toothed wheel is in front or at the back. */
  drivesAhead: boolean;
  paint: Paint;
};

const TRACK_THICKNESS = 1;

/** Both tracks with everything that turns inside them. */
export function runningGear(gear: Gear): Solid[] {
  const { x, z, top, cut, wheels, radius, isOverlapping = false, rollers = [], drivesAhead, paint } = gear;
  const [inner, outer] = x;
  const inset = TRACK_THICKNESS;
  const belt = (by: number, from: number, to: number, color: string): Solid => {
    const chord = { z: [z[0] + by, z[1] - by], y: top / 2, thick: top - by * 2, cut: cut - by * 0.6 } as const;
    return wing(
      [
        { x: from, ...chord },
        { x: to, ...chord },
      ],
      color,
    );
  };
  const endRadius = Math.min(cut, top / 2) * 0.86;
  const ends = [z[0] + endRadius + inset, z[1] - endRadius - inset] as const;
  const driven = drivesAhead ? ends[0] : ends[1];
  const height = top - endRadius - inset;
  return [
    belt(0, inner, outer, TRACK),
    belt(inset, outer, outer + 0.05, SHADE),
    ...wheels.flatMap((place, index) => {
      const isInner = isOverlapping && index % 2 === 1;
      return roadWheel([outer - (isInner ? 0.5 : 0), inset + radius, place], radius, paint);
    }),
    ...rollers.map((place) => wheel([outer, top - inset - 1, place], 1, 0.5, paint.dark)),
    ...ends.map((place) => wheel([outer, height, place], endRadius, 0.4, paint.dark)),
    ...ends.map((place) => wheel([outer + 0.4, height, place], endRadius * 0.5, 0.4, paint.light)),
    // The teeth of the wheel that drives it.
    box([outer, height - endRadius * 1.1, driven - 0.5], [outer + 0.35, height + endRadius * 1.1, driven + 0.5], STEEL),
    box([outer, height - 0.5, driven - endRadius * 1.1], [outer + 0.35, height + 0.5, driven + endRadius * 1.1], STEEL),
  ].flatMap(mirrored);
}

/** A disc of steel in a ring of rubber. */
function roadWheel([x, y, z]: readonly [number, number, number], radius: number, paint: Paint): Solid[] {
  return [
    wheel([x, y, z], radius, 0.5, RUBBER),
    wheel([x + 0.5, y, z], radius * 0.76, 0.3, paint.body),
    wheel([x + 0.8, y, z], radius * 0.3, 0.4, paint.light),
  ];
}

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

export function antenna(x: number, y: number, z: number): Solid {
  return box([x, y, z], [x + 0.3, y + 16, z + 0.3], STEEL);
}

export const MACHINE_GUN: readonly Solid[] = [
  { from: [-0.5, -2.4, -5], to: [0.5, -1.4, 0.5], color: STEEL },
  { from: [-0.25, -2.1, -11], to: [0.25, -1.6, -5], color: STEEL },
  { from: [0.5, -2.8, -3.6], to: [2.2, -1.4, -1.6], color: "#4d5230" },
  { from: [-0.3, -5, -3], to: [0.3, -2.4, -2.4], color: STEEL },
];
