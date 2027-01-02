import { Difficulty } from "@rookmarch/shared/room-plan";
import { expect, test } from "vitest";

import { commonDifficulty, NO_REQUEST } from "#/room/bot-difficulty.ts";

const { regular, veteran, ace } = Difficulty;

const bots = (...difficulties: Difficulty[]): { id: number; difficulty: Difficulty }[] =>
  difficulties.map((difficulty, id) => ({ id, difficulty }));

test("bots are as good as the last request until there are any", () => {
  expect(commonDifficulty([], NO_REQUEST)).toBe(regular);
  expect(commonDifficulty([], { difficulty: ace, ids: [] })).toBe(ace);
});

test("a request counts from the start, also while only some bots have followed it", () => {
  const request = { difficulty: ace, ids: [0, 1] };
  expect(commonDifficulty(bots(regular, regular), request)).toBe(ace);
  expect(commonDifficulty(bots(ace, regular), request)).toBe(ace);
  expect(commonDifficulty(bots(ace, ace), request)).toBe(ace);
});

test("bots that were set up one by one have nothing in common, unless they are alike", () => {
  const request = { difficulty: ace, ids: [] };
  expect(commonDifficulty(bots(ace, veteran), request)).toBeNull();
  expect(commonDifficulty(bots(veteran, veteran), request)).toBe(veteran);
});
