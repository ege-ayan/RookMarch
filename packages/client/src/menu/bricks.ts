import { Color, MathUtils } from "three";

import { type Cell, FIGURES, type Figure } from "./figures.ts";

type Place = readonly [x: number, y: number, z: number];

/** One brick as it is shown now, measured in bricks from the middle of the figure. */
export type Brick = {
  place: Place;
  /** 1 for one that is part of the figure, and less for one that only floats about. */
  size: number;
  /** How far it has turned around itself, in radians. */
  spin: number;
  color: Color;
};

type Flight = { from: Brick; cell: Cell | null; delay: number; age: number };

const FLIGHT_SECONDS = 0.62;
/** The last brick sets off so much later than the first. */
const WAVE_SECONDS = 0.32;
/** How far they come towards whoever looks, on their way. */
const SWING = { least: 2, more: 6 } as const;
/** What is left over floats around the figure like dust under a lamp. */
const DUST = { near: 9, wide: 11, deep: 7, size: 0.13, sizes: 0.2, turnsPerSecond: 0.03 } as const;
const DUST_COLOR = new Color("#d9a46a");
const FULL_TURN = Math.PI * 2;

/** The bricks behind the menu, which put themselves together to whatever is asked for. */
export class Bricks {
  #age = 0;
  #flights: readonly Flight[];

  /** Starts with a figure that stands already. */
  constructor(figure: Figure) {
    const count = Math.max(...Object.values(FIGURES).map((cells) => cells.length));
    this.#flights = Array.from({ length: count }, (_, index): Flight => {
      const cell = FIGURES[figure][index] ?? null;
      return { from: settled(cell, index, 0), cell, delay: 0, age: FLIGHT_SECONDS };
    });
  }

  /** Sends all of them on their way to another figure, the ones on the left first. */
  arrange(figure: Figure, isAtOnce: boolean): void {
    const cells = FIGURES[figure].toSorted(leftFirst);
    const order = this.shown()
      .map((from, index) => ({ from, index, isLoose: this.#flights[index]?.cell === null }))
      // Those of the figure before are nearer than the dust.
      .toSorted((one, other) => Number(one.isLoose) - Number(other.isLoose) || one.from.place[0] - other.from.place[0]);
    const flights = Array.from(this.#flights);
    for (const [rank, { from, index }] of order.entries()) {
      const delay = isAtOnce ? 0 : (rank / order.length) * WAVE_SECONDS;
      flights[index] = { from, cell: cells[rank] ?? null, delay, age: isAtOnce ? FLIGHT_SECONDS : 0 };
    }
    this.#flights = flights;
  }

  advance(seconds: number): void {
    this.#age += seconds;
    for (const flight of this.#flights) {
      flight.age += seconds;
    }
  }

  shown(): Brick[] {
    return this.#flights.map(({ from, cell, delay, age }, index): Brick => {
      const to = settled(cell, index, this.#age);
      const share = MathUtils.clamp((age - delay) / FLIGHT_SECONDS, 0, 1);
      if (share === 1) {
        return to;
      }
      const eased = share * share * (3 - 2 * share);
      const swing = Math.sin(share * Math.PI) * (SWING.least + SWING.more * chance(index, 5));
      return {
        place: [
          MathUtils.lerp(from.place[0], to.place[0], eased),
          MathUtils.lerp(from.place[1], to.place[1], eased),
          MathUtils.lerp(from.place[2], to.place[2], eased) + swing,
        ],
        size: MathUtils.lerp(from.size, to.size, eased),
        // A whole number of quarters, so that it lands as straight as it set off.
        spin: MathUtils.lerp(from.spin, to.spin + (Math.PI / 2) * (chance(index, 6) < 0.5 ? 1 : 2), eased),
        color: from.color.clone().lerp(to.color, eased),
      };
    });
  }
}

/** Where a brick is once it has arrived. */
function settled(cell: Cell | null, index: number, age: number): Brick {
  if (cell !== null) {
    return { place: [cell.x, cell.y, 0], size: 1, spin: 0, color: colorOf(cell) };
  }
  const turn = (chance(index, 1) + age * DUST.turnsPerSecond * (0.4 + chance(index, 2))) * FULL_TURN;
  const away = DUST.near + DUST.wide * chance(index, 3);
  return {
    place: [
      Math.cos(turn) * away,
      (chance(index, 4) - 0.5) * 2 * away * 0.8 + Math.sin(age * 0.5 + index) * 0.6,
      Math.sin(turn) * DUST.deep,
    ],
    size: DUST.size + DUST.sizes * chance(index, 5) ** 3,
    spin: age * (chance(index, 6) - 0.5) * 2,
    color: DUST_COLOR,
  };
}

const colors = new Map<string, Color>();

function colorOf({ color }: Cell): Color {
  const known = colors.get(color) ?? new Color(color);
  colors.set(color, known);
  return known;
}

function leftFirst(one: Cell, other: Cell): number {
  return one.x - other.x || one.y - other.y;
}

/** A number from 0 to 1 that is always the same for a brick and a question about it. */
export function chance(index: number, question: number): number {
  const wave = Math.sin(index * 127.1 + question * 311.7) * 43_758.5453;
  return wave - Math.floor(wave);
}
