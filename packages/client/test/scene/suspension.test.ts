import { describe, expect, it } from "vitest";

import { Suspension } from "#/scene/tanks/suspension.ts";

const FRAME = 1 / 60;

function driven(driving: { speed: number; turn: number }, seconds: number, springs = new Suspension()): Suspension {
  for (let passed = 0; passed < seconds; passed += FRAME) {
    springs.advance(driving, FRAME);
  }
  return springs;
}

describe("the springs of a tank", () => {
  it("lift its nose when it drives off, and dip it when it stops", () => {
    expect(driven({ speed: 8, turn: 0 }, 0.2).pitch).toBeGreaterThan(0.01);
    const rolling = driven({ speed: 8, turn: 0 }, 4);
    expect(driven({ speed: 0, turn: 0 }, 0.2, rolling).pitch).toBeLessThan(-0.01);
  });

  it("come to rest", () => {
    const { pitch, roll, lift } = driven({ speed: 0, turn: 0 }, 5, driven({ speed: 8, turn: 0.5 }, 1));
    for (const left of [pitch, roll, lift]) {
      expect(Math.abs(left)).toBeLessThan(1e-3);
    }
  });

  it("let the tracks run against each other when it turns on the spot", () => {
    const { rolled } = driven({ speed: 0, turn: 1 }, 1);
    expect(rolled.right).toBeGreaterThan(1);
    expect(rolled.left).toBeCloseTo(-rolled.right);
  });

  it("throw it back from a shot ahead", () => {
    const springs = new Suspension();
    springs.fire(1, 0);
    expect(driven({ speed: 0, turn: 0 }, 0.1, springs).pitch).toBeGreaterThan(0.01);
  });
});
