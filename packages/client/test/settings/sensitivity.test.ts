import { describe, expect, it } from "vitest";

import {
  asInCounterStrike,
  isSensitivity,
  SENSITIVITY,
  SLIDER,
  sensitivityAt,
  sliderOf,
  usualSensitivity,
} from "#/settings/sensitivity.ts";

describe("the sensitivity of the mouse", () => {
  it("goes from the lowest to the highest along the slider, and never back", () => {
    const all = Array.from({ length: SLIDER.max + 1 }, (_, slider) => sensitivityAt(slider));
    expect(all[0]).toBe(SENSITIVITY.min);
    expect(all.at(-1)).toBe(SENSITIVITY.max);
    expect(all.every(isSensitivity)).toBe(true);
    expect(all.every((value, index) => value >= (all[index - 1] ?? 0))).toBe(true);
  });

  it("stays what it was when the slider is asked where it is", () => {
    for (const slider of [0, 40, 101, 154, SLIDER.max]) {
      expect(sensitivityAt(sliderOf(sensitivityAt(slider)))).toBeCloseTo(sensitivityAt(slider), 1);
    }
  });

  it("goes low enough for a mouse of 26,000 steps an inch to need a hand's width to turn around", () => {
    const inches = 360 / (asInCounterStrike(SENSITIVITY.min) * 0.022) / 26_000;
    expect(inches).toBeGreaterThan(8);
  });

  it("begins lower on Windows", () => {
    expect(usualSensitivity("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBeLessThan(
      usualSensitivity("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"),
    );
  });
});
