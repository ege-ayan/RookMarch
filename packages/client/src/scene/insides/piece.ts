import { type BufferGeometry, Matrix4, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { modelGeometry, type Solid } from "../solid/box-model.ts";
import { Axis } from "../solid/loft.ts";

type Spot = readonly [x: number, y: number, z: number];

/** Solids that were put together first, and moved and turned afterwards. */
export type Piece = { solids: readonly Solid[]; placed: Matrix4 };

const AXES: Readonly<Record<Axis, Vector3>> = {
  [Axis.x]: new Vector3(1, 0, 0),
  [Axis.y]: new Vector3(0, 1, 0),
  [Axis.z]: new Vector3(0, 0, 1),
};

export function piece(...solids: readonly Solid[]): Piece[] {
  return [{ solids, placed: new Matrix4() }];
}

export function moved(by: Spot, pieces: readonly Piece[]): Piece[] {
  return after(new Matrix4().makeTranslation(...by), pieces);
}

/** Turned about an axis through the middle, in degrees. */
export function turned(axis: Axis, degrees: number, pieces: readonly Piece[]): Piece[] {
  return after(new Matrix4().makeRotationAxis(AXES[axis], (degrees * Math.PI) / 180), pieces);
}

export function sized(size: number | Spot, pieces: readonly Piece[]): Piece[] {
  const [x, y, z] = typeof size === "number" ? [size, size, size] : size;
  return after(new Matrix4().makeScale(x, y, z), pieces);
}

/** The same thing so many times in a ring about an axis. */
export function around(count: number, axis: Axis, pieces: readonly Piece[], firstDegrees = 0): Piece[] {
  return Array.from({ length: count }, (_, index) => turned(axis, firstDegrees + (index / count) * 360, pieces)).flat();
}

/** The same thing so many times, each a step after the last. */
export function inRow(count: number, [x, y, z]: Spot, pieces: readonly Piece[]): Piece[] {
  return Array.from({ length: count }, (_, index) => moved([x * index, y * index, z * index], pieces)).flat();
}

/** On both sides. Whatever has a left and a right of its own keeps it. */
export function onBothSides(x: number, pieces: readonly Piece[]): Piece[] {
  return [-x, x].flatMap((aside) => moved([aside, 0, 0], pieces));
}

/** One mesh of all pieces, in their own units. */
export function pieceGeometry(pieces: readonly Piece[]): BufferGeometry {
  return mergeGeometries(pieces.map(({ solids, placed }) => modelGeometry(solids).applyMatrix4(placed)));
}

function after(placed: Matrix4, pieces: readonly Piece[]): Piece[] {
  return pieces.map((one) => ({ ...one, placed: placed.clone().multiply(one.placed) }));
}
