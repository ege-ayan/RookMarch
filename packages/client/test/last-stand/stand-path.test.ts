import { expect, test } from "vitest";

import { StandPath } from "#/last-stand/stand-path.ts";

test("the path of a stand has each position once, and begins anew with the next stand", () => {
  const path = new StandPath();
  for (const [push, position] of [
    [1, 3],
    [1, 3],
    [2, 0],
    [3, 3],
  ] as const) {
    path.note({ push, position });
  }
  expect(path.positions).toEqual([3, 0, 3]);
  path.note({ push: 1, position: 5 });
  expect(path.positions).toEqual([5]);
});
