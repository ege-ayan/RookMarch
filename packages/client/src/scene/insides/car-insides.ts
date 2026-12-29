import { Team } from "@rookmarch/shared/team";
import type { TankBuild } from "@rookmarch/shared/vehicles/tank-builds";

import type { Solid } from "../solid/box-model.ts";
import { Axis } from "../solid/loft.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, drum, ribs, tube, wheel } from "../solid/shapes.ts";
import { runningGear, type WheelGear } from "../tanks/running-gear.ts";
import { TANK_VOXEL_METRES } from "../tanks/tank-parts.ts";
import { boxerEngine, inlineEngine, radiator } from "./engines.ts";
import { CREAM, Inside, type InsideModel, METAL } from "./inside.ts";
import { around, moved, type Piece, piece, sized, turned } from "./piece.ts";
import { filled, smallRound } from "./rounds.ts";
import { coil, handWheel, lightGun } from "./tank-insides.ts";

const { iron, bright, dark, black, brass, copper, rust } = METAL;
const FUEL = "#b04a50";

type Span = readonly [from: number, to: number];

/** What a car has under its bonnet, its floor and its seats. All but the gun is measured as its hull is. */
type CarPlan = Partial<Readonly<Record<Inside, readonly Piece[]>>>;

/** `ammunition` turns with the gun, and is measured from there. */
type CarGun = { pieces: readonly Piece[]; ammunition: readonly Piece[] };

const PLANS: Readonly<Record<Team, () => CarPlan>> = {
  [Team.allies]: jeep,
  [Team.axis]: sidecar,
  [Team.comintern]: lorry,
};
const GUNS: Readonly<Record<Team, () => CarGun>> = {
  [Team.allies]: () => ({
    pieces: lightGun(-11, -2.6, 1),
    ammunition: filled([-2.7, -1.2, -1.5], [-0.8, 0.5, 0.9], { length: 1.9, radius: 0.16, tip: copper }),
  }),
  [Team.axis]: () => ({
    pieces: lightGun(-11, -2, 0.85),
    // They lie in the drum with their noses inwards.
    ammunition: [-0.95, -0.55, -0.15, 0.25].flatMap((y) =>
      moved(
        [-1.6, y, 0],
        around(12, Axis.y, moved([0, 0, 0.25], smallRound({ length: 0.8, radius: 0.15, tip: copper }))),
      ),
    ),
  }),
  [Team.comintern]: () => ({
    pieces: [-3.3, -1.1, 1.1, 3.3].flatMap((x) => moved([x, 0, 0], lightGun(-10, -1.6, 0.9))),
    ammunition: [-3.3, -1.1, 1.1, 3.3].flatMap((x) =>
      filled([x - 0.45, -3.5, -0.75], [x + 0.45, -1.3, 0.75], { length: 1.4, radius: 0.13, tip: copper }),
    ),
  }),
};

export function carInsides(make: Team, { gun }: TankBuild, gear: WheelGear): InsideModel[] {
  const plan = PLANS[make]();
  const { pieces, ammunition } = GUNS[make]();
  const up = gun.up / TANK_VOXEL_METRES;
  return [
    { inside: Inside.tracks, isClear: true, pieces: piece(...runningGear(gear)) },
    ...Object.values(Inside).flatMap((inside) => {
      const own = plan[inside];
      return own === undefined ? [] : [{ inside, pieces: own }];
    }),
    { inside: Inside.gun, isInTurret: true, pieces: moved([0, up, 0], pieces) },
    { inside: Inside.ammunition, isInTurret: true, pieces: moved([0, up, 0], ammunition) },
  ];
}

function jeep(): CarPlan {
  return {
    [Inside.engine]: [
      ...moved([0, 6, -13.5], sized([0.95, 0.82, 0.95], inlineEngine(4))),
      ...piece(...silencer([1.9, 3.7], [-10, 14.6])),
    ],
    [Inside.cooling]: moved([0, 6.8, -15.3], radiator(8.4, 4.2, 0.7)),
    [Inside.gears]: [
      ...gearbox([0, 4.9], [-6, -0.6], 1.3),
      ...axle(-11, 3.6, 5.6, 1.7),
      ...axle(11, 3.6, 5.6, 1.7),
      ...piece(shaft([0.9, 3.8], [-10, -2]), shaft([0.6, 3.8], [-0.6, 10])),
      ...springs([-11, 11], 3.2, 2.6),
    ],
    [Inside.fuel]: fuelTank([-5.9, -1.8], [5.1, 7], [-0.2, 3.4]),
    [Inside.controls]: [
      ...steeredFrom([-4, 10, -3], 5),
      ...pedals([-4, 5.4, -5.6]),
      ...dials([-3, 8.8, -4.9]),
      ...battery([3.4, 5.4, -8.6]),
    ],
  };
}

function lorry(): CarPlan {
  return {
    [Inside.engine]: [
      ...moved([0, 7.7, -22.4], sized([1.15, 1.02, 1.12], inlineEngine(6))),
      ...piece(...silencer([2.4, 5], [-12, 12])),
    ],
    [Inside.cooling]: moved([0, 8.6, -24.3], radiator(6, 5, 0.9)),
    [Inside.gears]: [
      ...gearbox([0, 6.2], [-11.2, -4.6], 1.6),
      ...axle(-17.6, 4.2, 7.2, 2.1),
      ...axle(15, 4.2, 7.2, 2.1),
      ...piece(shaft([0, 4.6], [-4.6, 14]), tube([0, 4.6], [3.6, 4.8], 0.8, dark)),
      ...springs([-17.6, 15], 3.7, 4),
    ],
    [Inside.fuel]: [-1, 1].flatMap((side) => {
      return fuelTank(side < 0 ? [-8.8, -7.5] : [7.5, 8.8], [4.2, 8.3], [3.2, 8.8]);
    }),
    [Inside.ammunition]: [-1, 1].flatMap((side) => {
      const [from, to] = side < 0 ? [-8.8, -5.8] : [5.8, 8.8];
      return filled([from, 11.6, 20.6], [to, 13.4, 24.4], { length: 1.7, radius: 0.17, tip: copper });
    }),
    [Inside.controls]: [
      ...steeredFrom([-4, 12.4, -8.8], 6.4),
      ...pedals([-4, 7.4, -10.2]),
      ...dials([-2, 12, -10.5]),
      ...battery([4.4, 7.2, -4.2]),
    ],
  };
}

function sidecar(): CarPlan {
  const x = -4;
  const hub = (at: number): Solid[] => [
    wheel([x - 0.9, 3.3, at], 1, 1.8, iron),
    wheel([x - 1.5, 3.3, at], 0.35, 3, bright),
  ];
  return {
    [Inside.engine]: [
      ...moved([x, 4.2, -1.5], boxerEngine()),
      ...piece(drum([x - 1.6, 5, 1], 0.5, 1.1, brass), drum([x + 1.6, 5, 1], 0.5, 1.1, brass)),
    ],
    [Inside.gears]: [
      ...gearbox([x, 4.2], [1.5, 4.4], 1),
      ...piece(shaft([x + 1.1, 3.5], [4.4, 7.4]), ...hub(-8.4), ...hub(7.4), wheel([6.4, 3.3, 4.6], 0.9, 1.4, iron)),
    ],
    [Inside.fuel]: piece(
      ribs(
        [
          { z: -4.2, x, half: 0.7, y: [7.7, 9.1], cut: 0.4 },
          { z: -2.4, x, half: 1.35, y: [6.9, 9.5], cut: 0.7 },
          { z: 0.5, x, half: 0.95, y: [6.9, 8.3], cut: 0.5 },
        ],
        FUEL,
      ),
      drum([x, 9.4, -2.6], 0.45, 0.5, brass),
    ),
    [Inside.spring]: [
      ...[x - 1.05, x + 1.05].flatMap((at) => moved([at, 4.6, -8.2], turned(Axis.x, -58, coil(5.4, 0.5, 9)))),
      ...[x - 0.8, x + 0.8].flatMap((at) => moved([at, 5.6, 4.6], turned(Axis.x, -90, coil(2, 0.45, 5)))),
      ...[2, 5.6].flatMap((at) => moved([at, 3.4, 5.4], turned(Axis.x, -90, coil(1.4, 0.45, 4)))),
    ],
    [Inside.controls]: [
      ...piece(
        box([x - 3.2, 10.35, -5], [x + 3.2, 10.65, -4.8], bright),
        tube([x, 9], [-7.3, -6.6], 0.8, brass),
        box([x - 0.12, 5, -5.2], [x + 0.12, 10.2, -5], copper),
        box([x - 1.8, 4, -1], [x - 1.6, 10.2, -0.85], copper),
      ),
      ...battery([x - 0.8, 5.4, 2]),
    ],
    [Inside.frame]: piece(
      tube([x - 0.9, 2.4], [-4.6, 9], 0.28, iron),
      tube([x + 0.9, 2.4], [-4.6, 9], 0.28, iron),
      tube([1.6, 3.2], [-9, 9], 0.28, iron),
      tube([6, 3.2], [-9, 9], 0.28, iron),
      wheel([x, 2.6, -3], 0.28, 10, iron),
      wheel([x, 2.6, 6.4], 0.28, 10, iron),
    ),
  };
}

/** Its lid, its lever and the ribs that keep it stiff. */
function gearbox([x, y]: readonly [x: number, y: number], [from, to]: Span, half: number): Piece[] {
  const length = to - from;
  return piece(
    ribs(
      [
        { z: from, x, half: half * 1.15, y: [y - half * 1.1, y + half * 1.1], cut: half * 0.5 },
        { z: from + length * 0.3, x, half, y: [y - half, y + half], cut: half * 0.4 },
        { z: to, x, half: half * 0.7, y: [y - half * 0.75, y + half * 0.7], cut: half * 0.3 },
      ],
      iron,
    ),
    ...[0.35, 0.55, 0.75].map((share) => {
      const at = from + length * share;
      return box([x - half * 1.05, y - half * 0.9, at - 0.1], [x + half * 1.05, y + half * 0.9, at + 0.1], dark);
    }),
    box([x - 0.12, y + half, from + length * 0.55], [x + 0.12, y + half + 4, from + length * 0.55 + 0.24], bright),
    box([x - 0.3, y + half + 4, from + length * 0.5], [x + 0.3, y + half + 4.6, from + length * 0.5 + 0.6], black),
  );
}

function shaft(at: readonly [x: number, y: number], span: Span): Solid {
  return tube(at, span, 0.3, bright);
}

/** An axle with the gears in its middle, and a brake at each end. */
function axle(z: number, y: number, reach: number, brake: number): Piece[] {
  return [
    ...piece(
      wheel([-reach, y, z], 0.42, reach * 2, iron),
      wheel([-1.1, y, z], brake * 0.72, 2.2, dark),
      tube([0, y], [z - brake * 0.95, z + brake * 0.95], brake * 0.4, iron),
      ...mirrored(wheel([reach - 0.7, y, z], brake, 0.9, copper)),
      ...mirrored(wheel([reach - 1, y, z], brake * 0.6, 0.4, bright)),
    ),
    ...moved([1.15, y, z], around(8, Axis.x, piece(box([0, brake * 0.45, -0.12], [0.16, brake * 0.62, 0.12], brass)))),
  ];
}

/** Leaves of steel over each other, on both sides of every axle. */
function springs(axles: readonly number[], x: number, y: number): Piece[] {
  const leaves = [4.4, 3.5, 2.6, 1.7];
  return axles.flatMap((z) =>
    piece(
      ...leaves.flatMap((half, index) => {
        const low = y - index * 0.3;
        return mirrored(box([x - 0.35, low, z - half], [x + 0.35, low + 0.22, z + half], bright));
      }),
      ...mirrored(box([x - 0.45, y - 1.1, z - 0.3], [x + 0.45, y + 0.4, z + 0.3], dark)),
    ),
  );
}

function fuelTank(x: Span, y: Span, z: Span): Piece[] {
  const middle = (x[0] + x[1]) / 2;
  const half = (x[1] - x[0]) / 2;
  return piece(
    ribs(
      z.map((at) => ({ z: at, x: middle, half, y, cut: 0.3 })),
      FUEL,
    ),
    ...[0.25, 0.75].map((share) => {
      const at = z[0] + (z[1] - z[0]) * share;
      return box([x[0] - 0.06, y[0] - 0.06, at - 0.15], [x[1] + 0.06, y[1] + 0.06, at + 0.15], bright);
    }),
    drum([middle, y[1], (z[0] + z[1]) / 2], 0.4, 0.4, brass),
  );
}

/** The pipe for what is burnt, with its drum in the middle. */
function silencer([x, y]: readonly [x: number, y: number], [from, to]: Span): Solid[] {
  const middle = (from + to) / 2;
  return [tube([x, y], [from, to], 0.3, rust), tube([x, y], [middle - 2.4, middle + 2.4], 0.8, dark)];
}

/** A wheel to steer by, and its column down to the front. */
function steeredFrom(at: readonly [x: number, y: number, z: number], reach: number): Piece[] {
  return moved(at, turned(Axis.x, -38, [...handWheel(1.7), ...piece(tube([0, 0], [-reach, 0], 0.22, iron))]));
}

function pedals([x, y, z]: readonly [x: number, y: number, z: number]): Piece[] {
  return piece(...[-1.1, 0, 1.1].map((at) => box([x + at - 0.35, y, z], [x + at + 0.35, y + 1.1, z + 0.2], dark)));
}

function dials([x, y, z]: readonly [x: number, y: number, z: number]): Piece[] {
  return piece(
    box([x - 2.2, y - 0.7, z - 0.3], [x + 2.2, y + 0.7, z], black),
    ...[-1.4, 0, 1.4].map((at) => tube([x + at, y], [z, z + 0.15], 0.5, CREAM)),
  );
}

function battery([x, y, z]: readonly [x: number, y: number, z: number]): Piece[] {
  return piece(
    box([x, y, z], [x + 1.6, y + 1.7, z + 2.4], black),
    ...[0.4, 1.7].map((at) => box([x + 0.6, y + 1.7, z + at], [x + 1, y + 2, z + at + 0.4], brass)),
  );
}
