import { describe, expect, it } from "vitest";

import { Bricks } from "#/menu/bricks.ts";
import { FIGURES, Figure } from "#/menu/figures.ts";

/** The places of all bricks that stand in the figure, from the left to the right. */
function standing(bricks: Bricks): string[] {
  return bricks
    .shown()
    .filter(({ size }) => size === 1)
    .map(({ place: [x, y] }) => `${x} ${y}`)
    .toSorted();
}

function placesOf(figure: Figure): string[] {
  return FIGURES[figure].map(({ x, y }) => `${x} ${y}`).toSorted();
}

describe("the bricks behind the menu", () => {
  it.each(Object.values(Figure))("put themselves together to a %s", (figure) => {
    const bricks = new Bricks(Figure.rook);
    bricks.arrange(figure, false);
    bricks.advance(2);
    expect(standing(bricks)).toEqual(placesOf(figure));
  });

  it("set off from where they are, even in the middle of a flight", () => {
    const bricks = new Bricks(Figure.rook);
    bricks.arrange(Figure.skull, false);
    bricks.advance(0.4);
    const before = bricks.shown().map(({ place }) => place);
    bricks.arrange(Figure.flag, false);
    for (const [index, { place }] of bricks.shown().entries()) {
      for (const axis of [0, 1, 2] as const) {
        expect(place[axis]).toBeCloseTo(before[index]?.[axis] ?? Number.NaN);
      }
    }
  });

  it("are there at once for whoever wants nothing to move", () => {
    const bricks = new Bricks(Figure.rook);
    bricks.arrange(Figure.gun, true);
    expect(standing(bricks)).toEqual(placesOf(Figure.gun));
  });
});
