import { describe, expect, it } from "vitest";

import { SteadyMouse } from "#/controls/steady-mouse.ts";

const FRAME = 16;

/** How far a mouse goes to the right that moves like this, one movement a frame. */
function followed(steps: readonly number[], pause = FRAME): number[] {
  const mouse = new SteadyMouse();
  mouse.follow({ right: 0, down: 0, at: 0 });
  return steps.map((right, index) => mouse.follow({ right, down: 0, at: (index + 1) * pause })?.right ?? 0);
}

describe("a steady mouse", () => {
  it("goes as far as it is moved", () => {
    expect(followed([3, 40, 120, 190, 60, -20])).toEqual([3, 40, 120, 190, 60, -20]);
  });

  it("does not follow a leap that nobody has made, nor the one back", () => {
    expect(followed([5, 640, 6, 5])).toEqual([5, 0, 6, 5]);
    expect(followed([5, 640, -640, 6])).toEqual([5, 0, 0, 6]);
  });

  it("loses nothing of a quick turn", () => {
    expect(followed([10, 400, 900, 300, 20])).toEqual([10, 0, 1300, 300, 20]);
  });

  it("does not wait for long to believe a leap", () => {
    expect(followed([10, 400, 300], 200)).toEqual([10, 0, 0]);
  });

  it("does not add to the view what it held back of the map", () => {
    const mouse = new SteadyMouse();
    mouse.lose();
    mouse.follow({ right: 0, down: 0, at: 0 });
    expect(mouse.follow({ right: 400, down: 0, at: FRAME })).toBeNull();
    mouse.turnToAnother();
    expect(mouse.follow({ right: 120, down: 0, at: 2 * FRAME })).toMatchObject({ right: 120 });
  });

  it("does not count the way to where it comes back", () => {
    const mouse = new SteadyMouse();
    mouse.follow({ right: 0, down: 0, at: 0 });
    mouse.lose();
    expect(mouse.follow({ right: 150, down: 90, at: FRAME })).toBeNull();
    expect(mouse.follow({ right: 4, down: 2, at: 2 * FRAME })).toMatchObject({ right: 4, down: 2 });
  });
});
