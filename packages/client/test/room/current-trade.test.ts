import { Trade } from "@rookmarch/shared/combat/loadouts";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { expect, test } from "vitest";

import { currentTrade } from "#/room/current-trade.ts";

const [PLANNED, PLAYED] = [Trade.rifleman, Trade.tankHunter];
const ADA = { name: "Ada", trade: PLANNED };

const player = (id: number, change: Partial<RosterEntry> = {}): RosterEntry => ({
  ...{ id, name: "Ada", team: Team.allies, trade: PLAYED, isBot: false },
  ...change,
});

test("somebody is what they fight as now, and what the plan says before they fight", () => {
  expect(currentTrade(ADA, [player(7)])).toBe(PLAYED);
  expect(currentTrade(ADA, null)).toBe(PLANNED);
  expect(currentTrade(ADA, [player(7, { name: "Ege" })])).toBe(PLANNED);
});

test("neither a bot nor one of two with the same name is taken for somebody", () => {
  expect(currentTrade(ADA, [player(7, { isBot: true })])).toBe(PLANNED);
  expect(currentTrade(ADA, [player(7), player(8)])).toBe(PLANNED);
});
