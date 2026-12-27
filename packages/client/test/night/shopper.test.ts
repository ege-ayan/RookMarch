import { Kit } from "@rookmarch/shared/combat/kits";
import { freshSoldier, type Soldier } from "@rookmarch/shared/combat/soldier";
import type { NightPlan } from "@rookmarch/shared/maps/game-map";
import { Fate, NightPhase, type NightState } from "@rookmarch/shared/night/night-state";
import { StoreKind } from "@rookmarch/shared/night/stores";
import { Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { Shopper } from "#/night/shopper.ts";

const COUNTERS: Pick<NightPlan, "stores" | "doors"> = {
  stores: [
    { kind: StoreKind.rations, at: [50, 50], yaw: 0 },
    { kind: StoreKind.guns, at: [10, 10], yaw: 0 },
  ],
  doors: [
    { name: "Barn door", price: 750, at: [80, 80], box: { from: [158, 40, 159], to: [162, 48, 161] } },
    { name: "Back door", price: 750, at: [90, 80], box: { from: [178, 40, 159], to: [182, 48, 161] } },
  ],
};
const NOTHING = { use: false, number: null };
const USE = { use: true, number: null };

function soldierAt(x: number, z: number): Soldier {
  return freshSoldier([x, 20, z], { team: Team.allies, kit: Kit.rifleman });
}

/** A night in which player 1 has so many points, and only the first door is still shut. */
function nightWith(points: number, fate: Fate = Fate.up): NightState {
  const unhurt = { until: 0, revival: 0, hasHope: false, tuning: 0, saltsBought: 0 };
  const survivors = [{ playerId: 1, points, fate, ...unhurt }];
  return { phase: NightPhase.rest, wave: 1, endsAt: 0, left: 0, survivors, heavy: null, pools: [], doors: [380, 0] };
}

describe("a shopper", () => {
  it("sees what there is only once they open the store that they stand before", () => {
    const shopper = new Shopper(COUNTERS);
    expect(shopper.visit(soldierAt(20, 20), nightWith(700), 1, NOTHING).hud).toBeNull();
    expect(shopper.visit(soldierAt(11, 10), nightWith(700), 1, NOTHING).hud).toMatchObject({ offers: null });
    const { hud } = shopper.visit(soldierAt(11, 10), nightWith(700), 1, USE);
    const named = (name: string): unknown => hud?.offers?.find((offer) => offer.name === name);
    expect(named("MP 40")).toMatchObject({ price: 700, isAffordable: true, isUseful: true });
    expect(named("PPSh-41")).toMatchObject({ price: 900, isAffordable: false });
  });

  it("buys by number, but not from a closed store", () => {
    const shopper = new Shopper(COUNTERS);
    const second = { use: false, number: 2 };
    expect(shopper.visit(soldierAt(11, 10), nightWith(700), 1, second).purchase).toBeNull();
    shopper.visit(soldierAt(11, 10), nightWith(700), 1, USE);
    expect(shopper.visit(soldierAt(11, 10), nightWith(700), 1, second).purchase).toEqual({ store: 1, offer: 1 });
    expect(shopper.visit(soldierAt(11, 10), nightWith(700), 1, { use: false, number: 0 }).purchase).toBeNull();
  });

  it("closes a store by walking away or going down", () => {
    const shopper = new Shopper(COUNTERS);
    shopper.visit(soldierAt(11, 10), nightWith(700), 1, USE);
    shopper.visit(soldierAt(20, 20), nightWith(700), 1, NOTHING);
    expect(shopper.visit(soldierAt(11, 10), nightWith(700), 1, NOTHING).hud).toMatchObject({ offers: null });
    shopper.visit(soldierAt(11, 10), nightWith(700), 1, USE);
    expect(shopper.visit(soldierAt(11, 10), nightWith(700, Fate.down), 1, NOTHING).hud).toBeNull();
    expect(shopper.isOpen).toBe(false);
  });

  it("pays all or a part of what is missing for a door", () => {
    const shopper = new Shopper(COUNTERS);
    const { hud } = shopper.visit(soldierAt(80, 81), nightWith(200), 1, USE);
    expect(hud?.name).toBe("Barn door: 380");
    expect(hud?.offers).toMatchObject([
      { price: 380, isAffordable: false },
      { price: 100, isAffordable: true },
    ]);
    const second = { use: false, number: 2 };
    expect(shopper.visit(soldierAt(80, 81), nightWith(200), 1, second).purchase).toEqual({ store: 2, offer: 1 });
  });

  it("finds nothing where a door was opened", () => {
    expect(new Shopper(COUNTERS).visit(soldierAt(90, 81), nightWith(200), 1, USE).hud).toBeNull();
  });
});
