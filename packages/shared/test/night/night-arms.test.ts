import { describe, expect, it } from "vitest";

import { ARSENAL, HAND_WEAPONS, NIGHT_WEAPONS } from "#/combat/arsenal.ts";
import { nightMagazines } from "#/night/ammunition.ts";
import { NO_RATIONS } from "#/night/rations.ts";
import { IN_CRATES, OFFERS } from "#/night/stores.ts";

describe("the weapons of the night", () => {
  it("fit into a packet", () => {
    for (const { magazine, ticksPerShot, reloadTicks, lifetimeTicks } of Object.values(ARSENAL)) {
      expect([magazine, ticksPerShot, reloadTicks].every(Number.isInteger)).toBe(true);
      expect(Number.isInteger(lifetimeTicks)).toBe(true);
      expect(magazine).toBeLessThan(256);
    }
  });

  it("can all be had somewhere, with enough ammunition", () => {
    const offered = Object.values(OFFERS).flatMap((offers) =>
      offers.map((offer) => ("weapon" in offer ? offer.weapon : null)),
    );
    for (const weapon of NIGHT_WEAPONS) {
      expect(offered.includes(weapon) || IN_CRATES.includes(weapon)).toBe(true);
    }
    for (const weapon of HAND_WEAPONS) {
      expect(nightMagazines(ARSENAL[weapon], NO_RATIONS) ?? 1).toBeGreaterThan(0);
    }
  });

  it("leave a number key for everything that a store has", () => {
    expect(Math.max(...Object.values(OFFERS).map((offers) => offers.length))).toBeLessThanOrEqual(9);
  });
});
