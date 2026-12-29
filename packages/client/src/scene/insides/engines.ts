import type { Solid } from "../solid/box-model.ts";
import { Axis } from "../solid/loft.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, drum, ribs, tube } from "../solid/shapes.ts";
import { CREAM, METAL } from "./inside.ts";
import { around, inRow, moved, onBothSides, type Piece, piece, turned } from "./piece.ts";

/** All engines lie along their shaft, from 0 on to the back, and are about 8 voxels high. */

const { iron, bright, dark, black, brass, copper, rust } = METAL;

const PITCH = 1.9;

/** One cylinder with its fins, from the shaft up. */
function finned(from: number, to: number, half: number): Piece[] {
  const fins = Math.round((to - from) / 0.42);
  return [
    ...piece(box([-half * 0.7, from, -half * 0.7], [half * 0.7, to, half * 0.7], dark)),
    ...inRow(fins, [0, 0.42, 0], piece(box([-half, from, -half], [half, from + 0.2, half], iron))),
  ];
}

/** A row of cylinders under one head, with their plugs, valves and pipes, leaning to one side. */
function bank(cylinders: number, isRight: boolean): Piece[] {
  const length = cylinders * PITCH;
  const out = isRight ? 1 : -1;
  const across = (from: number, to: number): readonly [number, number] => (isRight ? [from, to] : [-to, -from]);
  const slab = (x: readonly [number, number], y: readonly [number, number], z: readonly [number, number], c: string) =>
    box([x[0], y[0], z[0]], [x[1], y[1], z[1]], c);
  return [
    ...piece(
      box([-1.25, 1, 0.1], [1.25, 1.5, length - 0.1], dark),
      box([-1.45, 3.9, 0], [1.45, 4.8, length], iron),
      ribs(
        [
          { z: 0.3, half: 1.05, y: [4.8, 5.7], cut: 0.35 },
          { z: length - 0.3, half: 1.05, y: [4.8, 5.7], cut: 0.35 },
        ],
        bright,
      ),
      // The pipe that gathers what is burnt.
      tube([out * 2.7, 3.4], [0.2, length + 0.8], 0.5, rust),
    ),
    ...inRow(
      cylinders,
      [0, 0, PITCH],
      [
        ...piece(
          box([-1.05, 1.4, 0.25], [1.05, 3.9, PITCH - 0.25], iron),
          box([-1.15, 2, 0.2], [1.15, 2.2, PITCH - 0.2], bright),
          box([-1.15, 2.8, 0.2], [1.15, 3, PITCH - 0.2], bright),
          slab(across(1.3, 2.8), [3.7, 4.3], [0.6, 1.2], rust),
          slab(across(1.4, 1.9), [4.5, 4.7], [1.35, 1.55], CREAM),
          // Bolts along the lid.
          box([-0.95, 5.6, 0.4], [-0.7, 5.8, 0.65], brass),
          box([0.7, 5.6, 0.4], [0.95, 5.8, 0.65], brass),
          // And the wire of each plug.
          box([-0.1, 5.7, 0.8], [0.1, 5.95, 1.05], copper),
        ),
      ],
    ),
  ];
}

/** Two rows of cylinders, as in most tanks and in every slender aircraft. `isHanging` has its heads below. */
export function vEngine(cylindersPerBank = 6, isHanging = false): Piece[] {
  const length = cylindersPerBank * PITCH;
  const engine = [
    ...piece(
      ribs(
        [
          { z: -0.4, half: 2, y: [-1.9, 1.5], cut: 0.7 },
          { z: length + 0.4, half: 2, y: [-1.9, 1.5], cut: 0.7 },
        ],
        iron,
      ),
      // The oil below.
      ribs(
        [
          { z: 0.4, half: 1.4, y: [-3, -1.8], cut: 0.5 },
          { z: length * 0.7, half: 1.4, y: [-2.6, -1.8], cut: 0.4 },
        ],
        dark,
      ),
      // The air comes in between both rows.
      tube([0, 4.4], [0.6, length - 0.4], 0.65, copper),
      box([-0.8, 4.8, length * 0.4], [0.8, 6.4, length * 0.64], brass),
      drum([0, 6.4, length * 0.52], 1.2, 0.5, black),
      // The blower at the back, the wheel in front, and what makes its sparks.
      tube([0, 0.4], [length + 0.4, length + 1.6], 2.1, bright),
      tube([0, 0.4], [length + 1.6, length + 2.2], 1.2, dark),
      tube([0, 0], [-1.4, -0.4], [1.5, 1.9], bright),
      ...mirrored(tube([1.5, 1.9], [-1.1, 0.5], 0.55, black)),
      ...mirrored(tube([2.2, -1], [length * 0.55, length * 0.55 + 2.4], 0.6, dark)),
    ),
    ...inRow(cylindersPerBank, [0, 0, PITCH], piece(...mirrored(box([0.3, 3.8, 0.7], [1.6, 4.3, 1.15], copper)))),
    ...turned(Axis.z, -31, bank(cylindersPerBank, true)),
    ...turned(Axis.z, 31, bank(cylindersPerBank, false)),
  ];
  return isHanging ? turned(Axis.z, 180, engine) : engine;
}

/** Cylinders in a star, one or two of them behind each other. */
export function radialEngine(stars: 1 | 2, reach = 4.4): Piece[] {
  const star = (z: number, first: number): Piece[] =>
    moved(
      [0, 0, z],
      around(
        9,
        Axis.z,
        [
          ...finned(1.5, reach - 0.9, 0.72),
          ...piece(
            box([-0.7, reach - 0.9, -0.75], [0.7, reach - 0.3, 0.75], iron),
            box([-0.62, reach - 0.3, -0.62], [-0.12, reach, 0.3], bright),
            box([0.12, reach - 0.3, -0.62], [0.62, reach, 0.3], bright),
            // The rods that open the valves, and the pipe that lets the fire out.
            box([-0.5, 1.4, -1], [-0.34, reach - 0.4, -0.84], brass),
            box([0.34, 1.4, -1], [0.5, reach - 0.4, -0.84], brass),
            box([-0.25, reach - 1.6, 0.7], [0.25, reach - 1.1, 1.5], rust),
          ),
        ],
        first,
      ),
    );
  const back = stars === 1 ? 1.8 : 4;
  return [
    ...piece(
      tube([0, 0], [-2.6, -1.2], [0.8, 1.7], bright),
      tube([0, 0], [-1.2, back], 1.75, dark),
      tube([0, 0], [back, back + 1.3], [2.4, 2.1], iron),
      tube([0, 0], [back + 1.3, back + 2.6], 1.4, dark),
      ...mirrored(tube([1, 0.9], [back + 1.3, back + 2.8], 0.5, black)),
      tube([0, -1.3], [back + 1.3, back + 3.2], 0.45, brass),
    ),
    // A ring of pipe behind the cylinders.
    ...around(18, Axis.z, piece(box([-0.66, reach - 1.7, back - 0.3], [0.66, reach - 1, back + 0.4], rust))),
    ...star(0, 0),
    ...(stars === 2 ? star(2.3, 20) : []),
  ];
}

/** Four or six cylinders behind each other, as in a car. */
export function inlineEngine(cylinders: 4 | 6): Piece[] {
  const length = cylinders * 1.5;
  return [
    ...piece(
      box([-1.2, -1.2, 0], [1.2, 0.8, length], iron),
      box([-1, -2, 0.4], [1, -1.2, length - 0.6], dark),
      box([-1.1, 2.6, 0], [1.1, 3.2, length], bright),
      box([-0.7, 3.2, 0.4], [0.7, 3.8, length - 0.4], dark),
      tube([1.9, 2], [0.3, length + 0.4], 0.35, rust),
      box([-2.2, 1.6, length * 0.35], [-1.1, 2.6, length * 0.6], brass),
      drum([-1.8, 2.6, length * 0.47], 0.9, 1.1, black),
      tube([0, 0], [length, length + 0.9], 1.5, dark),
      tube([0, 0], [-0.7, 0], 0.8, black),
      tube([1.5, 0.2], [0.4, 2.2], 0.55, dark),
    ),
    ...inRow(
      cylinders,
      [0, 0, 1.5],
      piece(
        box([-0.95, 0.8, 0.15], [0.95, 2.6, 1.35], iron),
        box([1, 1.8, 0.5], [1.8, 2.2, 0.9], rust),
        box([-0.1, 3.8, 0.6], [0.1, 4.2, 0.8], copper),
      ),
    ),
    ...moved([0, 1, -0.9], fan(1.7)),
  ];
}

/** Two cylinders to the sides, in the air that cools them. */
export function boxerEngine(): Piece[] {
  return [
    ...piece(
      tube([0, 0], [-1.6, 1.8], 1.2, iron),
      tube([0, 0], [1.8, 3], 1, dark),
      box([-0.5, 1, -1], [0.5, 2, 1], black),
    ),
    ...turned(Axis.z, 90, finned(1.1, 3.3, 0.8)),
    ...turned(Axis.z, -90, finned(1.1, 3.3, 0.8)),
    ...onBothSides(2.4, piece(tube([0, -0.9], [-0.2, 3.4], 0.25, rust))),
  ];
}

/** Blades around a hub, which blow to the back. */
export function fan(reach: number): Piece[] {
  return [
    ...piece(tube([0, 0], [-0.3, 0.3], reach * 0.24, bright)),
    ...around(
      8,
      Axis.z,
      turned(Axis.y, 28, piece(box([-reach * 0.17, reach * 0.2, -0.06], [reach * 0.17, reach, 0.06], iron))),
    ),
    ...around(24, Axis.z, piece(box([-reach * 0.14, reach, -0.35], [reach * 0.14, reach + 0.12, 0.35], dark))),
  ];
}

/** Thin plates in a frame, with water running through them. */
export function radiator(width: number, height: number, depth: number): Piece[] {
  const plates = Math.max(3, Math.round(height / 0.42));
  const step = (height - 0.6) / plates;
  const solids: Solid[] = [
    box([-width / 2, -height / 2, 0], [width / 2, -height / 2 + 0.3, depth], METAL.brass),
    box([-width / 2, height / 2 - 0.3, 0], [width / 2, height / 2, depth], METAL.brass),
    ...mirrored(box([width / 2 - 0.2, -height / 2, 0], [width / 2, height / 2, depth], METAL.brass)),
    box(
      [-width / 2 + 0.2, -height / 2 + 0.3, depth * 0.3],
      [width / 2 - 0.2, height / 2 - 0.3, depth * 0.7],
      METAL.black,
    ),
  ];
  return [
    ...piece(...solids),
    ...inRow(
      plates,
      [0, step, 0],
      piece(
        box(
          [-width / 2 + 0.2, -height / 2 + 0.35, 0.06],
          [width / 2 - 0.2, -height / 2 + 0.35 + step * 0.5, depth - 0.06],
          METAL.copper,
        ),
      ),
    ),
  ];
}
