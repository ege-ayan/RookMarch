import { Kit } from "@rookmarch/shared/combat/kits";
import { freshSoldier, type Soldier } from "@rookmarch/shared/combat/soldier";
import type { StoreSite } from "@rookmarch/shared/maps/game-map";
import { Fate, type Survivor } from "@rookmarch/shared/night/night-state";
import { StoreKind } from "@rookmarch/shared/night/stores";
import { Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { Shopper } from "#/night/shopper.ts";

const STORES: readonly StoreSite[] = [
  { kind: StoreKind.rations, at: [50, 50], yaw: 0 },
  { kind: StoreKind.guns, at: [10, 10], yaw: 0 },
];
const NOTHING = { use: false, number: null };
const USE = { use: true, number: null };

function soldierAt(x: number, z: number): Soldier {
  return freshSoldier([x, 20, z], { team: Team.allies, kit: Kit.rifleman });
}

function survivorWith(points: number, fate: Fate = Fate.up): Survivor {
  const unhurt = { until: 0, revival: 0, hasHope: false, tuning: 0, saltsBought: 0 };
  return { playerId: 1, points, fate, ...unhurt };
}

describe("a shopper", () => {
  it("sees what there is only once they open the store that they stand before", () => {
    const shopper = new Shopper(STORES);
    expect(shopper.visit(soldierAt(20, 20), survivorWith(700), NOTHING).hud).toBeNull();
    expect(shopper.visit(soldierAt(11, 10), survivorWith(700), NOTHING).hud).toMatchObject({ offers: null });
    const { hud } = shopper.visit(soldierAt(11, 10), survivorWith(700), USE);
    const named = (name: string): unknown => hud?.offers?.find((offer) => offer.name === name);
    expect(named("MP 40")).toMatchObject({ price: 700, isAffordable: true, isUseful: true });
    expect(named("PPSh-41")).toMatchObject({ price: 900, isAffordable: false });
  });

  it("buys by number, but not from a closed store", () => {
    const shopper = new Shopper(STORES);
    const second = { use: false, number: 2 };
    expect(shopper.visit(soldierAt(11, 10), survivorWith(700), second).purchase).toBeNull();
    shopper.visit(soldierAt(11, 10), survivorWith(700), USE);
    expect(shopper.visit(soldierAt(11, 10), survivorWith(700), second).purchase).toEqual({ store: 1, offer: 1 });
    expect(shopper.visit(soldierAt(11, 10), survivorWith(700), { use: false, number: 0 }).purchase).toBeNull();
  });

  it("closes a store by walking away or going down", () => {
    const shopper = new Shopper(STORES);
    shopper.visit(soldierAt(11, 10), survivorWith(700), USE);
    shopper.visit(soldierAt(20, 20), survivorWith(700), NOTHING);
    expect(shopper.visit(soldierAt(11, 10), survivorWith(700), NOTHING).hud).toMatchObject({ offers: null });
    shopper.visit(soldierAt(11, 10), survivorWith(700), USE);
    expect(shopper.visit(soldierAt(11, 10), survivorWith(700, Fate.down), NOTHING).hud).toBeNull();
    expect(shopper.isOpen).toBe(false);
  });
});
