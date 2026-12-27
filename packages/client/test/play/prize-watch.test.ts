import { RED_FOUNDRY } from "@rookmarch/shared/maps/red-foundry/red-foundry";
import { buildStage, tankSites } from "@rookmarch/shared/maps/stage";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { describe, expect, it } from "vitest";

import { PrizeWatch } from "#/play/prize-watch.ts";

const tanks = tankSites(buildStage(RED_FOUNDRY)).map(({ kind, make, team, place, yaw }, id): TankPose => {
  const { speed, turn, ...aimed } = parkedTank(place, yaw, kind);
  return { ...aimed, id, kind, make, team, speed, turn, health: 1, driverId: null, gunnerId: null, isFused: false };
});
const prize = RED_FOUNDRY.tanks.findIndex(({ comesAfter }) => comesAfter !== undefined);
const withoutPrize = tanks.filter(({ id }) => id !== prize);

describe("the watch for tanks that come later", () => {
  it("tells of each once, and again in the next match", () => {
    const watch = new PrizeWatch();
    for (const match of ["first", "second"]) {
      expect(watch.arrivals(withoutPrize, RED_FOUNDRY), match).toEqual([]);
      expect(watch.arrivals(tanks, RED_FOUNDRY), match).toEqual([tanks[prize]]);
      expect(watch.arrivals(tanks, RED_FOUNDRY), match).toEqual([]);
    }
  });

  it("does not tell those who join later", () => {
    const watch = new PrizeWatch();
    expect(watch.arrivals([], RED_FOUNDRY)).toEqual([]);
    expect(watch.arrivals(tanks, RED_FOUNDRY)).toEqual([]);
  });
});
