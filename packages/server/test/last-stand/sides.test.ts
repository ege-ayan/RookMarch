import { BEARINGS, Bearing } from "@rookmarch/shared/last-stand/bearing";
import { expect, it } from "vitest";

import { drawSides } from "#/last-stand/sides.ts";

it("there are as many sides as a rush asks for, apart from each other", () => {
  for (const count of [1, 2, 3, 4]) {
    for (let draw = 0; draw < 50; draw += 1) {
      const sides = drawSides(count, [], Math.random);
      expect(sides).toHaveLength(count);
      for (const side of sides) {
        const next = BEARINGS[(side + 1) % BEARINGS.length] ?? Bearing.north;
        expect(sides).not.toContain(next);
      }
    }
  }
});

it("another side comes after the last one", () => {
  for (let draw = 0; draw < 50; draw += 1) {
    expect(drawSides(1, [Bearing.east], Math.random)).not.toContain(Bearing.east);
  }
});
