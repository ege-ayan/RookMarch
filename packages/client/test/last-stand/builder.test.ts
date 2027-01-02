import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { freshSoldier, type Soldier } from "@rookmarch/shared/combat/soldier";
import { DeviceKind, type StandDevice } from "@rookmarch/shared/last-stand/devices";
import { StandPhase, type StandState } from "@rookmarch/shared/last-stand/stand-state";
import { Team } from "@rookmarch/shared/team";
import { expect, test } from "vitest";

import { Builder } from "#/last-stand/builder.ts";
import type { Presses } from "#/night/shopper.ts";

const SPOTS = [
  { at: [10, 10], yaw: 0 },
  { at: [30, 10], yaw: 0 },
] as const;
const NOTHING: Presses = { use: false, number: null };
const USE: Presses = { use: true, number: null };

test("somebody builds at a spot by opening it and choosing with a number", () => {
  const builder = builderAtWork();
  expect(visit(builder, { x: 20 }).store).toBeNull();
  expect(visit(builder, { x: 31 }).store).toMatchObject({ name: "Build here with 2 parts", offers: null });
  expect(visit(builder, { x: 31 }, { use: false, number: 1 }).purchase).toBeNull();
  expect(visit(builder, { x: 31 }, USE).store?.offers).toHaveLength(4);
  const { purchase } = visit(builder, { x: 31 }, { use: false, number: 1 });
  expect(purchase).toEqual({ store: 1, offer: DeviceKind.wire });
});

test("nothing is ordered that there are not enough parts for", () => {
  const builder = builderAtWork();
  const { store } = visit(builder, { x: 10 }, USE);
  expect(store?.offers?.map(({ isAffordable }) => isAffordable)).toEqual([true, false, true, true]);
  expect(visit(builder, { x: 10 }, { use: false, number: 2 }).purchase).toBeNull();
});

test("what stands at a spot takes the place of the offers, and tells when a bell can be rung", () => {
  const builder = builderAtWork();
  visit(builder, { x: 10 }, USE);
  const bell: StandDevice = { spot: 0, kind: DeviceKind.bell, place: [10, 0, 2], condition: 1, readyAt: 12 };
  const seen = visit(builder, { x: 10, devices: [bell] });
  expect(seen).toMatchObject({ store: null, device: { name: "Bell", secondsToRing: 12, partsBack: 1 } });
  expect(builder.isOpen).toBe(false);
});

test("nobody builds once the night is over", () => {
  expect(visit(builderAtWork(), { x: 10, phase: StandPhase.dawn }, USE).store).toBeNull();
});

function builderAtWork(): Builder {
  const builder = new Builder();
  builder.survey(SPOTS);
  return builder;
}

type Scene = { x: number } & Partial<Pick<StandState, "devices" | "phase">>;

function visit(
  builder: Builder,
  { x, devices = [], phase = StandPhase.preparation }: Scene,
  presses: Presses = NOTHING,
): ReturnType<Builder["visit"]> {
  const stand: StandState = {
    ...{ phase, leg: 0, push: 1, endsAt: 0, dawnAt: 0, bearings: [], rushes: 0, rushAt: 0, drop: null },
    ...{ parts: 2, caches: [], devices, overrun: 0, defenders: [] },
  };
  return builder.visit({ soldier: soldierAt(x), stand, secondsUntil: (tick) => tick }, presses);
}

function soldierAt(x: number): Soldier {
  return freshSoldier([x, 20, 10], PRESETS[Trade.rifleman][Team.allies]);
}
