import { expect, test } from "vitest";

import { type Box, choiceWith, nextChoice, placeFor } from "#/picker/choices.ts";

/** Three in a row, and two in the row below. */
const CARDS: readonly Box[] = [
  [0, 0],
  [100, 0],
  [200, 0],
  [0, 60],
  [100, 60],
].map(([left = 0, top = 0]) => ({ left, top, width: 90, height: 50 }));

const WINDOW = { width: 800, height: 600 };

test("arrows go along a row and to the nearest card of the next", () => {
  expect(nextChoice("ArrowRight", 0, CARDS)).toBe(1);
  expect(nextChoice("ArrowLeft", 0, CARDS)).toBe(0);
  expect(nextChoice("ArrowDown", 1, CARDS)).toBe(4);
  expect(nextChoice("ArrowDown", 2, CARDS)).toBe(4);
  expect(nextChoice("ArrowUp", 3, CARDS)).toBe(0);
  expect(nextChoice("ArrowUp", 0, CARDS)).toBe(0);
  expect(nextChoice("End", 0, CARDS)).toBe(4);
  expect(nextChoice("Tab", 0, CARDS)).toBeNull();
});

test("the same letter again leads to the next name that begins with it", () => {
  const names = ["Berlin", "Mortain", "Trieste", "Bastion"];
  expect(choiceWith("b", 1, names)).toBe(3);
  expect(choiceWith("b", 3, names)).toBe(0);
  expect(choiceWith("x", 0, names)).toBeNull();
});

test("a panel opens where there is room for it, and never leaves the window", () => {
  const panel = { width: 300, height: 200 };
  expect(placeFor({ left: 20, top: 20, width: 100, height: 30 }, panel, WINDOW)).toEqual({
    left: 20,
    top: 54,
    height: 200,
  });
  expect(placeFor({ left: 700, top: 550, width: 100, height: 30 }, panel, WINDOW)).toEqual({
    left: 492,
    top: 346,
    height: 200,
  });
  // With too little room on both sides it is as high as the larger one.
  expect(placeFor({ left: 20, top: 250, width: 100, height: 30 }, { width: 300, height: 900 }, WINDOW).height).toBe(
    308,
  );
});
