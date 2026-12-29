import type { Box3 } from "three";

/** Numbered like the directions of faces: +x, -x, +y, -y, +z, -z. */
const [EAST, WEST, UP, DOWN, SOUTH, NORTH] = [0, 1, 2, 3, 4, 5];

/**
 * The order in which a tile has its faces, by where they look. Some come twice, so that whatever is seen from one
 * side, and whatever is turned away from the sun, lies in one piece and is drawn in one go.
 */
export const RUNS: readonly number[] = [EAST, UP, DOWN, SOUTH, WEST, DOWN, NORTH, UP, EAST];
/** From here on each direction comes once. */
export const FIRST_OF_ALL = 3;

/** Several directions, as the sum of a bit for each. */
type Directions = number;

/** What the sun does not reach. It stands high in the south-east. */
export const SHADED: Directions = bitOf(WEST) | bitOf(DOWN) | bitOf(NORTH);

/** The fewest runs in a row that have all of these directions, for each set of them. */
const SHORTEST = Array.from({ length: 1 << 6 }, (_, directions) => shortestWith(directions));

/** Where faces of a box may look that are seen from a place. */
export function directionsTowards([x, y, z]: readonly [number, number, number], { min, max }: Box3): Directions {
  return (
    (x > min.x ? bitOf(EAST) : 0) |
    (x < max.x ? bitOf(WEST) : 0) |
    (y > min.y ? bitOf(UP) : 0) |
    (y < max.y ? bitOf(DOWN) : 0) |
    (z > min.z ? bitOf(SOUTH) : 0) |
    (z < max.z ? bitOf(NORTH) : 0)
  );
}

/** The first of the runs that have all of these directions, and the one after the last. */
export function runsWith(directions: Directions): readonly [first: number, end: number] {
  return SHORTEST[directions] ?? [FIRST_OF_ALL, RUNS.length];
}

function shortestWith(directions: Directions): readonly [first: number, end: number] {
  for (let length = 0; length < RUNS.length; length += 1) {
    for (let first = 0; first + length <= RUNS.length; first += 1) {
      const all = RUNS.slice(first, first + length).reduce((bits, direction) => bits | bitOf(direction), 0);
      if ((all & directions) === directions) {
        return [first, first + length];
      }
    }
  }
  return [FIRST_OF_ALL, RUNS.length];
}

function bitOf(direction: number): Directions {
  return 1 << direction;
}
