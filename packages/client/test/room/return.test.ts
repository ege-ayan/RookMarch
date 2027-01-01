import { CloseCode } from "@rookmarch/shared/protocol/close-code";
import { describe, expect, it } from "vitest";

import { ABSENCE, secondsToLeave } from "#/room/absence.tsx";
import { Attempts, isAccident } from "#/room/return.ts";

const BROKEN = 1006;

describe("a connection that ends", () => {
  it("is an accident unless the server says why", () => {
    expect(isAccident(BROKEN)).toBe(true);
    expect(Object.values(CloseCode).some(isAccident)).toBe(false);
  });

  it("is tried again with longer and longer waits, and then no more", () => {
    const attempts = new Attempts();
    const waits: number[] = [];
    let now = 0;
    for (let wait = attempts.next(now); wait !== null; wait = attempts.next(now)) {
      waits.push(wait);
      now += wait;
    }
    expect(waits.length).toBeGreaterThan(4);
    expect(waits).toEqual(waits.toSorted((one, other) => one - other));
  });

  it("is tried again from the beginning after a while without trouble", () => {
    const attempts = new Attempts();
    const first = attempts.next(0);
    attempts.next(100);
    expect(attempts.next(60_000)).toBe(first);
  });
});

describe("somebody who is away", () => {
  it("is warned before they have to leave", () => {
    expect(secondsToLeave(ABSENCE.asked - 1)).toBeNull();
    expect(secondsToLeave(ABSENCE.asked)).toBe(ABSENCE.over - ABSENCE.asked);
    expect(secondsToLeave(ABSENCE.over + 60)).toBe(0);
  });
});
