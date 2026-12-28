import { describe, expect, it } from "vitest";

import { Spring } from "#/scene/spring.ts";

function swung(seconds: number, framesPerSecond: number): number {
  const spring = new Spring(3, 0.4);
  spring.push(1);
  for (let frame = 0; frame < seconds * framesPerSecond; frame += 1) {
    spring.advance(0.5, 1 / framesPerSecond);
  }
  return spring.value;
}

describe("a spring", () => {
  it("comes to rest where it belongs", () => {
    expect(swung(5, 60)).toBeCloseTo(0.5);
  });

  it("swings alike at any frame rate", () => {
    expect(swung(0.2, 30)).toBeCloseTo(swung(0.2, 120), 1);
  });

  it("does not fly apart after a long pause", () => {
    const spring = new Spring(8, 0.2);
    spring.push(10);
    expect(Math.abs(spring.advance(0, 30))).toBeLessThan(1);
  });
});
