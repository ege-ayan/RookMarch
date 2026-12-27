import { describe, expect, it } from "vitest";

import { commonHealth, mostAtOnce, paceShares, waveSize } from "#/night/waves.ts";

describe("a wave", () => {
  it("is as large, as strong and as fast as in the plan", () => {
    expect([1, 5, 10, 20].map((wave) => waveSize(wave, 1))).toEqual([11, 27, 50, 112]);
    expect([1, 5, 10, 20].map((wave) => commonHealth(wave))).toEqual([100, 160, 235, 421]);
    expect(mostAtOnce(1, 1)).toBe(13);
    expect(mostAtOnce(20, 4)).toBe(64);
    expect(paceShares(1)).toEqual({ sprinters: 0, joggers: 0 });
    expect(paceShares(20).sprinters + paceShares(20).joggers).toBeCloseTo(0.9);
  });
});
