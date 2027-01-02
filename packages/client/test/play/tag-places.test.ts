import { expect, test } from "vitest";

import { type Box, raisedTags } from "#/play/tag-places.ts";

const ROW = 20;

test("tags that are apart stay where they are", () => {
  const raised = raisedTags([tag(1, 0, 100), tag(2, 200, 100)], []);
  expect([...raised.values()]).toEqual([0, 0]);
});

test("tags at the same place stand above each other, in the same order whatever order they come in", () => {
  const tags = [tag(1, 0, 100), tag(2, 10, 102), tag(3, 20, 98)];
  const raised = raisedTags(tags, []);
  expect(raised).toEqual(raisedTags(tags.toReversed(), []));
  expect(raised.get(1)).toBe(0);
  const tops = tags.map(({ id, box }) => box.top - (raised.get(id) ?? 0)).toSorted((one, other) => one - other);
  for (const [index, top] of tops.slice(1).entries()) {
    expect(top - (tops[index] ?? 0)).toBeGreaterThanOrEqual(ROW);
  }
});

test("a name goes above what is written there, and the sign of a thing is left out", () => {
  const written: Box = { left: 0, top: 100, width: 300, height: 30 };
  const raised = raisedTags([tag(1, 0, 110), { ...tag(-5, 100, 110), isMinor: true }], [written]);
  expect(raised.get(1)).toBeGreaterThanOrEqual(30);
  expect(raised.get(-5)).toBeNull();
});

test("a tag for which there is no room near its place is left out", () => {
  const written: Box = { left: 0, top: 0, width: 300, height: 300 };
  expect(raisedTags([tag(1, 0, 200)], [written]).get(1)).toBeNull();
});

test("people go before things", () => {
  const raised = raisedTags([tag(-700, 0, 100), tag(4, 0, 100)], []);
  expect(raised.get(4)).toBe(0);
  expect(raised.get(-700)).toBeGreaterThan(0);
});

function tag(id: number, left: number, top: number): { id: number; box: Box; isMinor: boolean } {
  return { id, box: { left, top, width: 80, height: ROW }, isMinor: false };
}
