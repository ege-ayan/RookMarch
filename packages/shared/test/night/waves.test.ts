import { describe, expect, it } from "vitest";

import {
  ACTS,
  actOf,
  bossOf,
  clockAt,
  comesFor,
  DAWN_WAVE,
  firstWaveOf,
  firstWaveWith,
  MOST_ZOMBIES,
  mostAtOnce,
  NIGHT_PLAYERS,
  specialsOf,
  WAVES_PER_ACT,
  waveAt,
} from "#/night/waves.ts";
import { ZombieKind } from "#/night/zombie-kinds.ts";

const ALL = Array.from({ length: DAWN_WAVE }, (_, index) => index + 1);

describe("the waves of a night", () => {
  it("get harder from one to the next", () => {
    for (const wave of ALL.slice(1)) {
      expect(waveAt(wave).health).toBeGreaterThan(waveAt(wave - 1).health);
      expect(waveAt(wave).blow).toBeGreaterThanOrEqual(waveAt(wave - 1).blow);
    }
  });

  it("end every act with a boss of its own", () => {
    const bosses = ALL.filter((wave) => bossOf(wave) !== null);
    expect(bosses).toEqual(ACTS.map((act) => act * WAVES_PER_ACT));
    expect(new Set(bosses.map(bossOf)).size).toBe(ACTS.length);
  });

  it("never leave more up at once than can be sent", () => {
    for (const wave of ALL) {
      expect(mostAtOnce(wave, NIGHT_PLAYERS)).toBeLessThanOrEqual(MOST_ZOMBIES);
      expect(mostAtOnce(wave, 2)).toBeGreaterThan(mostAtOnce(wave, 1) - 1);
    }
  });

  it("draw their ordinary dead from shares of one whole", () => {
    for (const wave of ALL) {
      const shares = Object.values(waveAt(wave).mix);
      expect(shares.reduce((sum, share) => sum + share, 0)).toBeLessThanOrEqual(1);
    }
  });

  it("bring every kind that is not ordinary at least once", () => {
    const ordinary: readonly ZombieKind[] = [
      ...[ZombieKind.guest, ZombieKind.runner, ZombieKind.creeper, ZombieKind.trencher],
    ];
    // The fallen of a battle have nothing to do with the hotel.
    const fallen: readonly ZombieKind[] = [ZombieKind.walker, ZombieKind.ox];
    const met = new Set<ZombieKind>(ALL.flatMap((wave) => [...waveAt(wave).specials, ...waveAt(wave).heavies]));
    expect(
      Object.values(ZombieKind).filter((kind) => !([...ordinary, ...fallen].includes(kind) || met.has(kind))),
    ).toEqual([]);
    expect(firstWaveWith(ZombieKind.marshal)).toBe(DAWN_WAVE);
  });

  it("send nobody against someone alone who can only be freed by a friend", () => {
    expect(comesFor(ZombieKind.leaper, 1)).toBe(false);
    for (const wave of ALL) {
      expect(specialsOf(wave, 1)).not.toContain(ZombieKind.leaper);
      expect(specialsOf(wave, NIGHT_PLAYERS).length).toBeGreaterThanOrEqual(specialsOf(wave, 1).length);
    }
  });

  it("go from midnight until just before six", () => {
    expect(clockAt(1)).toEqual({ hours: 0, minutes: 0 });
    expect(clockAt(DAWN_WAVE)).toEqual({ hours: 5, minutes: 30 });
    expect(ACTS.map((act) => actOf(firstWaveOf(act)))).toEqual(ACTS);
  });
});
