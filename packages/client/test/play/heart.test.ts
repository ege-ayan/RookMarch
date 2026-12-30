import { describe, expect, it } from "vitest";

import { Heart } from "#/play/heart.ts";

const FRAME = 1 / 60;

/** How often it beats in ten seconds. */
function beats(health: number | null): number {
  const heart = new Heart();
  return Array.from({ length: 600 }, () => heart.advance(health, FRAME)).filter((beat) => beat !== null).length;
}

describe("the heart of a player", () => {
  it("is heard only by whoever is about to die, and faster the nearer that is", () => {
    expect(beats(100)).toBe(0);
    expect(beats(45)).toBe(0);
    expect(beats(25)).toBeGreaterThan(5);
    expect(beats(3)).toBeGreaterThan(beats(25));
  });

  it("is still for the dead and for whoever has no health to lose", () => {
    expect(beats(0)).toBe(0);
    expect(beats(null)).toBe(0);
  });
});
