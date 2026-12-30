import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { freshSoldier, type Soldier } from "@rookmarch/shared/combat/soldier";
import type { NightPlan } from "@rookmarch/shared/maps/game-map";
import { EngineKind, EngineStatus } from "@rookmarch/shared/night/engines";
import { Fate, NightPhase, type NightState, UNPOLISHED } from "@rookmarch/shared/night/night-state";
import { Omen } from "@rookmarch/shared/night/omens";
import { StoreKind } from "@rookmarch/shared/night/stores";
import { Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { type Presses, Shopper } from "#/night/shopper.ts";

const COUNTERS: Pick<NightPlan, "stores" | "doors" | "engines"> = {
  stores: [
    { kind: StoreKind.bar, at: [50, 50], yaw: 0 },
    { kind: StoreKind.guns, at: [10, 10], yaw: 0 },
  ],
  doors: [
    { name: "Barn door", price: 750, at: [80, 80], box: { from: [158, 40, 159], to: [162, 48, 161] } },
    { name: "Back door", price: 750, at: [90, 80], box: { from: [178, 40, 159], to: [182, 48, 161] } },
  ],
  engines: [{ kind: EngineKind.fence, name: "The gate wire", at: [120, 80], yaw: 0 }],
};
const NOTHING = { use: false, number: null };
const USE = { use: true, number: null };

function soldierAt(x: number, z: number): Soldier {
  return freshSoldier([x, 20, z], PRESETS[Trade.rifleman][Team.allies]);
}

/** A night in which player 1 has so many points, and only the first door is still shut. */
function nightWith(points: number, fate: Fate = Fate.up, status: EngineStatus = EngineStatus.ready): NightState {
  const unhurt = { until: 0, revival: 0, hasHope: false, polish: UNPOLISHED, heat: 0, coolsAt: 0 };
  const survivors = [{ playerId: 1, points, fate, ...unhurt }];
  const lying = { heavies: [], puddles: [], toys: [], omen: { kind: Omen.none, until: 0 }, gifts: [], boons: [] };
  const engines = [{ status, until: 600 }];
  return { phase: NightPhase.rest, wave: 1, endsAt: 0, left: 0, survivors, ...lying, doors: [380, 0], engines };
}

function visit(shopper: Shopper, soldier: Soldier, night: NightState, presses: Presses): ReturnType<Shopper["visit"]> {
  return shopper.visit({ soldier, night, selfId: 1 }, presses, (tick) => tick / 60);
}

describe("a shopper", () => {
  it("sees what there is only once they open the store that they stand before", () => {
    const shopper = new Shopper(COUNTERS);
    expect(visit(shopper, soldierAt(20, 20), nightWith(700), NOTHING).hud).toBeNull();
    expect(visit(shopper, soldierAt(11, 10), nightWith(700), NOTHING).hud).toMatchObject({ offers: null });
    const { hud } = visit(shopper, soldierAt(11, 10), nightWith(950), USE);
    const named = (name: string): unknown => hud?.offers?.find((offer) => offer.name === name);
    expect(named("MP 40")).toMatchObject({ price: 900, isAffordable: true, isUseful: true });
    expect(named("PPSh-41")).toMatchObject({ price: 1200, isAffordable: false });
  });

  it("buys by number, but not from a closed store", () => {
    const shopper = new Shopper(COUNTERS);
    const second = { use: false, number: 2 };
    expect(visit(shopper, soldierAt(11, 10), nightWith(700), second).purchase).toBeNull();
    visit(shopper, soldierAt(11, 10), nightWith(950), USE);
    expect(visit(shopper, soldierAt(11, 10), nightWith(700), second).purchase).toEqual({ store: 1, offer: 1 });
    expect(visit(shopper, soldierAt(11, 10), nightWith(700), { use: false, number: 0 }).purchase).toBeNull();
  });

  it("closes a store by walking away or going down", () => {
    const shopper = new Shopper(COUNTERS);
    visit(shopper, soldierAt(11, 10), nightWith(950), USE);
    visit(shopper, soldierAt(20, 20), nightWith(700), NOTHING);
    expect(visit(shopper, soldierAt(11, 10), nightWith(700), NOTHING).hud).toMatchObject({ offers: null });
    visit(shopper, soldierAt(11, 10), nightWith(950), USE);
    expect(visit(shopper, soldierAt(11, 10), nightWith(700, Fate.down), NOTHING).hud).toBeNull();
    expect(shopper.isOpen).toBe(false);
  });

  it("pays all or a part of what is missing for a door", () => {
    const shopper = new Shopper(COUNTERS);
    const { hud } = visit(shopper, soldierAt(80, 81), nightWith(200), USE);
    expect(hud?.name).toBe("Barn door: 380");
    expect(hud?.offers).toMatchObject([
      { price: 380, isAffordable: false },
      { price: 100, isAffordable: true },
    ]);
    const second = { use: false, number: 2 };
    expect(visit(shopper, soldierAt(80, 81), nightWith(200), second).purchase).toEqual({ store: 2, offer: 1 });
  });

  it("finds nothing where a door was opened", () => {
    expect(visit(new Shopper(COUNTERS), soldierAt(90, 81), nightWith(200), USE).hud).toBeNull();
  });

  it("starts an engine with a single key, once it is ready", () => {
    const shopper = new Shopper(COUNTERS);
    const place = soldierAt(120, 81);
    const { hud, purchase } = visit(shopper, place, nightWith(900), USE);
    expect(hud).toMatchObject({ name: "The gate wire", offers: null, deal: { price: 800, isAffordable: true } });
    expect(purchase).toEqual({ store: 4, offer: 0 });
    const resting = visit(shopper, place, nightWith(900, Fate.up, EngineStatus.rests), USE);
    expect(resting.hud).toMatchObject({ name: "The gate wire: ready in 10", deal: null });
    expect(resting.purchase).toBeNull();
  });
});
