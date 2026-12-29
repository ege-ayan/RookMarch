import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { Weapon } from "@rookmarch/shared/combat/arsenal";

import { Axis } from "../solid/loft.ts";
import { box, tube } from "../solid/shapes.ts";
import { Inside, type InsideModel, METAL } from "./inside.ts";
import { around, inRow, moved, type Piece, piece, turned } from "./piece.ts";
import { round } from "./rounds.ts";
import { coil } from "./tank-insides.ts";

const { iron, bright, dark, black, brass, copper } = METAL;
const EXPLOSIVE = "#e0b15a";
const POWDER = "#6f6a52";
const PAINT = "#7d8450";

/** Whatever throws something larger than a bullet, all measured from its grip. */
export const LAUNCHER_INSIDES: ReadonlyMap<HandWeapon, () => InsideModel[]> = new Map<HandWeapon, () => InsideModel[]>([
  [Weapon.bazooka, () => rocketTube({ y: 3, radius: 1.5, from: -14, to: 13, battery: [4, 9] })],
  [Weapon.panzerschreck, () => rocketTube({ y: 3, radius: 1.9, from: -16, to: 17, battery: [11, 15] })],
  [Weapon.piat, piat],
  [Weapon.panzerfaust, panzerfaust],
  [Weapon.grenadePistol, grenadePistol],
]);

type RocketTube = { y: number; radius: number; from: number; to: number; battery: readonly [number, number] };

/** A rocket in a pipe, and the spark that sends it off. */
function rocketTube({ y, radius, from, to, battery }: RocketTube): InsideModel[] {
  const wires = [0.9, 1.12].map((x) =>
    box([x, y - radius - 0.5, -0.4], [x + 0.12, y - radius - 0.38, to + 1.6], copper),
  );
  return [
    { inside: Inside.ammunition, pieces: moved([0, y, from], rocket(to - from, radius)) },
    {
      inside: Inside.controls,
      pieces: piece(
        ...wires,
        box([-0.6, -0.8, battery[0] + 0.4], [0.6, 0.7, battery[0] + 2.4], black),
        box([-0.6, -0.8, battery[0] + 2.6], [0.6, 0.7, battery[1] - 0.2], black),
        box([-0.2, 0.7, battery[0] + 1], [0.2, 0.95, battery[0] + 1.6], brass),
        box([0.8, y - radius - 0.5, to + 1.4], [1.2, y - radius + 0.6, to + 1.8], brass),
      ),
    },
    { inside: Inside.trigger, pieces: trigger(-2.4) },
  ];
}

/** Its hollow head, the explosive behind the cone, the powder that drives it, and its fins. */
function rocket(length: number, radius: number): Piece[] {
  const head = length * 0.42;
  const motor = radius * 0.52;
  return [
    ...hollowCharge(head, radius),
    ...piece(
      tube([0, 0], [head, head + length * 0.05], [radius, motor], PAINT),
      tube([0, 0], [head + length * 0.05, length * 0.82], motor * 0.62, POWDER),
      ...[0.52, 0.6, 0.68, 0.76].map((share) => {
        return tube([0, 0], [length * share, length * share + 0.3], motor * 1.04, iron);
      }),
      tube([0, 0], [length * 0.82, length * 0.88], [motor, motor * 0.5], brass),
      tube([0, 0], [length * 0.88, length * 0.94], [motor * 0.5, motor], brass),
    ),
    ...around(6, Axis.z, piece(box([-0.06, motor * 0.8, length * 0.78], [0.06, radius * 0.96, length], bright))),
    ...piece(tube([0, 0], [length * 0.97, length], radius * 0.4, dark)),
  ];
}

/** The cone of copper becomes a jet that goes through armour. */
function hollowCharge(length: number, radius: number): Piece[] {
  return piece(
    tube([0, 0], [-length * 0.06, length * 0.02], radius * 0.2, brass),
    tube([0, 0], [length * 0.02, length * 0.3], [radius * 0.24, radius * 0.9], PAINT),
    tube([0, 0], [length * 0.32, length * 0.72], [radius * 0.94, radius * 0.16], copper),
    tube([0, 0], [length * 0.5, length * 0.72], [radius * 0.96, radius * 0.99], EXPLOSIVE),
    tube([0, 0], [length * 0.72, length], [radius, radius * 0.9], EXPLOSIVE),
    tube([0, 0], [length * 0.86, length * 1.02], radius * 0.24, bright),
  );
}

function piat(): InsideModel[] {
  const y = 3.1;
  return [
    {
      inside: Inside.spring,
      pieces: [...moved([0, y, -6], coil(26, 1.35, 21)), ...piece(tube([0, y], [19.6, 20.6], 1.6, dark))],
    },
    {
      inside: Inside.bolt,
      pieces: piece(
        tube([0, y], [-16, 2], 0.42, bright),
        tube([0, y], [-7.4, -5.8], 1.6, iron),
        tube([0, y], [2, 19], 0.3, iron),
        box([-0.3, y - 2.2, -5.6], [0.3, y - 1.2, -4.4], brass),
      ),
    },
    {
      inside: Inside.ammunition,
      pieces: [
        ...moved([0, 3.2, -28.4], hollowCharge(8.6, 1.42)),
        ...moved([0, 3.2, -19.4], round({ length: 3, radius: 0.5, tip: copper })),
        ...moved([0, 3.2, 0], around(4, Axis.z, piece(box([-0.07, 0.4, -19], [0.07, 1.4, -16.6], bright)), 45)),
      ],
    },
    { inside: Inside.trigger, pieces: trigger(-3.4) },
  ];
}

function panzerfaust(): InsideModel[] {
  const y = 2.9;
  return [
    {
      inside: Inside.ammunition,
      pieces: [
        ...moved([0, y, -34], hollowCharge(12.6, 3)),
        ...piece(tube([0, y], [-21.4, -12], 0.62, "#a5804e")),
        // Fins of thin steel, wrapped around the shaft until it is out of the pipe.
        ...moved([0, y, -16], around(4, Axis.z, piece(box([-0.05, 0.6, 0], [0.05, 1.15, 3.4], bright)))),
      ],
    },
    {
      inside: Inside.gas,
      pieces: piece(
        tube([0, y], [-10, -2], 0.95, POWDER),
        tube([0, y], [-10.4, -10], 1.1, brass),
        tube([0, y], [-2, -1.6], 1.1, brass),
      ),
    },
    {
      inside: Inside.trigger,
      pieces: [
        ...piece(
          box([-0.3, 4.3, -8.6], [0.3, 4.65, -1.6], bright),
          tube([0, 4], [-7, -6.4], 0.3, brass),
          box([-0.14, 3.2, -6.8], [0.14, 4.2, -6.6], copper),
        ),
        ...moved([0, 4.45, -5.8], coil(3, 0.22, 8)),
      ],
    },
  ];
}

function grenadePistol(): InsideModel[] {
  const y = 0.65;
  return [
    {
      inside: Inside.barrel,
      pieces: [...piece(tube([0, y], [-10.6, -3], 0.72, iron)), ...moved([0, y, -10.4], coil(7, 0.75, 3, copper))],
    },
    {
      inside: Inside.ammunition,
      pieces: [
        ...moved([0, y, -18], hollowCharge(6, 1.25)),
        ...piece(tube([0, y], [-12, -6.4], 0.6, PAINT)),
        ...moved([0, y, -6], round({ length: 3, radius: 0.66, tip: brass })),
      ],
    },
    {
      inside: Inside.bolt,
      pieces: piece(tube([0, y], [-2.9, -0.6], 0.2, bright), box([-0.3, -0.6, 0.2], [0.3, 1.3, 0.8], iron)),
    },
    { inside: Inside.trigger, pieces: trigger(-2.2) },
    { inside: Inside.spring, pieces: moved([0, -1.6, 1.4], turned(Axis.x, 80, coil(2, 0.24, 6))) },
  ];
}

function trigger(y: number): Piece[] {
  return [
    ...moved([0, y, -1.7], turned(Axis.x, 12, piece(box([-0.18, 0, -0.14], [0.18, 1.6, 0.2], bright)))),
    ...piece(box([-0.14, y + 1.5, -1.8], [0.14, y + 1.8, 0.7], iron)),
    ...inRow(2, [0, 0, 1.4], piece(box([-0.4, y + 1.56, -1.3], [0.4, y + 1.72, -1.14], brass))),
  ];
}
