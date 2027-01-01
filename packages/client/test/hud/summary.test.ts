import { Medal } from "@rookmarch/shared/honours";
import { expect, test } from "vitest";

import { ordinal, rarestOf } from "#/hud/summary.tsx";

test("the best moment is the rarest medal, and the last one among equals", () => {
  expect(rarestOf([Medal.headshot, Medal.pentaKill, Medal.doubleKill])).toBe(Medal.pentaKill);
  expect(rarestOf([Medal.tripleKill, Medal.rampage, Medal.headshot])).toBe(Medal.rampage);
});

test("places are told as people say them", () => {
  expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal)).toEqual([
    "1st",
    "2nd",
    "3rd",
    "4th",
    "11th",
    "12th",
    "13th",
    "21st",
    "22nd",
  ]);
});
