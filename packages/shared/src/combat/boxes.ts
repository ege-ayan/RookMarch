import type { Position } from "../movement/collision.ts";

/** Corners of a box that faces along -z. */
export type HitBox = { from: Position; to: Position };

export const BoxFace = { front: 0, back: 1, other: 2 } as const;
export type BoxFace = (typeof BoxFace)[keyof typeof BoxFace];

type Axis = 0 | 1 | 2;

/** `share` is how much of the line lies before the box, from 0 to 1. The face that it meets lies across `axis`. */
export type BoxEntry = { share: number; face: BoxFace; axis: Axis };

/** Where a line enters a box, or null when it misses. */
export function entryInto(box: HitBox, start: Position, end: Position): BoxEntry | null {
  let [enters, leaves] = [0, 1];
  let face: BoxFace = BoxFace.other;
  let across: Axis = 1;
  for (const axis of [0, 1, 2] as const) {
    const way = end[axis] - start[axis];
    // Along a side the shares are infinite, or not a number exactly on it, which misses.
    const one = (box.from[axis] - start[axis]) / way;
    const other = (box.to[axis] - start[axis]) / way;
    const nearest = Math.min(one, other);
    if (nearest > enters) {
      face = faceOf(axis, way);
      across = axis;
    }
    enters = Math.max(enters, nearest);
    leaves = Math.min(leaves, Math.max(one, other));
  }
  return enters <= leaves ? { share: enters, face, axis: across } : null;
}

/** The same box with so many metres more on every side. */
export function grown({ from, to }: HitBox, metres: number): HitBox {
  return {
    from: [from[0] - metres, from[1] - metres, from[2] - metres],
    to: [to[0] + metres, to[1] + metres, to[2] + metres],
  };
}

function faceOf(axis: Axis, way: number): BoxFace {
  if (axis !== 2) {
    return BoxFace.other;
  }
  return way > 0 ? BoxFace.front : BoxFace.back;
}
