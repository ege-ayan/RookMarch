import type { Position } from "@rookmarch/shared/movement/collision";
import { describe, expect, it } from "vitest";

import { type Bather, Ripples } from "#/play/ripples.ts";

const FRAME = 1 / 60;

function bather(feet: Position, isSwimming: boolean): Bather {
  return { id: 1, feet, isSwimming, isCrouched: false, isAlive: true };
}

describe("the water around a swimmer", () => {
  it("splashes once when they jump in", () => {
    const ripples = new Ripples();
    expect(ripples.advance([bather([50, 21, 50], false)], FRAME).splashes).toEqual([]);
    expect(ripples.advance([bather([50, 20, 50], true)], FRAME).splashes).toMatchObject([{ strength: 1 }]);
    expect(ripples.advance([bather([50, 20, 50], true)], FRAME).splashes).toEqual([]);
  });

  it("is quiet around whoever floats, and makes waves around whoever swims", () => {
    const strokesAt = (speed: number): number => {
      const ripples = new Ripples();
      return Array.from({ length: 240 }, (_, frame) => {
        const { splashes } = ripples.advance([bather([50 + frame * FRAME * speed, 20, 50], true)], FRAME);
        return splashes.length;
      }).reduce((sum, count) => sum + count, 0);
    };
    expect(strokesAt(0)).toBe(0);
    expect(strokesAt(2.3)).toBeGreaterThan(2);
  });

  it("says nothing about somebody who was not there before", () => {
    expect(new Ripples().advance([bather([50, 20, 50], true)], FRAME)).toEqual({ bursts: [], splashes: [] });
  });
});
