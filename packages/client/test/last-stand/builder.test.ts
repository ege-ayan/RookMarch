import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { freshSoldier } from "@rookmarch/shared/combat/soldier";
import { Condition } from "@rookmarch/shared/last-stand/conditions";
import { DeviceKind, type StandDevice } from "@rookmarch/shared/last-stand/devices";
import { NO_FINDS } from "@rookmarch/shared/last-stand/finds";
import { RushKind } from "@rookmarch/shared/last-stand/pushes";
import { StandPhase, type StandState } from "@rookmarch/shared/last-stand/stand-state";
import { Team } from "@rookmarch/shared/team";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { expect, test } from "vitest";

import { Builder, type BuilderPresses, type Site } from "#/last-stand/builder.ts";

const FLOOR = 5;
const world = new VoxelWorld(() => FLOOR * 2);
world.fill({ from: [0, 0, 0], to: [100, FLOOR * 2, 100] }, Material.soil);

const NOTHING: BuilderPresses = { build: false, turn: false };
const WIRE = 4;
const GUN = 5;
const BLADE = 3;
/** Long enough for everything to be over that somebody does with their hands. */
const LATER = 1;

test("what somebody has chosen with its key stands where they look, until they build it", () => {
  const builder = new Builder();
  expect(advance(builder, {}).draft).toBeNull();
  const { draft, order } = advance(builder, {}, { number: WIRE });
  expect(draft).toMatchObject({ kind: DeviceKind.wire, yaw: 0, isPossible: true });
  expect(draft?.place[2]).toBeCloseTo(20 - 1.6, 1);
  expect(order).toBeNull();
  const built = advance(builder, {}, { build: true });
  expect(built.order).toEqual({ kind: DeviceKind.wire, place: draft?.place, yaw: 0 });
});

test("one blow sets up one thing, and it stays in the hand for the next", () => {
  const builder = new Builder();
  advance(builder, {}, { number: WIRE });
  expect(advance(builder, {}, { build: true }).order).not.toBeNull();
  expect(advance(builder, {}, { build: true }, 0.1).order).toBeNull();
  expect(advance(builder, {}, { build: true }).order).not.toBeNull();
});

test("a key turns it, however somebody looks", () => {
  const builder = new Builder();
  advance(builder, {}, { number: WIRE });
  expect(advance(builder, {}, { turn: true }).draft?.yaw).toBeCloseTo(Math.PI / 4);
  expect(advance(builder, { yaw: 1 }).draft?.yaw).toBeCloseTo(1 + Math.PI / 4);
});

test("its own key and those of the weapons put it away", () => {
  const builder = new Builder();
  for (const number of [WIRE, BLADE]) {
    advance(builder, {}, { number: WIRE });
    expect(builder.tool?.kind).toBe(DeviceKind.wire);
    advance(builder, {}, { number });
    expect(builder.tool).toBeNull();
  }
});

test("it is told why something cannot be built, and nothing is ordered", () => {
  const builder = new Builder();
  const dear = advance(builder, {}, { number: GUN, build: true });
  expect(dear).toMatchObject({ order: null, draft: { isPossible: false } });
  expect(dear.tools?.inHand?.hindrance).toBe("Not enough parts");
  advance(builder, {}, { number: WIRE });
  const wire: StandDevice = {
    id: 0,
    kind: DeviceKind.wire,
    place: [20, FLOOR, 17.5],
    yaw: 0,
    condition: 1,
    readyAt: 0,
  };
  const crowded = advance(builder, { devices: [wire] }, { build: true });
  expect(crowded.order).toBeNull();
  expect(crowded.tools?.inHand?.hindrance).toBe("Too near to something else");
  expect(crowded.draft?.isPossible).toBe(false);
  const inside = advance(builder, { devices: [{ ...wire, place: [20, FLOOR, 18.4] }] });
  expect(inside.draft).toBeNull();
});

test("what stands near tells what it is, and when a bell can be rung", () => {
  const bell: StandDevice = { id: 0, kind: DeviceKind.bell, place: [20, FLOOR, 21], yaw: 0, condition: 1, readyAt: 12 };
  const { device } = advance(new Builder(), { devices: [bell] });
  expect(device).toMatchObject({ name: "Bell", secondsToRing: 12, partsBack: 1 });
});

test("nobody builds once the night is over", () => {
  const builder = new Builder();
  advance(builder, {}, { number: WIRE });
  expect(advance(builder, { phase: StandPhase.dawn }).tools).toBeNull();
  expect(builder.tool).toBeNull();
});

test("nobody builds where they are about to leave, but what stands there can be taken down", () => {
  const builder = new Builder();
  advance(builder, {}, { number: WIRE });
  const bell: StandDevice = { id: 0, kind: DeviceKind.bell, place: [20, FLOOR, 21], yaw: 0, condition: 1, readyAt: 0 };
  const site = advance(builder, { phase: StandPhase.crossroads, devices: [bell] }, { number: WIRE });
  expect(site).toMatchObject({ tools: null, device: { name: "Bell" } });
  expect(builder.tool).toBeNull();
});

type Scene = { yaw?: number } & Partial<Pick<StandState, "devices" | "phase">>;

/** Somebody at [20, 20] who looks down at the ground in front of them. */
function advance(
  builder: Builder,
  { yaw = 0, devices = [], phase = StandPhase.preparation }: Scene,
  { number = null, ...presses }: Partial<BuilderPresses> & { number?: number | null } = {},
  seconds = LATER,
): Site {
  const stand: StandState = {
    ...{ phase, position: 0, condition: Condition.none, push: 1, held: 0, endsAt: 0, choices: [], bearings: [] },
    ...{ rush: RushKind.walkers, rushes: 0, rushAt: 0, drop: null },
    ...{ parts: 2, caches: [], devices, overrun: 0, defenders: [] },
  };
  const soldier = freshSoldier([20, FLOOR, 20], PRESETS[Trade.rifleman][Team.allies]);
  builder.choose(number, phase);
  return builder.advance(
    { finds: NO_FINDS, soldier, eyes: [20, FLOOR + 1.6, 20], yaw, pitch: -Math.PI / 4 },
    { stand, world, secondsUntil: (tick) => tick },
    { ...NOTHING, ...presses },
    seconds,
  );
}
