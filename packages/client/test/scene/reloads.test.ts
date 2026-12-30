import { ARSENAL, HAND_WEAPONS } from "@rookmarch/shared/combat/arsenal";
import { describe, expect, it } from "vitest";

import { blowOf, workOf } from "#/scene/weapons/blows.ts";
import { Countdown } from "#/scene/weapons/countdown.ts";
import { gripsOf } from "#/scene/weapons/holds.ts";
import type { Move } from "#/scene/weapons/move.ts";
import { reloadOf } from "#/scene/weapons/reloads.ts";
import { spotAt, type Track } from "#/scene/weapons/track.ts";

const MOVES: Move[] = HAND_WEAPONS.flatMap((weapon) => [
  ...(ARSENAL[weapon].isBlade ? [] : [reloadOf(weapon)]),
  ...(ARSENAL[weapon].isBlade
    ? [0, 1, 2].flatMap((count) => [true, false].map((is) => blowOf(weapon, count, is)))
    : []),
  workOf(weapon) ?? [],
]).flat();

function tracksOf({ shift, turn, left, right, magazine, bolt, hinged }: Move): Track[] {
  return [shift, turn, left, right, magazine, bolt, hinged].filter((track) => track !== undefined);
}

describe("the movements of the hands", () => {
  it("go through their places in order", () => {
    for (const track of MOVES.flatMap(tracksOf)) {
      const shares = track.map(([share]) => share);
      expect(shares).toEqual(shares.toSorted((one, other) => one - other));
      expect(Math.min(...shares)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...shares)).toBeLessThanOrEqual(1);
    }
  });

  it("end with every part of the weapon where it was", () => {
    const parts = MOVES.flatMap(({ shift, turn, magazine, bolt, hinged }) => [shift, turn, magazine, bolt, hinged]);
    for (const track of parts.filter((part) => part !== undefined)) {
      expect(spotAt(track, 1)).toEqual([0, 0, 0]);
    }
  });

  it("leave both hands on a loaded weapon", () => {
    for (const weapon of HAND_WEAPONS.filter((one) => !ARSENAL[one].isBlade)) {
      const { left, right } = reloadOf(weapon);
      const grips = gripsOf(weapon);
      expect(left === undefined ? grips.left : spotAt(left, 1)).toEqual(grips.left ?? grips.right);
      expect(right === undefined ? grips.right : spotAt(right, 1)).toEqual(grips.right);
    }
  });
});

describe("a countdown", () => {
  it("runs smoothly between two ticks, and never back", () => {
    const countdown = new Countdown();
    expect(countdown.advance(60, 0)).toBe(0);
    const shares = Array.from({ length: 140 }, (_, frame) => {
      const ticks = Math.ceil(60 - (frame + 1) * (60 / 144));
      return countdown.advance(ticks, 1 / 144) ?? 1;
    });
    const steps = shares.slice(1).map((share, index) => share - (shares[index] ?? 0));
    expect(Math.min(...steps)).toBeGreaterThan(0);
    expect(Math.max(...steps)).toBeLessThan(0.02);
    expect(countdown.advance(0, 1 / 144)).toBeNull();
  });

  it("does not start again when the server puts it right", () => {
    const countdown = new Countdown();
    countdown.advance(60, 0, 60);
    expect(countdown.advance(30, 0.5, 60)).toBeCloseTo(0.5, 1);
    // The server is behind by a few ticks.
    expect(countdown.advance(36, 1 / 60, 60)).toBeCloseTo(0.4, 1);
  });
});
