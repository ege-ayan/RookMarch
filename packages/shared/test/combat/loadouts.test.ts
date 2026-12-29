import { describe, expect, it } from "vitest";

import { ARSENAL } from "#/combat/arsenal.ts";
import { isIssued, PRESETS, STORES, TRADES, Trade, tradeOf } from "#/combat/loadouts.ts";
import { UTILITIES } from "#/combat/utilities.ts";
import { TEAMS } from "#/team.ts";

describe("loadouts", () => {
  it("are preset for every trade from what each country has", () => {
    for (const trade of TRADES) {
      for (const team of TEAMS) {
        const loadout = PRESETS[trade][team];
        expect(isIssued(team, loadout)).toBe(true);
        expect(tradeOf(loadout)).toBe(trade);
      }
    }
  });

  it("leave something for every trade to choose on every side", () => {
    for (const team of TEAMS) {
      const trades = STORES[team].primary.map((primary) => tradeOf({ primary }));
      expect(new Set(trades).size).toBe(Object.keys(Trade).length);
    }
  });

  it("have a blade where one belongs, and nothing twice", () => {
    for (const { primary, secondary, blade, utility } of Object.values(STORES)) {
      expect(blade.every((weapon) => ARSENAL[weapon].isBlade)).toBe(true);
      expect([...primary, ...secondary].some((weapon) => ARSENAL[weapon].isBlade)).toBe(false);
      for (const weapons of [primary, secondary, blade, utility]) {
        expect(new Set(weapons).size).toBe(weapons.length);
      }
      expect(utility.every((weapon) => UTILITIES[weapon].count > 0)).toBe(true);
    }
  });
});
