import { UNREACHABLE } from "./search.ts";
import { COLUMNS } from "./walk-grid.ts";

/** Distances are kept modulo this. Neighbours are never so far apart that it matters. */
const MODULUS = 255;
const NO_WAY = 255;
/** Whole distances are kept for squares of so many cells. */
const SQUARE = 4;
const SQUARES = COLUMNS / SQUARE;

/** How far every cell is from one goal, in half of the memory that the search takes. */
export class Ways {
  readonly #steps: Uint8Array;
  /** Of the nearest cell in each square. */
  readonly #distances: Uint16Array;

  constructor(distances: Uint16Array) {
    this.#steps = new Uint8Array(distances.length);
    this.#distances = new Uint16Array(distances.length / SQUARE ** 2).fill(UNREACHABLE);
    // Row by row, as working out the square of every single cell takes several times as long.
    for (let start = 0; start < distances.length; start += COLUMNS) {
      this.#takeRow(distances, start, squareOf(start));
    }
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
        nearest[around] = distance;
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
