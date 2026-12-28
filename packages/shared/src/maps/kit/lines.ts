import type { FlatPlace } from "../game-map.ts";

/** Shapes on the ground, for hills and for what covers them. All places and distances are in metres. */

/** The nearest place on a line: how far away it is, and where along the line, in places from its start. */
export type Nearest = { away: number; along: number };

export type Line = {
  places: readonly FlatPlace[];
  /** How far away its nearest place is. */
  away: (x: number, z: number) => number;
  nearest: (x: number, z: number) => Nearest;
  /** Whether anything within so many metres of a place can belong to the line. */
  isNear: (x: number, z: number, metres: number) => boolean;
};

/** From place to place in straight stretches. A single place is a line too. */
export function lineOf(places: readonly FlatPlace[]): Line {
  // Every block of the ground asks for this, so without anything that has to be collected afterwards.
  const [startX, startZ, wayX, wayZ, squares] = [0, 1, 2, 3, 4].map(() => new Float64Array(places.length));
  for (const [index, from] of places.entries()) {
    const to = places[index + 1] ?? from;
    startX?.set([from[0]], index);
    startZ?.set([from[1]], index);
    wayX?.set([to[0] - from[0]], index);
    wayZ?.set([to[1] - from[1]], index);
    squares?.set([(to[0] - from[0]) ** 2 + (to[1] - from[1]) ** 2], index);
  }
  let along = 0;
  const away = (x: number, z: number): number => {
    let best = Number.POSITIVE_INFINITY;
    for (let index = 0; index < places.length; index += 1) {
      const [restX, restZ] = [x - (startX?.[index] ?? 0), z - (startZ?.[index] ?? 0)];
      const [stepX, stepZ, length] = [wayX?.[index] ?? 0, wayZ?.[index] ?? 0, squares?.[index] ?? 0];
      const share = length === 0 ? 0 : Math.min(1, Math.max(0, (restX * stepX + restZ * stepZ) / length));
      const square = (restX - stepX * share) ** 2 + (restZ - stepZ * share) ** 2;
      if (square < best) {
        best = square;
        along = index + share;
      }
    }
    return Math.sqrt(best);
  };
  return {
    places,
    away,
    nearest: (x, z) => ({ away: away(x, z), along }),
    isNear: (x, z, metres) => away(x, z) <= metres,
  };
}

/** How far outside of a rectangle a place is, 0 within it. */
export function outside([x, z, east, south]: Rect, placeX: number, placeZ: number): number {
  return Math.hypot(Math.max(x - placeX, 0, placeX - x - east), Math.max(z - placeZ, 0, placeZ - z - south));
}

/** In metres: the north-western corner, and how far it reaches east and south. */
export type Rect = readonly [x: number, z: number, east: number, south: number];

/** Something that matters only near a part of the map. */
export type Nearby<Kind> = Kind & { isNear: (x: number, z: number, metres: number) => boolean };

/** Finds what matters at a place without looking at all of it. */
const CELL_METRES = 16;

export function finder<Kind>(things: readonly Nearby<Kind>[]): (x: number, z: number) => readonly Nearby<Kind>[] {
  const cells = new Map<number, readonly Nearby<Kind>[]>();
  return (x, z) => {
    const [column, row] = [Math.floor(x / CELL_METRES), Math.floor(z / CELL_METRES)];
    const key = column + 4096 + (row + 4096) * 8192;
    const known = cells.get(key);
    if (known !== undefined) {
      return known;
    }
    const [middleX, middleZ] = [(column + 0.5) * CELL_METRES, (row + 0.5) * CELL_METRES];
    const near = things.filter((thing) => thing.isNear(middleX, middleZ, CELL_METRES * Math.SQRT1_2));
    cells.set(key, near);
    return near;
  };
}
