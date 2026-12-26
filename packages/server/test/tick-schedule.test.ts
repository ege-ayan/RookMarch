import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { describe, expect, it } from "vitest";

import { TickSchedule } from "../src/match/tick-schedule.ts";

describe("the tick schedule", () => {
  it("keeps the tick rate however irregular the timer is", () => {
    const schedule = new TickSchedule(1000);
    let now = 1000;
    let ticks = 0;
    for (const elapsed of Array.from({ length: 40 }, (_, turn) => [3, 41, 16, 40][turn % 4] ?? 0)) {
      now += elapsed;
      ticks += schedule.take(now);
    }
    expect(now).toBe(2000);
    expect(ticks).toBe(TICKS_PER_SECOND);
  });

  it("drops the ticks missed in a long stall and goes on at the normal rate", () => {
    const schedule = new TickSchedule(0);
    expect(schedule.take(10_000)).toBe(5);
    expect(schedule.take(10_000)).toBe(0);
    expect(schedule.take(10_051)).toBe(3);
  });
});
