import { describe, expect, it } from "vitest";

import {
  clockAt,
  comesFor,
  commonHealth,
  DAWN_WAVE,
  FIRST_WAVES,
  heaviesOf,
  mostAtOnce,
  paceShares,
  specialCount,
  specialKinds,
  Twist,
  twistOf,
  waveSize,
} from "#/night/waves.ts";
import { BOSSES, HEAVIES, isBoss, SPECIALS, ZombieKind } from "#/night/zombie-kinds.ts";

const WAVES = Array.from({ length: DAWN_WAVE }, (_, index) => index + 1);

describe("a wave", () => {
  it("is as large and as strong as in the plan", () => {
    expect([1, 5, 10, 50, 100].map((wave) => waveSize(wave, 1))).toEqual([11, 24, 40, 69, 84]);
    expect([1, 5, 10, 50, 100].map((wave) => commonHealth(wave))).toEqual([100, 160, 235, 955, 1855]);
    expect(mostAtOnce(1, 1)).toBe(13);
    expect(mostAtOnce(100, 4)).toBe(64);
  });

  it("has only shamblers at first, and never more of the others than there are dead", () => {
    expect(paceShares(1)).toEqual({ sprinters: 0, joggers: 0, creepers: 0, trenchers: 0 });
    for (const wave of WAVES) {
      const shares = Object.values(paceShares(wave));
      expect(Math.min(...shares)).toBeGreaterThanOrEqual(0);
      expect(shares.reduce((sum, share) => sum + share)).toBeLessThanOrEqual(1.000_01);
    }
  });

  it("ends each hour with a great one of its own", () => {
    const great = WAVES.filter((wave) => wave % 10 === 0).map((wave) => heaviesOf(wave).filter(isBoss));
    expect(great).toEqual(BOSSES.map((boss) => [boss]));
    expect(heaviesOf(DAWN_WAVE)[0]).toBe(ZombieKind.miller);
  });

  it("brings every kind at some time in the night", () => {
    expect(new Set(WAVES.flatMap(heaviesOf))).toEqual(new Set(HEAVIES));
    expect(new Set(specialKinds(DAWN_WAVE, 2))).toEqual(new Set(SPECIALS));
    expect(specialKinds(FIRST_WAVES[ZombieKind.cinder], 1)[0]).toBe(ZombieKind.cinder);
    expect(specialCount(3, 4)).toBe(0);
    expect(specialCount(100, 1)).toBeLessThan(20);
  });

  it("brings nobody to someone alone whom only a friend can shoot off them", () => {
    expect(specialKinds(DAWN_WAVE, 1)).toEqual(specialKinds(DAWN_WAVE, 4).filter((kind) => kind !== ZombieKind.leaper));
    expect(comesFor(ZombieKind.leaper, 1)).toBe(false);
    expect(comesFor(ZombieKind.leaper, 2)).toBe(true);
  });

  it("is unlike the others every so often", () => {
    const twisted = WAVES.filter((wave) => twistOf(wave) !== Twist.none);
    expect(twisted.slice(0, 3)).toEqual([9, 14, 19]);
    expect(new Set(twisted.map(twistOf)).size).toBe(Object.keys(Twist).length - 1);
  });
});

describe("the clock", () => {
  it("goes from eight in the evening until the sun rises", () => {
    expect(clockAt(1)).toEqual({ hours: 20, minutes: 0 });
    expect(clockAt(41)).toEqual({ hours: 0, minutes: 0 });
    expect(clockAt(100)).toEqual({ hours: 5, minutes: 54 });
  });
});
