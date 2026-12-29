import type { ModelBox, Solid } from "../solid/box-model.ts";
import type { Decal } from "../solid/decal.ts";
import { Axis, type Loft } from "../solid/loft.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, wheel, wing } from "../solid/shapes.ts";
import { type Paint, RUBBER, STEEL, TRACK } from "./paints.ts";

const SHADE = "#191816";
const LINK = "#4d463d";

type Span = readonly [from: number, to: number];
type Spot = readonly [x: number, y: number, z: number];

/** What a vehicle on the ground rolls on. */
export type Gear = TrackGear | WheelGear;

/** `sides` is -1 for the left and 1 for the right. A motorcycle has only one wheel at each end. */
type Side = -1 | 1;

/** Wheels with tyres. `x` is where the inner side of each is. */
export type WheelGear = {
  tyres: readonly { side: Side; x: number; z: number }[];
  radius: number;
  width: number;
  paint: Paint;
};

/** Tracks, given for the right side. `cut` is how steeply they rise at both ends. */
export type TrackGear = {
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

/** What turns on an axle. Each is measured from the inner end of its own, and faces right. */
export type WheelPart = "roadWheel" | "driveWheel" | "endWheel" | "roller";
/** `at` is as if it were on the right. */
type Axle = { part: WheelPart; side: Side; at: Spot; radius: number };

const TRACK_THICKNESS = 1;
const ROLLER_RADIUS = 1;
const TEETH = 9;
const HOLES = 6;
const SIDES = [-1, 1] as const;
const NO_WHEELS = { driveWheel: [], endWheel: [], roller: [] } as const;

export function isTracked(gear: Gear): gear is TrackGear {
  return "cut" in gear;
}

/** Both belts, which only seem to move: their links do. */
export function beltsOf(gear: Gear): Loft[] {
  if (!isTracked(gear)) {
    return [];
  }
  const {
    x: [inner, outer],
    z,
    top,
    cut,
  } = gear;
  const belt = (by: number, from: number, to: number, color: string): Loft => {
    const chord = { z: [z[0] + by, z[1] - by], y: top / 2, thick: top - by * 2, cut: cut - by * 0.6 } as const;
    return wing(
      [
        { x: from, ...chord },
        { x: to, ...chord },
      ],
      color,
    );
  };
  const right = [belt(0, inner, outer, TRACK), belt(TRACK_THICKNESS, outer, outer + 0.05, SHADE)];
  return right.flatMap(mirrored).filter((solid) => "sections" in solid);
}

export function axlesOf(gear: Gear): readonly Axle[] {
  if (!isTracked(gear)) {
    const { tyres, radius } = gear;
    return tyres.map(({ side, x, z }): Axle => ({ part: "roadWheel", side, at: [x, radius, z], radius }));
  }
  return SIDES.flatMap((side) => axlesOfTrack(gear).map((axle): Axle => ({ ...axle, side })));
}

function axlesOfTrack(gear: TrackGear): Omit<Axle, "side">[] {
  const { x, z, top, wheels, radius, isOverlapping = false, rollers = [], drivesAhead } = gear;
  const [, outer] = x;
  const endRadius = endRadiusOf(gear);
  const height = top - endRadius - TRACK_THICKNESS;
  const inset = endRadius + TRACK_THICKNESS;
  return [
    ...wheels.map((place, index) => {
      const depth = isOverlapping && index % 2 === 1 ? 0.5 : 0;
      return { part: "roadWheel" as const, at: [outer - depth, TRACK_THICKNESS + radius, place] as const, radius };
    }),
    ...rollers.map((place) => ({
      part: "roller" as const,
      at: [outer, top - 2, place] as const,
      radius: ROLLER_RADIUS,
    })),
    { part: drivesAhead ? "driveWheel" : "endWheel", at: [outer, height, z[0] + inset], radius: endRadius },
    { part: drivesAhead ? "endWheel" : "driveWheel", at: [outer, height, z[1] - inset], radius: endRadius },
  ];
}

export function wheelsOf(gear: Gear): Readonly<Record<WheelPart, readonly (Loft | Decal)[]>> {
  return isTracked(gear) ? wheelsOfTrack(gear) : { ...NO_WHEELS, roadWheel: tyreOf(gear) };
}

/** A tyre is seen from both sides, unlike what hides behind a track. */
function tyreOf({ radius, width, paint }: WheelGear): (Loft | Decal)[] {
  return [
    wheel([0, 0, 0], radius, width, RUBBER),
    wheel([-0.1, 0, 0], radius * 0.62, width + 0.2, paint.body),
    ...holes(width + 0.12, radius * 0.42, radius * 0.11, SHADE),
    wheel([-0.25, 0, 0], radius * 0.24, width + 0.5, paint.light),
  ];
}

function wheelsOfTrack(gear: TrackGear): Readonly<Record<WheelPart, readonly (Loft | Decal)[]>> {
  const { radius, paint } = gear;
  const endRadius = endRadiusOf(gear);
  return {
    // A disc of steel in a ring of rubber.
    roadWheel: [
      wheel([0, 0, 0], radius, 0.5, RUBBER),
      wheel([0.5, 0, 0], radius * 0.78, 0.25, paint.body),
      ...holes(0.76, radius * 0.54, radius * 0.14, paint.dark),
      wheel([0.75, 0, 0], radius * 0.28, 0.45, paint.light),
    ],
    driveWheel: [
      wheel([0, 0, 0], endRadius * 0.86, 0.4, paint.dark),
      toothed(0.42, endRadius * 1.1),
      wheel([0.42, 0, 0], endRadius * 0.62, 0.2, paint.body),
      ...holes(0.63, endRadius * 0.44, endRadius * 0.1, paint.dark),
      wheel([0.6, 0, 0], endRadius * 0.24, 0.4, paint.light),
    ],
    endWheel: [
      wheel([0, 0, 0], endRadius, 0.4, paint.dark),
      ...holes(0.42, endRadius * 0.62, endRadius * 0.17, SHADE),
      wheel([0.4, 0, 0], endRadius * 0.34, 0.5, paint.light),
    ],
    roller: [
      wheel([0, 0, 0], ROLLER_RADIUS, 0.5, paint.dark),
      { on: Axis.x, at: 0.52, facing: 1, middle: [0, 0], outline: plate(0.7, 0.22), color: paint.light },
    ],
  };
}

/** One link across the right track, a little proud of the belt under it. */
export function linkOf({ x: [inner, outer] }: TrackGear): ModelBox {
  return box([inner - 0.06, -0.1, -0.7], [outer + 0.1, 0.32, 0.7], LINK);
}

/** Everything that turns, standing still. */
export function runningGear(gear: Gear): Solid[] {
  const wheels = wheelsOf(gear);
  const standing = axlesOf(gear).flatMap(({ part, side, at }) =>
    wheels[part].flatMap((solid) => {
      const [left, right] = mirrored(movedTo(solid, at));
      return (side < 0 ? left : right) ?? [];
    }),
  );
  return [...beltsOf(gear), ...standing];
}

function endRadiusOf({ cut, top }: TrackGear): number {
  return Math.min(cut, top / 2) * 0.86;
}

function movedTo(solid: Loft | Decal, [x, y, z]: Spot): Solid {
  if ("sections" in solid) {
    const sections = solid.sections.map(({ at, middle, ...section }) => {
      return { ...section, at: at + x, middle: [middle[0] + y, middle[1] + z] as const };
    });
    return { ...solid, sections };
  }
  return { ...solid, at: solid.at + x, middle: [solid.middle[0] + y, solid.middle[1] + z] };
}

/** Dark holes in a ring around the hub, by which a wheel is seen to turn. */
function holes(at: number, away: number, radius: number, color: string): Decal[] {
  return Array.from({ length: HOLES }, (_, index): Decal => {
    const turn = (index / HOLES) * Math.PI * 2;
    const middle = [Math.cos(turn) * away, Math.sin(turn) * away] as const;
    return { on: Axis.x, at, facing: 1, middle, outline: polygon(6, () => radius), color };
  });
}

function toothed(at: number, radius: number): Decal {
  const outline = polygon(TEETH * 2, (index) => (index % 2 === 0 ? radius : radius * 0.8));
  return { on: Axis.x, at, facing: 1, middle: [0, 0], outline, color: STEEL };
}

function plate(halfUp: number, halfAlong: number): Decal["outline"] {
  return [
    [halfUp, halfAlong],
    [halfUp, -halfAlong],
    [-halfUp, -halfAlong],
    [-halfUp, halfAlong],
  ];
}

function polygon(corners: number, radiusAt: (corner: number) => number): (readonly [number, number])[] {
  return Array.from({ length: corners }, (_, index) => {
    const turn = (index / corners) * Math.PI * 2;
    return [Math.cos(turn) * radiusAt(index), Math.sin(turn) * radiusAt(index)] as const;
  });
}
