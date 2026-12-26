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

  it("tells how long to wait for the next tick", () => {
    const schedule = new TickSchedule(1000);
    expect(schedule.untilNext(1000)).toBeCloseTo(1000 / 60, 5);
    expect(schedule.untilNext(1010)).toBeCloseTo(1000 / 60 - 10, 5);
    expect(schedule.untilNext(1050)).toBe(0);
    schedule.take(1050);
    expect(schedule.untilNext(1050)).toBeCloseTo(1000 / 60, 5);
  });

  it("tells how late ticks ran", () => {
    const schedule = new TickSchedule(0);
    for (let tick = 1; tick <= 100; tick += 1) {
      schedule.take(tick * 50 + (tick === 100 ? 20 : 2));
    }
    const { median, worst } = schedule.lateness.report();
    // Each call catches up three ticks, the first of which is 33 ms older than the last.
    expect(median).toBeCloseTo(2 + 1000 / 60, 0);
    expect(worst).toBeCloseTo(20 + 2000 / 60, 0);
  });

  it("catches up after a stall of a quarter of a second", () => {
    const schedule = new TickSchedule(0);
    expect(schedule.take(250) + schedule.take(1000 - 500)).toBe(30);
  });

  it("drops the ticks missed in a long stall and goes on at the normal rate", () => {
    const schedule = new TickSchedule(0);
    expect(schedule.take(10_000)).toBe(15);
    expect(schedule.take(10_000)).toBe(0);
    expect(schedule.take(10_051)).toBe(3);
  });
});
