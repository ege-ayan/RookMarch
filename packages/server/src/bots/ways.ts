import { joined, parted } from "@rookmarch/shared/world/parts";

import { UNREACHABLE } from "./search.ts";
import { CELL_COUNT, COLUMNS } from "./walk-grid.ts";

/** Distances are kept modulo this. Neighbours are never so far apart that it matters. */
const MODULUS = 255;
const NO_WAY = 255;
/** Whole distances are kept for squares of so many cells, within which they hardly ever differ by `MODULUS`. */
const SQUARE = 4;
const SQUARES = COLUMNS / SQUARE;
/** Those are rounded down to a multiple of this, which leaves a file next to nothing to say about them. */
const ROUNDING = 16;

/** How far every cell is from one goal, in half of the memory that the search takes. */
export class Ways {
  readonly #steps: Uint8Array;
  /** Of the nearest cell in each square, rounded down. */
  readonly #distances: Uint16Array;

  private constructor(steps: Uint8Array, distances: Uint16Array) {
    this.#steps = steps;
    this.#distances = distances;
  }

  /** `distances` are those that a search has found, by cells. */
  static from(distances: Uint16Array): Ways {
    const squares = new Uint16Array(distances.length / SQUARE ** 2).fill(UNREACHABLE);
    const ways = new Ways(new Uint8Array(distances.length), squares);
    // Row by row, as working out the square of every single cell takes several times as long.
    for (let start = 0; start < distances.length; start += COLUMNS) {
      ways.#takeRow(distances, start, squareOf(start));
    }
    return ways;
  }

  /** For a file, in a form that can be compressed to a tenth. */
  save(): Uint8Array<ArrayBuffer> {
    const { buffer, byteOffset, byteLength } = this.#distances;
    return joined([surprisesIn(this.#steps), new Uint8Array(buffer, byteOffset, byteLength)]);
  }

  static load(bytes: Uint8Array): Ways {
    const [surprises, distances] = parted(bytes);
    if (surprises?.length !== CELL_COUNT || distances === undefined) {
      throw new RangeError("These are no saved ways.");
    }
    return new Ways(stepsFrom(surprises), new Uint16Array(new Uint8Array(distances).buffer));
  }

  /** `start` is the first cell of a row, and `square` the one that it lies in. */
  #takeRow(distances: Uint16Array, start: number, square: number): void {
    const [steps, nearest] = [this.#steps, this.#distances];
    for (let column = 0; column < COLUMNS; column += 1) {
      const distance = distances[start + column] ?? UNREACHABLE;
      if (distance === UNREACHABLE) {
        steps[start + column] = NO_WAY;
        continue;
      }
      steps[start + column] = distance % MODULUS;
      const around = square + Math.floor(column / SQUARE);
      if (distance < (nearest[around] ?? 0)) {
        nearest[around] = distance - (distance % ROUNDING);
      }
    }
  }

  leadsFrom(cell: number): boolean {
    return (this.#steps[cell] ?? NO_WAY) !== NO_WAY;
  }

  /** Steps to the goal, null where there is no way. */
  distance(cell: number): number | null {
    if (!this.leadsFrom(cell)) {
      return null;
    }
    const nearest = this.#distances[squareOf(cell)] ?? 0;
    return nearest + (((this.#steps[cell] ?? 0) - (nearest % MODULUS) + MODULUS) % MODULUS);
  }

  /** How many steps nearer to the goal one cell is than another close to it. */
  gain(from: number, to: number): number {
    const steps = ((this.#steps[from] ?? 0) - (this.#steps[to] ?? 0) + MODULUS) % MODULUS;
    return steps > MODULUS / 2 ? steps - MODULUS : steps;
  }

  /** The one of a few cells close to each other from which the way is shortest. */
  nearest(cells: readonly number[]): number | null {
    let best: number | null = null;
    for (const cell of cells) {
      if (this.leadsFrom(cell) && (best === null || this.gain(best, cell) > 0)) {
        best = cell;
      }
    }
    return best;
  }
}

function squareOf(cell: number): number {
  const column = cell % COLUMNS;
  return Math.floor(column / SQUARE) + Math.floor((cell - column) / COLUMNS / SQUARE) * SQUARES;
}

/**
 * What is unexpected in the steps from each cell, given those of the cells to its west and north. Over open ground that
 * is nothing, so that next to nothing has to be written down.
 */
function surprisesIn(steps: Uint8Array): Uint8Array {
  const surprises = new Uint8Array(steps.length).fill(NO_WAY);
  // Of the last row, where a cell without a way passes on what lies north of it.
  const row = new Uint8Array(COLUMNS);
  for (let start = 0; start < steps.length; start += COLUMNS) {
    let west = row[0] ?? 0;
    let northWest = west;
    for (let column = 0; column < COLUMNS; column += 1) {
      const north = row[column] ?? 0;
      const own = steps[start + column] ?? NO_WAY;
      if (own !== NO_WAY) {
        surprises[start + column] = (own - west - north + northWest + 2 * MODULUS) % MODULUS;
      }
      west = own === NO_WAY ? north : own;
      northWest = north;
      row[column] = west;
    }
  }
  return surprises;
}

/** Undoes `surprisesIn`. */
function stepsFrom(surprises: Uint8Array): Uint8Array {
  const steps = new Uint8Array(surprises.length).fill(NO_WAY);
  const row = new Uint8Array(COLUMNS);
  for (let start = 0; start < steps.length; start += COLUMNS) {
    readRow(surprises.subarray(start, start + COLUMNS), row, steps.subarray(start, start + COLUMNS));
  }
  return steps;
}

/** `row` is that of `surprisesIn`. */
function readRow(surprises: Uint8Array, row: Uint8Array, steps: Uint8Array): void {
  let west = row[0] ?? 0;
  let northWest = west;
  for (let column = 0; column < COLUMNS; column += 1) {
    const north = row[column] ?? 0;
    const surprise = surprises[column] ?? NO_WAY;
    if (surprise === NO_WAY) {
      west = north;
    } else {
      west = (west + north - northWest + surprise + MODULUS) % MODULUS;
      steps[column] = west;
    }
    northWest = north;
    row[column] = west;
  }
}
