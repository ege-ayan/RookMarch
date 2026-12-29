import { describe, expect, it } from "vitest";

import { cutIntoPages, enteredBy, joined, type Patch, squareAround } from "#/scene/sun/patches.ts";

const SIZE = 16;

/** Which pixels of the picture are drawn, and how often. */
function draw(pixels: Map<string, string>, patches: readonly Patch[]): number {
  let drawn = 0;
  for (const { left, bottom, right, top } of patches.flatMap((patch) => cutIntoPages(patch, SIZE))) {
    expect(Math.floor(left / SIZE)).toBe(Math.floor((right - 1) / SIZE));
    expect(Math.floor(bottom / SIZE)).toBe(Math.floor((top - 1) / SIZE));
    for (let x = left; x < right; x += 1) {
      for (let y = bottom; y < top; y += 1) {
        pixels.set(`${x & (SIZE - 1)} ${y & (SIZE - 1)}`, `${x} ${y}`);
        drawn += 1;
      }
    }
  }
  return drawn;
}

describe("the map of shadows", () => {
  it("has all of the square around the eyes after each step, and draws only what is new", () => {
    const pixels = new Map<string, string>();
    let before: Patch | null = null;
    for (const [x, y, drawn] of [
      [3, -5, SIZE * SIZE],
      [6, -5, 3 * SIZE],
      [4, 1, 2 * 10 + 6 * SIZE],
      [4, 1, 0],
      [-40, 70, SIZE * SIZE],
    ] as const) {
      const square = squareAround(x, y, SIZE);
      expect(draw(pixels, enteredBy(square, before))).toBe(drawn);
      const wanted = new Map<string, string>();
      draw(wanted, [square]);
      expect(pixels).toEqual(wanted);
      before = square;
    }
  });

  it("draws neighbours together, and others apart", () => {
    const one = { left: 0, bottom: 0, right: 10, top: 10 };
    const beside = { left: 6, bottom: 1, right: 16, top: 11 };
    const far = { left: 100, bottom: 0, right: 110, top: 10 };
    expect(joined([one, far, beside])).toEqual([far, { left: 0, bottom: 0, right: 16, top: 11 }]);
  });
});
